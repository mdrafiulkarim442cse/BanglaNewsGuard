"""Tests for the v1.0 gap-closing backend work (gap analysis §10/§11/§21):

(a) history stores headline and content in separate columns, plus the
    uncertainty status, explanation data and relation model version;
    rows written before those columns existed (NULL new columns) still
    read back fine and never get fabricated explanations.
(b) standalone POST /api/relation with the same validation as
    /api/analyze, 503 when no relation model is loaded.

Fixture models here are tiny pipelines trained in-test on hand-written
Bangla sentences, exactly as in backend/tests/test_api.py -- they verify
wiring only and their predictions must never be presented as real
performance. Tests that need the real relation model use the shipped
ml/artifacts models.
"""
import sys
from pathlib import Path

import joblib
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import inspect, text

PROJECT_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_ROOT))

from backend.app.config import Settings  # noqa: E402
from backend.app.db import init_db, make_engine, make_session_factory  # noqa: E402
from backend.app.main import create_app  # noqa: E402
from backend.app.models import AnalysisRecord  # noqa: E402
from ml.train import build_pipeline  # noqa: E402

REAL = [
    "ঢাকায় আজ বৃষ্টি হয়েছে আবহাওয়া অধিদপ্তর জানিয়েছে",
    "সরকার নতুন শিক্ষা নীতি ঘোষণা করেছে বলে জানা গেছে",
    "জাতীয় সংসদে আজ বাজেট পেশ করা হয়েছে",
    "বাংলাদেশ ক্রিকেট দল আজ ম্যাচ জিতেছে",
]
FAKE = [
    "চাঁদে আজ বাংলাদেশের পতাকা উড়েছে বলে দাবি",
    "ঢাকায় আগামীকাল সোনা বৃষ্টি হবে বলে শোনা যাচ্ছে",
    "একটি গাছে হঠাৎ সোনার ফল ধরেছে বলে দাবি করা হচ্ছে",
    "মঙ্গল গ্রহ থেকে এলিয়েন ঢাকায় এসেছে বলে গুজব",
]

HEADLINE = "ঢাকায় আজ ভারী বৃষ্টির সম্ভাবনা"
CONTENT = (
    "ঢাকা, ১ ডিসেম্বর — আবহাওয়া অধিদপ্তর জানিয়েছে, আজ ঢাকা ও "
    "আশপাশের এলাকায় ভারী বৃষ্টি হতে পারে। সকাল থেকে আকাশ মেঘলা রয়েছে।"
)


def _fixture_model_path(tmp_path: Path) -> Path:
    pipe = build_pipeline(
        {"name": "word_unigram_bigram", "analyzer": "word",
         "ngram_range": (1, 2), "max_features": 5000}, 1.0)
    pipe.fit(REAL + FAKE, [1] * len(REAL) + [0] * len(FAKE))
    path = tmp_path / "model.joblib"
    joblib.dump(pipe, path)
    return path


def _app_with_model(tmp_path: Path):
    settings = Settings(
        production_path=_fixture_model_path(tmp_path),
        relation_path=tmp_path / "no-relation.joblib",
        model_path=_fixture_model_path(tmp_path),
        db_path=tmp_path / "app.db",
    )
    return create_app(settings)


def _app_without_model(tmp_path: Path):
    settings = Settings(
        production_path=tmp_path / "no-such-model.joblib",
        relation_path=tmp_path / "no-relation.joblib",
        model_path=tmp_path / "no-such-model.joblib",
        db_path=tmp_path / "app.db",
    )
    return create_app(settings)


def _app_with_real_models(tmp_path: Path):
    settings = Settings(
        production_path=PROJECT_ROOT / "ml" / "artifacts" / "fake_real_production.joblib",
        relation_path=PROJECT_ROOT / "ml" / "artifacts" / "relation.joblib",
        db_path=tmp_path / "app.db",
    )
    return create_app(settings)


# --- (a) separate headline / content storage -------------------------------

def test_analyze_stores_headline_and_content_separately(tmp_path):
    with TestClient(_app_with_model(tmp_path)) as client:
        r = client.post("/api/analyze", json={"headline": HEADLINE, "content": CONTENT})
        assert r.status_code == 201, r.text
        record_id = r.json()["id"]

        item = client.get(f"/api/history/{record_id}")
        assert item.status_code == 200
        body = item.json()
        assert body["headline"] == HEADLINE
        # Content is the article body ONLY -- the headline must not be
        # concatenated into it (v1.0 gap §11).
        assert body["content"] == CONTENT
        assert not body["content"].startswith(HEADLINE)


def test_analyze_headline_only_and_content_only_storage(tmp_path):
    with TestClient(_app_with_model(tmp_path)) as client:
        h = client.post("/api/analyze", json={"headline": HEADLINE})
        assert h.status_code == 201, h.text
        h_item = client.get(f"/api/history/{h.json()['id']}").json()
        assert h_item["headline"] == HEADLINE
        assert h_item["content"] == ""

        c = client.post("/api/analyze", json={"content": CONTENT})
        assert c.status_code == 201, c.text
        c_item = client.get(f"/api/history/{c.json()['id']}").json()
        assert c_item["headline"] is None
        assert c_item["content"] == CONTENT


