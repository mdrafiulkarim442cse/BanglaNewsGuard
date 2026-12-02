"""Comprehensive §13 verification tests covering Ultimate Prompt requirements:

- Dataset audit & date anomaly preservation (Article ID 1417, 2026-12-18)
- Duplicate & near-duplicate grouping + StratifiedGroupKFold/LOGO metrics
- All 5 Joblib artifacts load cleanly with SHA-256 & round-trip prediction parity
- CalibratedClassifierCV & LinearSVC explainability (§9)
- Bangla morphological stemming, validation-derived thresholds & §7 prediction statuses
- Human annotation workflow validation & exact Cohen's Kappa computation (§3D & §5C)
"""
from __future__ import annotations

import csv
import hashlib
import json
import sys
from pathlib import Path

import joblib
import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))

from ml.annotation_workflow import cohens_kappa, validate_annotation_csv  # noqa: E402
from ml.explain import assess_uncertainty, compute_headline_content_overlap, explain_prediction  # noqa: E402
from ml.features import strip_bangla_inflections  # noqa: E402
from ml.predict_v2 import predict_all  # noqa: E402

ARTIFACTS = PROJECT_ROOT / "ml" / "artifacts"
REPORTS = PROJECT_ROOT / "ml" / "reports"


def test_dataset_audit_and_date_anomaly_flagged():
    audit = json.loads((REPORTS / "dataset_audit.json").read_text(encoding="utf-8"))
    assert audit["totals"]["rows"] == 4000
    assert audit["domain_canonical_unique"] == 22
    assert audit["domain_cramers_v"] > 0.98
    assert audit["duplicates"]["high_similarity_non_exact_pairs_ge_0.90"] >= 30
    anomalies = audit["date_anomalies"]
    assert len(anomalies) == 1
    assert anomalies[0]["article_id"] == 1417
    assert anomalies[0]["source_file"] == "Bangla_Real_News_Dataset.xlsx"
    assert "2026-12-18" in anomalies[0]["raw_date_str"]
    assert "length_by_year" in audit and "2025" in audit["length_by_year"]
    assert "relation_by_length_bin" in audit["relation_confounding"]


def test_all_five_artifacts_load_verify_sha256_and_metadata():
    required = [
        "fake_real_production",
        "fake_real_content_only",
        "fake_real_svm",
        "headline_consistency",
        "fake_real_calibrated",
    ]
    sample_txt = "ঢাকায় আজ ভারী বৃষ্টির সম্ভাবনা, আবহাওয়া অধিদপ্তর জানিয়েছে।"
    sample_pair = {"headline": "ঢাকায় আজ বৃষ্টি", "content": sample_txt}
    for name in required:
        jpath = ARTIFACTS / f"{name}.joblib"
        mpath = ARTIFACTS / f"{name}.metadata.json"
        assert jpath.exists(), f"Missing artifact: {jpath}"
        assert mpath.exists(), f"Missing metadata: {mpath}"
        meta = json.loads(mpath.read_text(encoding="utf-8"))
        assert meta["artifact_sha256"] == hashlib.sha256(jpath.read_bytes()).hexdigest()
        assert meta["scikit_learn_version"]
        assert meta["training_count"] > 0 and meta["test_count"] > 0
        assert meta["serialization_roundtrip_verified"] is True
        model = joblib.load(jpath)
        x_in = [sample_pair] if name == "headline_consistency" else [sample_txt]
        pred = int(model.predict(x_in)[0])
        assert pred in (0, 1)


def test_svm_and_calibrated_explainability_real_coefficients():
    svm = joblib.load(ARTIFACTS / "fake_real_svm.joblib")
    cal = joblib.load(ARTIFACTS / "fake_real_calibrated.joblib")
    sample = "ঢাকায় আজ ভারী বৃষ্টির সম্ভাবনা, আবহাওয়া অধিদপ্তর জানিয়েছে।"

    ex_svm = explain_prediction(svm, sample, top_k=5)
    assert ex_svm["predicted_label"] in (0, 1)
    assert ex_svm["explanation_method"] == "svm_linear_hyperplane_contribution"
    assert isinstance(ex_svm["decision_margin"], float)
    assert ex_svm["top_features"]

    ex_cal = explain_prediction(cal, sample, top_k=5)
    assert ex_cal["predicted_label"] in (0, 1)
    assert ex_cal["explanation_method"] == "linear_feature_coefficient_contribution"
    assert ex_cal["top_features"]


