"""Regression tests for calibration leakage prevention, group-aware tuning, metadata exclusion, and relation triage."""
import json
import sys
from pathlib import Path

import joblib
import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from ml import experiments as exp  # noqa: E402
from ml.predict_v2 import predict_all  # noqa: E402

ARTIFACTS = PROJECT_ROOT / "ml" / "artifacts"
REPORTS = PROJECT_ROOT / "ml" / "reports"


def test_calibration_split_disjoint_zero_overlap():
    cal_rep = json.loads((REPORTS / "calibration_report.json").read_text(encoding="utf-8"))
    audit = cal_rep.get("leakage_audit", {})
    assert audit.get("leakage_fixed") is True
    assert audit.get("fit_eval_overlap_count") == 0
    counts = audit.get("split_counts", {})
    assert counts["train_base"] > 0 and counts["cal_fit"] > 0 and counts["cal_val"] > 0

    # Synthetic 3-way verification: verify val_calibration count matches disjoint split size
    rng = np.random.default_rng(42)
    texts = np.array(
        [f"বাংলা সংবাদ প্রতিবেদন সত্য খবর সংখ্যা {i}" if i % 2 == 0 else f"ভুয়া গুজব বানানো দাবি ভাইরাল পোস্ট {i}" for i in range(120)]
    )
    y = np.array([i % 2 for i in range(120)])
    # Use 60 train / 30 rand test / 30 time test
    res = exp.run_calibration_and_threshold_study(
        texts[:60], y[:60], texts[60:90], y[60:90], texts[90:], y[90:], prod_C=1.0
    )
    la = res["leakage_audit"]
    assert la["fit_eval_overlap_count"] == 0
    assert la["split_counts"]["train_base"] + la["split_counts"]["cal_fit"] + la["split_counts"]["cal_val"] == 60
    assert res["calibration_comparison"]["raw_logreg"]["val_calibration"]["n_test"] == la["split_counts"]["cal_val"]


def test_inner_tuning_group_disjointness():
    y = np.array([0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1])
    groups = np.array(["G1", "G1", "G2", "G2", "G3", "G3", "G4", "G4", "G5", "G5", "G6", "G6"])
    folds, mode = exp._build_inner_folds(y, groups=groups, n_splits=3)
    assert "group" in mode
    assert len(folds) >= 1
    for tr_idx, va_idx in folds:
        assert set(tr_idx.tolist()).isdisjoint(set(va_idx.tolist()))
        assert set(groups[tr_idx].tolist()).isdisjoint(set(groups[va_idx].tolist()))


def test_forbidden_metadata_columns_never_used_as_features():
    fr = joblib.load(ARTIFACTS / "fake_real_production.joblib")
    rel = joblib.load(ARTIFACTS / "headline_consistency.joblib")
    fr_step = fr.named_steps.get("tfidf") or fr.named_steps.get("features")
    rel_step = rel.named_steps.get("features") or rel.named_steps.get("tfidf")

    fr_vocab = {str(x).lower() for x in fr_step.get_feature_names_out()}
    rel_vocab = {str(x).lower() for x in rel_step.get_feature_names_out()}
    for forbidden in ("earki.com", "facebook page", "f-type", "article_id", "article id"):
        assert forbidden not in fr_vocab
        assert forbidden not in rel_vocab


def test_relation_triage_three_states_and_bilingual_summary():
    fr = joblib.load(ARTIFACTS / "fake_real_production.joblib")
    rel = joblib.load(ARTIFACTS / "headline_consistency.joblib")

    # 1. Related Bangla news article
    body = (
        "ঢাকা, ১ ডিসেম্বর — বাংলাদেশ আবহাওয়া অধিদপ্তরের পূর্বাভাস অনুযায়ী আজ সকাল থেকে রাজধানী ঢাকাসহ "
        "দেশের বিভিন্ন অঞ্চলে মেঘলা আকাশ ও হালকা থেকে মাঝারি ধরনের বৃষ্টির সম্ভাবনা রয়েছে। নদী বন্দরসমূহকে "
        "সতর্ক থাকতে বলা হয়েছে এবং কৃষকদের প্রয়োজনীয় ব্যবস্থা গ্রহণের পরামর্শ দেওয়া হয়েছে।"
    )
    res_rel = predict_all("ঢাকায় হালকা থেকে মাঝারি বৃষ্টির পূর্বাভাস", body, fr, rel)
    assert res_rel["relation"]["relation_assessment"] == "Related"
    assert res_rel["relation"]["matched_terms"]
    assert res_rel["explanation_summary_en"] and res_rel["explanation_summary_bn"]

    # 2. Mismatched / Possibly Unrelated headline vs body
    res_unrel = predict_all("চাঁদে বাংলাদেশের কৃত্রিম উপগ্রহ অবতরণ ও মহাকাশ গবেষণা সফল", body, fr, rel)
    assert res_unrel["relation"]["relation_assessment"] == "Possibly Unrelated"
    assert res_unrel["relation"]["missing_terms"]
    assert res_unrel["possible_mismatch_warning"]["triggered"] is True

    # 3. Insufficient Evidence when body is shorter than 10 tokens
    res_insuff = predict_all("ঢাকায় আজ বৃষ্টি", "সামান্য বৃষ্টি হতে পারে।", fr, rel)
    assert res_insuff["relation"]["relation_assessment"] == "Insufficient Evidence"
    assert res_insuff["uncertainty"]["reasons_bn"]


