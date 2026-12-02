"""Comprehensive tests for automatic dataset-backed alternating sample loading."""
from __future__ import annotations

import csv
import sys
from pathlib import Path

from fastapi.testclient import TestClient

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from backend.app.config import Settings  # noqa: E402
from backend.app.main import create_app  # noqa: E402
from backend.app.services.sample_loader import DatasetSampleLoader  # noqa: E402

COLUMNS = [
    "Article ID",
    "Domain",
    "Date",
    "Category",
    "Headline",
    "Content",
    "Label",
    "Source",
    "Relation",
    "F-Type",
]


def _write_csv_dataset(path: Path, rows: list[dict]) -> Path:
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=COLUMNS)
        writer.writeheader()
        for r in rows:
            writer.writerow(r)
    return path


def _make_rows(label: int, count: int) -> list[dict]:
    kind = "Real" if label == 1 else "Fake"
    return [
        {
            "Article ID": i + 1,
            "Domain": "Prothom Alo" if label == 1 else "Facebook Page",
            "Date": f"2025-01-0{(i % 9) + 1} 10:00:00",
            "Category": "National",
            "Headline": f"{kind} বাংলা শিরোনাম নমুনা নম্বর {i + 1}",
            "Content": f"{kind} সম্পূর্ণ বাংলা সংবাদ বিষয়বস্তু উদাহরণ নম্বর {i + 1} যেখানে মূল ঘটনা বিবৃত হয়েছে।",
            "Label": label,
            "Source": "Reporter" if label == 1 else "rumorscanner.com",
            "Relation": "Related",
            "F-Type": "Not Applicable" if label == 1 else "Fabricated",
        }
        for i in range(count)
    ]


def test_real_datasets_load_all_4000_records_and_preserve_all_columns():
    loader = DatasetSampleLoader()
    assert loader.load() is True
    st = loader.status()
    assert st["fake_count"] == 2000
    assert st["real_count"] == 2000
    assert st["total_count"] == 4000
    assert st["columns"] == COLUMNS
    assert st["fake_source"] == "Bangla_Fake_News_Dataset.xlsx"
    assert st["real_source"] == "Bangla_Real_News_Dataset.xlsx"

    # Ground-truth separation across both pools
    assert all(r["ground_truth_label"] == "Fake" and r["ground_truth_value"] == 0 for r in loader.fake_records)
    assert all(r["ground_truth_label"] == "Real" and r["ground_truth_value"] == 1 for r in loader.real_records)

    # Random sampling draws non-first records across repeated calls
    draws = []
    seen_f, seen_r = [], []
    last_t = None
    for _ in range(20):
        rec = loader.select_sample(
            last_type=last_t,
            seen_fake_indices=seen_f,
            seen_real_indices=seen_r,
            use_server_state=False,
        )
        draws.append(rec)
        last_t = rec["dataset_type"]
        if last_t == "fake":
            seen_f.append(rec["record_index"])
        else:
            seen_r.append(rec["record_index"])

    fake_indices = [d["record_index"] for d in draws if d["dataset_type"] == "fake"]
    real_indices = [d["record_index"] for d in draws if d["dataset_type"] == "real"]
    assert len(set(fake_indices)) == 10
    assert len(set(real_indices)) == 10
    assert any(i > 0 for i in fake_indices)
    assert any(i > 0 for i in real_indices)


def test_csv_loading_alternation_and_exhaustion_without_duplicates(tmp_path):
    fake_csv = _write_csv_dataset(tmp_path / "Bangla_Fake_News_Dataset.csv", _make_rows(0, 5))
    real_csv = _write_csv_dataset(tmp_path / "Bangla_Real_News_Dataset.csv", _make_rows(1, 5))

    settings = Settings(
        production_path=PROJECT_ROOT / "ml" / "artifacts" / "fake_real_production.joblib",
        relation_path=PROJECT_ROOT / "ml" / "artifacts" / "relation.joblib",
        fake_dataset_path=fake_csv,
        real_dataset_path=real_csv,
        db_path=tmp_path / "app.db",
    )

    with TestClient(create_app(settings)) as client:
        st = client.get("/api/samples/status")
        assert st.status_code == 200
        body = st.json()
        assert body["fake_count"] == 5
        assert body["real_count"] == 5
        assert body["fake_source"] == "Bangla_Fake_News_Dataset.csv"
        assert body["real_source"] == "Bangla_Real_News_Dataset.csv"

        # Verify 10 alternating draws exhaust both 5-item CSVs with zero duplicates
        last_type = None
        seen_fake: list[int] = []
        seen_real: list[int] = []
        seq = []
        for click in range(10):
            r = client.post(
                "/api/samples/next",
                json={
                    "last_type": last_type,
                    "seen_fake_indices": seen_fake,
                    "seen_real_indices": seen_real,
                },
            )
            assert r.status_code == 200
            item = r.json()
            seq.append(item)
            assert item["cycle_reset"] is False
            expected = "fake" if click % 2 == 0 else "real"
            assert item["dataset_type"] == expected
            assert item["ground_truth_label"] == ("Fake" if expected == "fake" else "Real")
            assert item["dataset_source"] == (
                "Fake News Dataset" if expected == "fake" else "Real News Dataset"
            )
            assert item["headline"] and item["content"]
            assert set(COLUMNS).issubset(item["fields"].keys())

            last_type = item["dataset_type"]
            if last_type == "fake":
                seen_fake.append(item["record_index"])
            else:
                seen_real.append(item["record_index"])

        assert set(seen_fake) == {0, 1, 2, 3, 4}
        assert set(seen_real) == {0, 1, 2, 3, 4}

        # 11th click (Fake pool exhausted) resets cleanly without error
        r11 = client.post(
            "/api/samples/next",
            json={
                "last_type": last_type,
                "seen_fake_indices": seen_fake,
                "seen_real_indices": seen_real,
            },
        )
        assert r11.status_code == 200
        assert r11.json()["dataset_type"] == "fake"
        assert r11.json()["cycle_reset"] is True


