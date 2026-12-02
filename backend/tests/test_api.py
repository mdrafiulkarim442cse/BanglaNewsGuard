"""API tests for BanglaNewsGuard.

The 'valid input' tests use a tiny pipeline trained in the test
itself on hand-written Bangla sentences, saved to a temp file.
That fixture model exists ONLY to verify the API wiring -- it is
not the real BanglaFakeNews2025 model, and its predictions must
never be presented as real performance.
"""
import sys
from pathlib import Path

import joblib
import pytest
from fastapi.testclient import TestClient

PROJECT_ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_ROOT))

from backend.app.config import Settings  # noqa: E402
from backend.app.main import create_app  # noqa: E402
from ml.train import build_pipeline  # noqa: E402

REAL = [
    "ঢাকায় আজ বৃষ্টি হয়েছে আবহাওয়া অধিদপ্তর জানিয়েছে",
    "সরকার নতুন শিক্ষা নীতি ঘোষণা করেছে বলে জানা গেছে",
    "জাতীয় সংসদে আজ বাজেট পেশ করা হয়েছে",
    "বাংলাদেশ ক্রিকেট দল আজ ম্যাচ জিতেছে",
    "ঢাকা বিশ্ববিদ্যালয়ে ভর্তি পরীক্ষা অনুষ্ঠিত হয়েছে",
    "পদ্মা সেতু দিয়ে যান চলাচল স্বাভাবিক রয়েছে",
    "স্বাস্থ্য মন্ত্রণালয় নতুন হাসপাতাল উদ্বোধন করেছে",
    "আজ ঢাকার তাপমাত্রা ৩০ ডিগ্রি সেলসিয়াস ছিল",
]
FAKE = [
    "চাঁদে আজ বাংলাদেশের পতাকা উড়েছে বলে দাবি",
    "ঢাকায় আগামীকাল সোনা বৃষ্টি হবে বলে শোনা যাচ্ছে",
    "একটি গাছে হঠাৎ সোনার ফল ধরেছে বলে দাবি করা হচ্ছে",
    "মঙ্গল গ্রহ থেকে এলিয়েন ঢাকায় এসেছে বলে গুজব",
    "আগামীকাল থেকে টাকা ছাড়া সবকিছু ফ্রি হবে বলে দাবি",
    "একজন মানুষ উড়তে পারে বলে ভিডিও ভাইরাল হয়েছে",
    "ঢাকার রাস্তায় হঠাৎ হীরার খনি পাওয়া গেছে বলে দাবি",
    "আগামী সপ্তাহে পৃথিবী থেমে যাবে বলে গুজব ছড়িয়েছে",
]


def _fixture_model_path(tmp_path: Path) -> Path:
    pipe = build_pipeline(
        {"name": "word_unigram_bigram", "analyzer": "word",
         "ngram_range": (1, 2), "max_features": 5000}, 1.0)
    pipe.fit(REAL + FAKE, [1] * len(REAL) + [0] * len(FAKE))
    path = tmp_path / "model.joblib"
    joblib.dump(pipe, path)
    return path


def _app_with_model(tmp_path: Path):
    # Point BOTH model paths at the fixture: the production path takes
    # precedence, so leaving it at the default would load the real
    # trained model instead of the tiny fixture.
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


def test_health_ok_with_model(tmp_path):
    with TestClient(_app_with_model(tmp_path)) as client:
        r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"
    assert body["model_loaded"] is True
    assert body["model"] == "Logistic Regression"
    assert body["database"] == "ok"


def test_valid_news_input_and_response_structure(tmp_path):
    with TestClient(_app_with_model(tmp_path)) as client:
        r = client.post("/api/analyze", json={
            "headline": "ঢাকায় বৃষ্টি",
            "content": "ঢাকায় আজ বৃষ্টি হয়েছে বলে আবহাওয়া অধিদপ্তর জানিয়েছে",
        })
        assert r.status_code == 201, r.text
        body = r.json()
        # Response structure -- values come from the model, not hardcoded.
        assert body["prediction"] in ("fake_like", "real_like")
        assert body["display_label"] in ("সম্ভাব্য সত্য", "সম্ভাব্য ভুয়া")
        assert body["model_score"] is None or 0.0 <= body["model_score"] <= 1.0
        assert body["model"] == "Logistic Regression"
        assert body["requires_verification"] is True
        assert "not independent fact verification" in body["disclaimer"]
        assert set(body["probabilities"]) == {"real", "fake"}
        assert "id" in body and "created_at" in body

        # It was stored: history + statistics reflect it.
        hist = client.get("/api/history")
        assert hist.status_code == 200
        assert hist.json()["total"] == 1
        assert hist.json()["items"][0]["prediction"] == body["prediction"]
        stats = client.get("/api/statistics")
        assert stats.status_code == 200
        assert stats.json()["total_analyses"] == 1
        assert stats.json()["fake_like"] + stats.json()["real_like"] == 1


