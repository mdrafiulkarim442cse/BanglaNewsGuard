"""Regression tests for Phase B backend upgrades:
- parameterized history search, filter, sort, pagination
- JSON / CSV history export with formula-injection neutralization & content opt-in
- SQLite WAL mode, indexes & concurrent session reads/writes
- /api/model/metrics live dataset_audit inclusion
"""

from __future__ import annotations

import csv
import io
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import inspect, text

from backend.app.config import PROJECT_ROOT, Settings
from backend.app.main import create_app
from backend.app.models import AnalysisRecord


def _settings_with_real_models(tmp_path, *, rate_limit: int = 120) -> Settings:
    return Settings(
        production_path=PROJECT_ROOT / "ml" / "artifacts" / "fake_real_production.joblib",
        relation_path=PROJECT_ROOT / "ml" / "artifacts" / "relation.joblib",
        db_path=tmp_path / "upgrade_test.db",
        rate_limit_per_minute=rate_limit,
    )


def _seed_records(app) -> list[int]:
    base = datetime(2026, 12, 1, 10, 0, 0, tzinfo=timezone.utc)
    rows = [
        AnalysisRecord(
            headline="ঢাকায় মেট্রোরেল সূচি",
            content="ঢাকা মেট্রোরেল আজ স্বাভাবিকভাবে চলাচল করেছে এবং যাত্রীসেবা অব্যাহত আছে।",
            prediction="real_like",
            display_label="সম্ভাব্য সত্য",
            model_score=0.92,
            prob_real=0.92,
            prob_fake=0.08,
            model_version="fake-real-v3-sigmoid",
            relation_prediction="related",
            relation_display_label="সম্পর্কিত",
            relation_score=0.89,
            created_at=base + timedelta(minutes=1),
        ),
        AnalysisRecord(
            headline="=CMD('calc') গুজব শিরোনাম",
            content="চাঁদে অদ্ভুত আলো দেখা গেছে বলে সামাজিক মাধ্যমে গুজব ছড়িয়েছে।",
            prediction="fake_like",
            display_label="সম্ভাব্য ভুয়া",
            model_score=0.14,
            prob_real=0.14,
            prob_fake=0.86,
            model_version="fake-real-v3-sigmoid",
            relation_prediction="unrelated",
            relation_display_label="অসম্পর্কিত",
            relation_score=0.22,
            created_at=base + timedelta(minutes=2),
        ),
        AnalysisRecord(
            headline="+SUM(1,2) পদ্মা সেতু খবর",
            content="পদ্মা সেতুতে আজ রেকর্ড পরিমাণ টোল আদায় হয়েছে বলে সেতু কর্তৃপক্ষ জানিয়েছে।",
            prediction="real_like",
            display_label="সম্ভাব্য সত্য",
            model_score=0.61,
            prob_real=0.61,
            prob_fake=0.39,
            model_version="fake-real-v3-sigmoid",
            relation_prediction="related",
            relation_display_label="সম্পর্কিত",
            relation_score=0.77,
            created_at=base + timedelta(minutes=3),
        ),
        AnalysisRecord(
            headline="@HYPERLINK অবিশ্বাস্য দাবি",
            content="কোনো তথ্যসূত্র ছাড়া সামাজিক মাধ্যমে ভাইরাল হওয়া দাবি যাচাই করা যায়নি।",
            prediction="fake_like",
            display_label="সম্ভাব্য ভুয়া",
            model_score=0.28,
            prob_real=0.28,
            prob_fake=0.72,
            model_version="fake-real-v3-sigmoid",
            relation_prediction="unrelated",
            relation_display_label="অসম্পর্কিত",
            relation_score=0.31,
            created_at=base + timedelta(minutes=4),
        ),
    ]
    with app.state.session_factory() as session:
        session.add_all(rows)
        session.commit()
        return [r.id for r in rows]