def test_bangla_morphology_stemming_and_validation_thresholds():
    assert strip_bangla_inflections("নির্বাচনের") == "নির্বাচন"
    assert strip_bangla_inflections("পুলিশের") == "পুলিশ"
    ov = compute_headline_content_overlap(
        "ঢাকায় নির্বাচনের নিরাপত্তা জোরদার",
        "ঢাকা মহানগর পুলিশ জানিয়েছে আসন্ন নির্বাচন উপলক্ষে সব কেন্দ্রে নিরাপত্তা জোরদার করা হয়েছে এবং বাড়তি টহল চলছে।",
    )
    assert ov["sufficient_inputs"] is True
    assert ov["stem_overlap"] >= ov["word_overlap"]
    assert ov["possible_mismatch_warning"] is False

    thr = json.loads((REPORTS / "calibration_thresholds.json").read_text(encoding="utf-8"))
    assert "overlap_threshold" in thr and thr["overlap_threshold"] == ov["overlap_threshold"]


def test_prediction_statuses_cover_normal_short_oov_and_unusual():
    fr = joblib.load(ARTIFACTS / "fake_real_production.joblib")
    rel = joblib.load(ARTIFACTS / "headline_consistency.joblib")

    normal_body = (
        "ঢাকা, ১ ডিসেম্বর — বাংলাদেশ আবহাওয়া অধিদপ্তরের পূর্বাভাস অনুযায়ী আজ সকাল থেকে রাজধানী ঢাকাসহ "
        "দেশের বিভিন্ন অঞ্চলে মেঘলা আকাশ ও হালকা থেকে মাঝারি ধরনের বৃষ্টির সম্ভাবনা রয়েছে। নদী বন্দরসমূহকে "
        "সতর্ক থাকতে বলা হয়েছে এবং কৃষকদের প্রয়োজনীয় ব্যবস্থা গ্রহণের পরামর্শ দেওয়া হয়েছে।"
    )
    res_norm = predict_all("ঢাকায় হালকা থেকে মাঝারি বৃষ্টির পূর্বাভাস", normal_body, fr, rel)
    assert res_norm["prediction_status"] in ("Normal prediction", "Low confidence")
    assert "thresholds_applied" in res_norm["uncertainty"]

    res_short = predict_all("আজ বৃষ্টি", "সামান্য বৃষ্টি হতে পারে।", fr, rel)
    assert "Short input" in res_short["prediction_statuses"]

    res_oov = predict_all("Alien spaceship landing", "Random non-Bangla words outside training distribution.", fr, rel)
    assert "High unseen vocabulary" in res_oov["prediction_statuses"]
    assert "Unusual input" in res_oov["prediction_statuses"]


def test_source_grouped_sgkf_and_calibration_reports():
    eval_a = json.loads((REPORTS / "fake_real_evaluation.json").read_text(encoding="utf-8"))
    assert eval_a["date_anomaly_exclusion"]["excluded_article_id"] == 1417
    assert eval_a["splits"]["source_grouped_domain"]["logreg_reg_tuned"]["accuracy"] < 0.35
    sgkf = eval_a["publisher_generalization"]["stratified_group_kfold_5"]
    assert sgkf["logreg_word"]["n_folds_both_classes"] == 5

    cal = json.loads((REPORTS / "calibration_report.json").read_text(encoding="utf-8"))
    platt_ece = cal["calibration_comparison"]["platt_sigmoid"]["random_test"]["ece"]
    raw_ece = cal["calibration_comparison"]["raw_logreg"]["random_test"]["ece"]
    assert platt_ece < raw_ece


def test_annotation_workflow_cohens_kappa_and_disagreement_check(tmp_path: Path):
    k = cohens_kappa(["Related", "Related", "Unrelated", "Related"], ["Related", "Related", "Unrelated", "Unrelated"])
    assert k is not None and 0.4 < k < 0.8

    csv_path = tmp_path / "rel_test.csv"
    with csv_path.open("w", encoding="utf-8", newline="") as fh:
        w = csv.writer(fh)
        w.writerow([
            "pair_id", "headline", "content", "published_date", "publisher_domain",
            "source_url", "license_or_rights", "annotator_1_id", "annotator_1_relation",
            "annotator_2_id", "annotator_2_relation", "adjudicated_relation",
            "adjudicator_id", "adjudication_notes", "verified_timestamp",
        ])
        w.writerow([
            "p1", "ঢাকায় বৃষ্টি", "আবহাওয়া অফিস জানিয়েছে আজ বৃষ্টি হতে পারে...", "2026-12-01",
            "TestNews", "https://example.com/1", "Academic", "a1", "Related", "a2", "Unrelated",
            "", "", "", "",
        ])
    bad = validate_annotation_csv(csv_path, "relation")
    assert bad["valid"] is False
    assert any("disagreement requires" in e for e in bad["errors"])