def test_analyze_headline_only(tmp_path):
    with TestClient(_app_with_model(tmp_path)) as client:
        r = client.post("/api/analyze", json={
            "headline": "বাংলাদেশ ক্রিকেট দল আজ ম্যাচ জিতেছে"})
        assert r.status_code == 201, r.text


def test_empty_headline_and_content_rejected(tmp_path):
    with TestClient(_app_with_model(tmp_path)) as client:
        assert client.post("/api/analyze", json={}).status_code == 422
        assert client.post("/api/analyze", json={
            "headline": "   ", "content": ""}).status_code == 422
        assert client.post("/api/analyze", json={
            "headline": None, "content": None}).status_code == 422


def test_invalid_input_rejected(tmp_path):
    with TestClient(_app_with_model(tmp_path)) as client:
        # Wrong type.
        assert client.post("/api/analyze", json={"content": 123}).status_code == 422
        # Over the length limit.
        assert client.post("/api/analyze", json={
            "content": "ক" * 20001}).status_code == 422
        assert client.post("/api/analyze", json={
            "headline": "ক" * 501}).status_code == 422
        # Unknown history id.
        assert client.get("/api/history/9999").status_code == 404


def test_missing_model_health_degraded_and_analyze_503(tmp_path):
    with TestClient(_app_without_model(tmp_path)) as client:
        health = client.get("/api/health")
        assert health.status_code == 200
        assert health.json()["status"] == "degraded"
        assert health.json()["model_loaded"] is False
        assert health.json()["model"] is None

        r = client.post("/api/analyze", json={
            "content": "ঢাকায় আজ বৃষ্টি হয়েছে"})
        assert r.status_code == 503
        assert "not available" in r.json()["detail"]
        # History / statistics still work without a model.
        assert client.get("/api/history").json()["total"] == 0
        assert client.get("/api/statistics").json()["total_analyses"] == 0


def test_history_delete(tmp_path):
    with TestClient(_app_with_model(tmp_path)) as client:
        created = client.post("/api/analyze", json={
            "content": "ঢাকায় আজ বৃষ্টি হয়েছে বলে আবহাওয়া অধিদপ্তর জানিয়েছে"})
        record_id = created.json()["id"]
        assert client.delete(f"/api/history/{record_id}").status_code == 204
        assert client.get("/api/history").json()["total"] == 0
        assert client.delete(f"/api/history/{record_id}").status_code == 404


def test_no_paths_or_secrets_in_error_responses(tmp_path):
    with TestClient(_app_without_model(tmp_path)) as client:
        body = client.post("/api/analyze", json={
            "content": "ঢাকায় আজ বৃষ্টি হয়েছে"}).json()
        assert "home" not in str(body).lower()
        assert "BNG_" not in str(body)
        assert ".joblib" not in str(body)


def test_model_metrics_returns_real_evaluation(tmp_path):
    # The endpoint reads ml/reports/*.json (real Milestone 2 reports).
    with TestClient(_app_with_model(tmp_path)) as client:
        r = client.get("/api/model/metrics")
        assert r.status_code == 200
        body = r.json()
        assert body["status"] == "ok"
        assert body["models"]["fake_real"]["loaded"] is True
        ev = body["evaluation"]["fake_real"]["splits"]["random_stratified"]
        assert ev["logreg_headline_content"]["accuracy"] > 0.9  # measured, not invented
        assert body["evaluation"]["relation"]["splits"]["random_stratified"]["logreg_relation"]["macro_f1"] > 0.9


def test_model_metrics_no_model(tmp_path):
    with TestClient(_app_without_model(tmp_path)) as client:
        r = client.get("/api/model/metrics")
        assert r.status_code == 200
        assert r.json()["status"] == "no_model"
        assert r.json()["evaluation"] == {}