def test_history_filtering_sorting_and_pagination(tmp_path):
    app = create_app(_settings_with_real_models(tmp_path))
    with TestClient(app) as client:
        ids = _seed_records(app)

        # Default newest first
        res_all = client.get("/api/history?limit=2&offset=0").json()
        assert res_all["total"] == 4
        assert [item["id"] for item in res_all["items"]] == [ids[3], ids[2]]

        # Oldest first + page 2
        res_asc = client.get("/api/history?sort=created_at_asc&limit=2&offset=2").json()
        assert res_asc["total"] == 4
        assert [item["id"] for item in res_asc["items"]] == [ids[2], ids[3]]

        # Score sorting
        res_hi = client.get("/api/history?sort=score_desc").json()
        scores_hi = [item["model_score"] for item in res_hi["items"]]
        assert scores_hi == sorted(scores_hi, reverse=True)

        res_lo = client.get("/api/history?sort=score_asc").json()
        scores_lo = [item["model_score"] for item in res_lo["items"]]
        assert scores_lo == sorted(scores_lo)

        # Prediction class filter sets matching total
        res_fake = client.get("/api/history?prediction=fake_like").json()
        assert res_fake["total"] == 2
        assert all(item["prediction"] == "fake_like" for item in res_fake["items"])

        # Substring query `q` searches across headline/content/display_label safely
        res_q = client.get("/api/history", params={"q": "পদ্মা"}).json()
        assert res_q["total"] == 1
        assert res_q["items"][0]["id"] == ids[2]

        # Combined filter + query + delete recalculates pagination cleanly
        assert client.delete(f"/api/history/{ids[1]}").status_code == 204
        res_fake_after = client.get("/api/history?prediction=fake_like").json()
        assert res_fake_after["total"] == 1
        assert res_fake_after["items"][0]["id"] == ids[3]

        # Invalid query param rejected cleanly
        assert client.get("/api/history?sort=drop_table").status_code == 422
        assert client.get("/api/history?prediction=bad_value").status_code == 422


def test_history_export_json_and_csv_security_and_scopes(tmp_path):
    app = create_app(_settings_with_real_models(tmp_path))
    with TestClient(app) as client:
        ids = _seed_records(app)

        # JSON default excludes raw content body (`include_content=false`)
        j_res = client.get("/api/history/export", params={"format": "json", "prediction": "fake_like"})
        assert j_res.status_code == 200
        assert "application/json" in j_res.headers["content-type"]
        assert "attachment" in j_res.headers.get("content-disposition", "")
        payload = json.loads(j_res.text)
        assert payload["total_exported"] == 2
        assert payload["include_content"] is False
        assert all("content" not in row for row in payload["records"])

        # `scope=page` honors limit/offset; `include_content=true` restores content
        j_page = client.get(
            "/api/history/export",
            params={
                "format": "json",
                "scope": "page",
                "limit": 1,
                "offset": 1,
                "sort": "created_at_asc",
                "include_content": "true",
            },
        )
        assert j_page.status_code == 200
        p_data = json.loads(j_page.text)
        assert p_data["scope"] == "page"
        assert p_data["total_exported"] == 1
        assert p_data["records"][0]["id"] == ids[1]
        assert "গুজব" in p_data["records"][0]["content"]

        # CSV export emits UTF-8 BOM + sanitizes formula triggers (=, +, -, @, \t)
        c_res = client.get(
            "/api/history/export",
            params={"format": "csv", "sort": "created_at_asc", "include_content": "false"},
        )
        assert c_res.status_code == 200
        assert c_res.content.startswith(b"\xef\xbb\xbf")
        assert "text/csv" in c_res.headers["content-type"]
        decoded = c_res.content.decode("utf-8-sig")
        rows = list(csv.DictReader(io.StringIO(decoded)))
        assert len(rows) == 4
        assert "content" not in rows[0]
        assert rows[1]["headline"].startswith("'=CMD")
        assert rows[2]["headline"].startswith("'+SUM")
        assert rows[3]["headline"].startswith("'@HYPERLINK")

        # Invalid format / scope blocked
        assert client.get("/api/history/export?format=xml").status_code == 422
        assert client.get("/api/history/export?scope=everything").status_code == 422