def test_history_stores_uncertainty_explanation_and_relation_version(tmp_path):
    with TestClient(_app_with_real_models(tmp_path)) as client:
        r = client.post("/api/analyze", json={"headline": HEADLINE, "content": CONTENT})
        assert r.status_code == 201, r.text
        body = r.json()
        record_id = body["id"]

        item = client.get(f"/api/history/{record_id}").json()
        # Uncertainty status stored, matching the live response.
        assert item["prediction_status"] == body["prediction_status"]
        assert item["prediction_statuses"] == body["prediction_statuses"]
        assert isinstance(item["prediction_statuses"], list)
        # Relation model version stored.
        assert item["relation_model_version"] == "relation-paired-v2"
        assert item["relation"]["model_version"] == "relation-paired-v2"
        # Explanation data stored, matching the live response.
        assert item["explanation_summary_en"] == body["explanation_summary_en"]
        assert item["explanation_summary_bn"] == body["explanation_summary_bn"]
        assert item["explanation"]["fake_real"]["top_features"] == (
            body["explanation_fake_real"]["top_features"])
        assert item["explanation"]["relation"]["top_features"] == (
            body["explanation_relation"]["top_features"])

        # The list endpoint exposes the same new fields.
        listed = client.get("/api/history").json()["items"][0]
        assert listed["prediction_status"] == body["prediction_status"]
        assert listed["prediction_statuses"] == body["prediction_statuses"]
        assert listed["relation_model_version"] == "relation-paired-v2"
        assert listed["explanation_summary_en"] == body["explanation_summary_en"]
        assert listed["explanation"]["fake_real"]["top_features"]


def test_old_records_with_null_new_columns_read_back(tmp_path):
    """Rows written before the v1.0 columns existed (NULL everywhere new)
    must read back fine via list + detail, with null/empty new fields
    and no fabricated explanation."""
    app = _app_with_model(tmp_path)
    with TestClient(app) as client:
        with app.state.session_factory() as session:
            legacy = AnalysisRecord(
                headline="পুরনো শিরোনাম",
                content="পুরনো নিবন্ধের মূল লেখা",
                prediction="real_like",
                display_label="সম্ভাব্য সত্য",
                model_score=0.9,
                prob_real=0.9,
                prob_fake=0.1,
                model_version="fake-real-v2",
                relation_prediction="related",
                relation_display_label="সম্পর্কিত",
                relation_score=0.8,
                # New v1.0 columns deliberately left NULL.
            )
            session.add(legacy)
            session.commit()
            legacy_id = legacy.id

        listed = client.get("/api/history")
        assert listed.status_code == 200
        assert listed.json()["total"] == 1
        item = listed.json()["items"][0]
        assert item["headline"] == "পুরনো শিরোনাম"
        assert item["prediction_status"] is None
        assert item["prediction_statuses"] == []
        assert item["relation_model_version"] is None
        assert item["explanation_summary_en"] is None
        assert item["explanation_summary_bn"] is None
        assert item["explanation"] is None

        detail = client.get(f"/api/history/{legacy_id}")
        assert detail.status_code == 200
        body = detail.json()
        assert body["content"] == "পুরনো নিবন্ধের মূল লেখা"
        assert body["prediction_status"] is None
        assert body["prediction_statuses"] == []
        assert body["relation_model_version"] is None
        assert body["explanation"] is None
        assert body["relation"]["prediction"] == "related"
        assert body["relation"]["model_version"] is None


def test_migration_adds_new_columns_to_legacy_db(tmp_path):
    """A database created with the pre-v1.0 schema gains the new columns
    via init_db without losing its rows."""
    db_path = tmp_path / "legacy.db"
    engine = make_engine(db_path)
    with engine.begin() as conn:
        conn.execute(text(
            "CREATE TABLE analyses ("
            "id INTEGER PRIMARY KEY AUTOINCREMENT, "
            "headline VARCHAR(500), content TEXT NOT NULL, "
            "prediction VARCHAR(20) NOT NULL, display_label VARCHAR(50) NOT NULL, "
            "model_score FLOAT, prob_real FLOAT, prob_fake FLOAT, "
            "model_version VARCHAR(100), relation_prediction VARCHAR(20), "
            "relation_display_label VARCHAR(50), relation_score FLOAT, "
            "created_at DATETIME NOT NULL)"))
        conn.execute(text(
            "INSERT INTO analyses (headline, content, prediction, display_label, "
            "created_at) VALUES ('পুরনো শিরোনাম', 'পুরনো লেখা', 'fake_like', "
            "'সম্ভাব্য ভুয়া', '2026-12-01 00:00:00')"))

    init_db(engine)  # must not raise, must not drop the row
    with engine.connect() as conn:
        cols = {c["name"] for c in inspect(conn).get_columns("analyses")}
        for expected in ("relation_model_version", "prediction_status",
                         "prediction_statuses", "explanation_summary_en",
                         "explanation_summary_bn", "explanation_data"):
            assert expected in cols
        row = conn.execute(text(
            "SELECT headline, content, prediction_status, explanation_data "
            "FROM analyses")).fetchone()
        assert row[0] == "পুরনো শিরোনাম"
        assert row[1] == "পুরনো লেখা"
        assert row[2] is None and row[3] is None

    # The migrated row is also readable through the ORM / history path.
    factory = make_session_factory(engine)
    with factory() as session:
        record = session.get(AnalysisRecord, 1)
        assert record is not None
        assert record.prediction_status is None
        assert record.explanation_data is None