def test_analyze_returns_both_models_explanation_and_uncertainty(tmp_path):
    with TestClient(_app_with_real_models(tmp_path)) as client:
        r = client.post("/api/analyze", json={
            "headline": "ঢাকায় আজ ভারী বৃষ্টির সম্ভাবনা",
            "content": "ঢাকা, ১ ডিসেম্বর — আবহাওয়া অধিদপ্তর জানিয়েছে, আজ ঢাকা ও আশপাশের এলাকায় ভারী বৃষ্টি হতে পারে। সকাল থেকে আকাশ মেঘলা রয়েছে।",
        })
        assert r.status_code == 201, r.text
        body = r.json()
        assert body["prediction"] in ("fake_like", "real_like")
        # Module B & §4D fields: relation_model_prediction, lexical_overlap_score,
        # possible_mismatch_warning, uncertainty_warning present without overwriting verdict.
        assert body["relation"]["prediction"] in ("related", "unrelated")
        assert body["relation_model_prediction"] == body["relation"]["prediction"]
        assert body["lexical_overlap_score"] is not None
        assert "triggered" in body["possible_mismatch_warning"]
        assert body["uncertainty_warning"] == body["uncertainty"]
        assert set(body["relation"]["probabilities"]) == {"related", "unrelated"}
        # Module C: explanations present, with valid directions and numeric
        # contributions. Whole-word tokens are covered by the tokenizer
        # unit test in tests/test_explainability.py.
        feats = body["explanation_fake_real"]["top_features"]
        assert feats, "expected explanation features"
        assert all(f["direction"] in ("towards_predicted", "against_predicted") for f in feats)
        assert all(isinstance(f["contribution"], (int, float)) for f in feats)
        assert body["explanation_relation"]["top_features"]
        # Module D: uncertainty block present with calibrated flags.
        assert "uncertain" in body["uncertainty"]
        assert "oov_rate" in body["uncertainty"]
        # Stored history carries the relation result.
        item = client.get(f"/api/history/{body['id']}").json()
        assert item["relation"]["prediction"] == body["relation"]["prediction"]


def test_headline_reaches_the_prediction_pipeline(tmp_path):
    # Same content, different headline -> the production model's score
    # or explanation must change, proving the headline is a real input.
    with TestClient(_app_with_real_models(tmp_path)) as client:
        content = "ঢাকা, ১ ডিসেম্বর — আবহাওয়া অধিদপ্তর জানিয়েছে, আজ ঢাকা ও আশপাশের এলাকায় ভারী বৃষ্টি হতে পারে। সকাল থেকে আকাশ মেঘলা রয়েছে।"
        a = client.post("/api/analyze", json={"headline": "ঢাকায় আজ ভারী বৃষ্টির সম্ভাবনা", "content": content}).json()
        b = client.post("/api/analyze", json={"headline": "চাঁদে আজ বাংলাদেশের পতাকা উড়েছে", "content": content}).json()
        assert (a["model_score"] != b["model_score"]
                or a["explanation_fake_real"]["top_features"] != b["explanation_fake_real"]["top_features"])
        # And content-only vs headline+content differ as well.
        c = client.post("/api/analyze", json={"content": content}).json()
        assert (a["model_score"] != c["model_score"]
                or a["explanation_fake_real"]["top_features"] != c["explanation_fake_real"]["top_features"])


def test_analyze_rate_limit(tmp_path):
    settings = Settings(
        production_path=_fixture_model_path(tmp_path),
        relation_path=tmp_path / "no-relation.joblib",
        model_path=_fixture_model_path(tmp_path),
        db_path=tmp_path / "app.db",
        rate_limit_per_minute=2,
    )
    with TestClient(create_app(settings)) as client:
        payload = {"content": "ঢাকায় আজ বৃষ্টি হয়েছে বলে আবহাওয়া অধিদপ্তর জানিয়েছে"}
        assert client.post("/api/analyze", json=payload).status_code == 201
        assert client.post("/api/analyze", json=payload).status_code == 201
        r = client.post("/api/analyze", json=payload)
        assert r.status_code == 429
        assert "Too many requests" in r.json()["detail"]


def test_clear_all_history_and_partial_relation_unavailable(tmp_path):
    # Even when relation model is missing, Fake/Real returns a valid result
    # with relation=None instead of failing or fabricating a consistency verdict.
    with TestClient(_app_with_model(tmp_path)) as client:
        r1 = client.post("/api/analyze", json={"headline": "ঢাকায় বৃষ্টি", "content": "ঢাকায় আজ বৃষ্টি হয়েছে বলে আবহাওয়া অধিদপ্তর জানিয়েছে"})
        r2 = client.post("/api/analyze", json={"headline": "ক্রিকেট জয়", "content": "বাংলাদেশ ক্রিকেট দল আজ ম্যাচ জিতেছে"})
        assert r1.status_code == 201 and r2.status_code == 201
        assert r1.json()["relation"] is None
        assert client.get("/api/history").json()["total"] == 2

        cleared = client.delete("/api/history")
        assert cleared.status_code == 200
        assert cleared.json()["deleted"] == 2
        assert client.get("/api/history").json()["total"] == 0