def test_sqlite_wal_indexes_and_concurrent_access(tmp_path):
    app = create_app(_settings_with_real_models(tmp_path))
    with TestClient(app) as client:
        with app.state.engine.connect() as conn:
            journal_mode = conn.execute(text("PRAGMA journal_mode")).scalar()
            assert str(journal_mode).lower() == "wal"
            indexes = {idx["name"] for idx in inspect(conn).get_indexes("analyses")}
            assert "ix_analyses_prediction" in indexes
            assert "ix_analyses_relation_prediction" in indexes
            assert "ix_analyses_created_at" in indexes

        _seed_records(app)

        def _worker(i: int) -> int:
            r = client.get(f"/api/history?limit=2&offset={i % 2}")
            return r.status_code

        with ThreadPoolExecutor(max_workers=6) as pool:
            statuses = list(pool.map(_worker, range(12)))
        assert all(code == 200 for code in statuses)


def test_model_metrics_exposes_dataset_audit_and_rate_limit(tmp_path):
    app = create_app(_settings_with_real_models(tmp_path, rate_limit=3))
    with TestClient(app) as client:
        metrics = client.get("/api/model/metrics")
        assert metrics.status_code == 200
        body = metrics.json()
        assert body["status"] == "ok"
        assert "dataset_audit" in body["evaluation"]
        if body["evaluation"]["dataset_audit"] is not None:
            assert body["evaluation"]["dataset_audit"]["totals"]["rows"] >= 3900

        payload = {"content": "ঢাকায় আজ বৃষ্টি হয়েছে বলে আবহাওয়া অধিদপ্তর জানিয়েছে"}
        assert client.post("/api/analyze", json=payload).status_code == 201
        assert client.post("/api/analyze", json=payload).status_code == 201
        assert client.post("/api/analyze", json=payload).status_code == 201
        assert client.post("/api/analyze", json=payload).status_code == 429


def test_spa_root_static_assets_and_api_isolation(tmp_path):
    """Root / and client routes serve built React HTML; /api/status and /api/health stay JSON."""
    app = create_app(_settings_with_real_models(tmp_path))
    with TestClient(app) as client:
        root = client.get("/")
        assert root.status_code == 200
        assert "text/html" in root.headers.get("content-type", "")
        assert '<div id="root"></div>' in root.text
        assert "/favicon.svg" in root.text

        # Deep SPA routes return index.html for client-side React Router resolution.
        for spa_route in ("/dashboard", "/analyze", "/result/1", "/history", "/methodology", "/settings"):
            resp = client.get(spa_route)
            assert resp.status_code == 200, spa_route
            assert "text/html" in resp.headers.get("content-type", "")
            assert '<div id="root"></div>' in resp.text

        # Root static files & JS/CSS module assets serve with proper non-text/plain MIME types.
        fav = client.get("/favicon.svg")
        assert fav.status_code == 200
        assert "svg" in fav.headers.get("content-type", "")

        import re

        m = re.search(r'src="(/assets/[^"]+\.js)"', root.text)
        assert m, "Built JS bundle script tag missing from index.html"
        js_asset = client.get(m.group(1))
        assert js_asset.status_code == 200
        assert "javascript" in js_asset.headers.get("content-type", "")

        # Status & Health remain JSON endpoints; unknown API or asset paths 404 safely.
        st = client.get("/api/status")
        assert st.status_code == 200
        assert st.json()["service"] == "BanglaNewsGuard"
        assert st.json()["model_loaded"] is True

        h = client.get("/api/health")
        assert h.status_code == 200
        assert h.json()["model_loaded"] is True

        missing_api = client.get("/api/no-such-endpoint")
        assert missing_api.status_code == 404
        assert "application/json" in missing_api.headers.get("content-type", "")

        missing_asset = client.get("/missing-asset.js")
        assert missing_asset.status_code == 404

        traversal = client.get("/../backend/app/config.py")
        assert traversal.status_code == 404
        assert "PROJECT_ROOT" not in traversal.text