# --- (b) standalone relation endpoint --------------------------------------

def test_relation_endpoint_returns_relation_block(tmp_path):
    with TestClient(_app_with_real_models(tmp_path)) as client:
        r = client.post("/api/relation", json={"headline": HEADLINE, "content": CONTENT})
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["relation"]["prediction"] in ("related", "unrelated")
        assert body["relation"]["display_label"] in ("সম্পর্কিত", "অসম্পর্কিত")
        assert body["relation_model_prediction"] == body["relation"]["prediction"]
        assert body["relation_model_version"] == "relation-paired-v2"
        assert body["relation_model"] == "Logistic Regression"
        assert set(body["relation"]["probabilities"]) == {"related", "unrelated"}
        assert body["lexical_overlap_score"] is not None
        assert "triggered" in body["possible_mismatch_warning"]
        assert body["explanation_relation"]["top_features"]
        assert body["relation"]["relation_assessment"] in (
            "Related", "Possibly Unrelated", "Insufficient Evidence")
        assert "not independent fact verification" in body["disclaimer"]
        assert body["headline"] == HEADLINE
        # A relation-only call writes no history record.
        assert client.get("/api/history").json()["total"] == 0


def test_relation_endpoint_matches_analyze_relation_block(tmp_path):
    with TestClient(_app_with_real_models(tmp_path)) as client:
        payload = {"headline": HEADLINE, "content": CONTENT}
        analyzed = client.post("/api/analyze", json=payload).json()
        related = client.post("/api/relation", json=payload).json()
        assert related["relation"]["prediction"] == analyzed["relation"]["prediction"]
        assert related["relation_model_prediction"] == analyzed["relation_model_prediction"]
        assert related["lexical_overlap_score"] == analyzed["lexical_overlap_score"]


def test_relation_endpoint_headline_only_and_content_only(tmp_path):
    with TestClient(_app_with_real_models(tmp_path)) as client:
        assert client.post("/api/relation", json={"headline": HEADLINE}).status_code == 200
        assert client.post("/api/relation", json={"content": CONTENT}).status_code == 200


def test_relation_endpoint_validates_like_analyze(tmp_path):
    with TestClient(_app_with_model(tmp_path)) as client:
        assert client.post("/api/relation", json={}).status_code == 422
        assert client.post("/api/relation", json={
            "headline": "   ", "content": ""}).status_code == 422
        assert client.post("/api/relation", json={
            "headline": None, "content": None}).status_code == 422
        assert client.post("/api/relation", json={"content": 123}).status_code == 422
        assert client.post("/api/relation", json={
            "content": "ক" * 20001}).status_code == 422
        assert client.post("/api/relation", json={
            "headline": "ক" * 501}).status_code == 422


def test_relation_endpoint_503_without_any_model(tmp_path):
    with TestClient(_app_without_model(tmp_path)) as client:
        r = client.post("/api/relation", json={"content": "ঢাকায় আজ বৃষ্টি হয়েছে"})
        assert r.status_code == 503
        assert "not available" in r.json()["detail"]
        # And /api/analyze behaves the same way without a model.
        assert client.post("/api/analyze", json={
            "content": "ঢাকায় আজ বৃষ্টি হয়েছে"}).status_code == 503


def test_relation_endpoint_503_without_relation_model(tmp_path):
    # Fake/Real loads (fixture) but no relation model: /api/analyze still
    # works with relation=None, while /api/relation must 503 rather than
    # fabricate a consistency verdict.
    with TestClient(_app_with_model(tmp_path)) as client:
        payload = {"headline": "ঢাকায় বৃষ্টি",
                   "content": "ঢাকায় আজ বৃষ্টি হয়েছে বলে আবহাওয়া অধিদপ্তর জানিয়েছে"}
        analyzed = client.post("/api/analyze", json=payload)
        assert analyzed.status_code == 201, analyzed.text
        assert analyzed.json()["relation"] is None
        r = client.post("/api/relation", json=payload)
        assert r.status_code == 503
        assert "not available" in r.json()["detail"]