def test_api_returns_upgraded_calibration_triage_and_summaries(tmp_path):
    from fastapi.testclient import TestClient
    from backend.app.config import Settings
    from backend.app.main import create_app

    settings = Settings(
        production_path=ARTIFACTS / "fake_real_production.joblib",
        relation_path=ARTIFACTS / "relation.joblib",
        model_path=tmp_path / "unused.joblib",
        db_path=tmp_path / "upgrade_test.db",
    )
    with TestClient(create_app(settings)) as client:
        r_met = client.get("/api/model/metrics")
        assert r_met.status_code == 200
        met = r_met.json()
        assert met["models"]["fake_real"]["calibration_method"] == "sigmoid"
        assert met["evaluation"]["calibration"]["leakage_audit"]["leakage_fixed"] is True

        r_an = client.post("/api/analyze", json={
            "headline": "চাঁদে বাংলাদেশের কৃত্রিম উপগ্রহ অবতরণ সফল",
            "content": "ঢাকা, ১ ডিসেম্বর — বাংলাদেশ আবহাওয়া অধিদপ্তর জানিয়েছে আজ সারাদেশে হালকা বৃষ্টির সম্ভাবনা রয়েছে এবং কৃষকদের সতর্ক থাকতে বলা হয়েছে।",
        })
        assert r_an.status_code == 201, r_an.text
        res = r_an.json()
        assert res["model_calibration_method"] == "sigmoid"
        assert res["relation"]["relation_assessment"] == "Possibly Unrelated"
        assert res["explanation_summary_bn"] and res["explanation_summary_en"]
        assert res["relation"]["missing_terms"]


def test_v1_branding_and_version_consistency(tmp_path):
    from fastapi.testclient import TestClient
    from backend.app.config import Settings
    from backend.app.main import create_app

    branding = json.loads((PROJECT_ROOT / "branding.json").read_text(encoding="utf-8"))
    root_pkg = json.loads((PROJECT_ROOT / "package.json").read_text(encoding="utf-8"))
    fe_pkg = json.loads((PROJECT_ROOT / "frontend" / "package.json").read_text(encoding="utf-8"))

    assert branding["displayVersion"] == "v1.0"
    assert branding["version"] == "1.0.0"
    assert root_pkg["version"] == "1.0.0"
    assert fe_pkg["version"] == "1.0.0"

    settings = Settings(
        production_path=ARTIFACTS / "fake_real_production.joblib",
        relation_path=ARTIFACTS / "relation.joblib",
        model_path=tmp_path / "unused.joblib",
        db_path=tmp_path / "brand_test.db",
    )
    app = create_app(settings)
    assert app.version == "1.0.0"
    with TestClient(app) as client:
        r_root = client.get("/")
        assert r_root.status_code == 200
        assert "text/html" in r_root.headers.get("content-type", "")
        assert "BanglaNewsGuard" in r_root.text

        r_status = client.get("/api/status")
        assert r_status.status_code == 200
        rb = r_status.json()
        assert rb["version"] == "v1.0"
        assert rb["developer"] == "Md. Rafiul Karim"
        assert rb["copyright"] == "© 2026 Md. Rafiul Karim. All rights reserved."

        r_h = client.get("/api/health")
        assert r_h.status_code == 200
        assert r_h.json()["app_version"] == "v1.0"