def test_get_random_endpoint_alternates_1st_fake_2nd_real_3rd_fake_4th_real(tmp_path):
    fake_csv = _write_csv_dataset(tmp_path / "Bangla_Fake_News_Dataset.csv", _make_rows(0, 6))
    real_csv = _write_csv_dataset(tmp_path / "Bangla_Real_News_Dataset.csv", _make_rows(1, 6))

    settings = Settings(
        production_path=PROJECT_ROOT / "ml" / "artifacts" / "fake_real_production.joblib",
        relation_path=PROJECT_ROOT / "ml" / "artifacts" / "relation.joblib",
        fake_dataset_path=fake_csv,
        real_dataset_path=real_csv,
        db_path=tmp_path / "app.db",
    )

    with TestClient(create_app(settings)) as client:
        seq = [client.get("/api/samples/random").json()["dataset_type"] for _ in range(4)]
        assert seq == ["fake", "real", "fake", "real"]

        # Real-model prediction works directly from loaded sample headline + content
        sample = client.get("/api/samples/random").json()
        pred_res = client.post(
            "/api/analyze",
            json={"headline": sample["headline"], "content": sample["content"]},
        )
        assert pred_res.status_code == 201
        pred_body = pred_res.json()
        assert pred_body["prediction"] in ("fake_like", "real_like")


def test_empty_dataset_graceful_handling_and_no_path_leaks(tmp_path):
    empty_fake = _write_csv_dataset(tmp_path / "empty_fake.csv", [])
    real_csv = _write_csv_dataset(tmp_path / "Bangla_Real_News_Dataset.csv", _make_rows(1, 2))
    # Row with missing/null headline should never return None
    null_row_csv = _write_csv_dataset(
        tmp_path / "null_real.csv",
        [
            {
                "Article ID": 99,
                "Domain": "",
                "Date": "",
                "Category": "",
                "Headline": "",
                "Content": "সংবাদ বিষয়বস্তু আছে কিন্তু শিরোনাম ফাঁকা।",
                "Label": 1,
                "Source": "",
                "Relation": "Related",
                "F-Type": "Not Applicable",
            }
        ],
    )

    settings_one_empty = Settings(
        production_path=tmp_path / "no-model.joblib",
        relation_path=tmp_path / "no-rel.joblib",
        fake_dataset_path=empty_fake,
        real_dataset_path=null_row_csv,
        db_path=tmp_path / "app1.db",
    )
    with TestClient(create_app(settings_one_empty)) as client:
        st = client.get("/api/samples/status").json()
        assert st["fake_available"] is False and st["real_available"] is True
        r = client.post("/api/samples/next", json={"last_type": None})
        assert r.status_code == 200
        body = r.json()
        assert body["dataset_type"] == "real"
        assert body["fallback_used"] is True
        assert body["headline"] == "" and isinstance(body["headline"], str)

    empty_real = _write_csv_dataset(tmp_path / "empty_real.csv", [])
    settings_both_empty = Settings(
        production_path=tmp_path / "no-model.joblib",
        relation_path=tmp_path / "no-rel.joblib",
        fake_dataset_path=empty_fake,
        real_dataset_path=empty_real,
        db_path=tmp_path / "app2.db",
    )
    with TestClient(create_app(settings_both_empty)) as client:
        r = client.post("/api/samples/next", json={"last_type": None})
        assert r.status_code == 404
        assert "tmp_path" not in r.text and str(tmp_path) not in r.text
        assert real_csv.exists()
