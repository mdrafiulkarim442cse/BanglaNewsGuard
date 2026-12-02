# BanglaNewsGuard — Upgrade Changelog (`docs/UPGRADE_CHANGELOG.md`)

**Branch:** `upgrade/thesis-reliability` (from `main` baseline snapshot)  
**Date:** 2026-12-03

---

## Summary of Engineering & ML Reliability Upgrades

### 1. Calibration Leakage Fix & Verified Production Promotion (`ml/experiments.py`)
- **Fixed In-Sample Leakage:** Replaced single shared `val_cal_idx` (`train_sub / val_cal`) with a strictly disjoint 3-way partition inside training data: `train_base` (`60%`, `n=1,913`), `cal_fit` (`20%`, `n=638`), and `cal_val` (`20%`, `n=638`), guarded by disjoint-index assertions and logged in `calibration_report.json::leakage_audit`.
- **Empirical Calibrator Selection & Promotion:** Evaluated `raw_logreg`, `platt_sigmoid`, `isotonic`, and `linear_svc_platt` cleanly on untouched `cal_val` using proper scoring rules (`Log-Loss` $\rightarrow$ `Brier Score` $\rightarrow$ `ECE`). `platt_sigmoid` won cleanly (`LogLoss = 0.1020` vs `0.1979` raw), reducing random test ECE from `0.1065` $\rightarrow$ **`0.0181`** (time ECE `0.1242` $\rightarrow$ **`0.0161`**), random Brier `0.0525` $\rightarrow$ **`0.0364`**, and lifting random accuracy (`94.61%` $\rightarrow$ **`95.24%`**).
- **Live Serving Alignment:** Promoted 5-fold cross-validated `CalibratedClassifierCV(sigmoid)` (`fake-real-v3-sigmoid`) into `ml/artifacts/fake_real_production.joblib` (preserving `fake_real_raw_logreg.joblib` cleanly alongside `fake_real_calibrated.joblib`), updated `ml/generate_charts.py::_extract_top_features` to support calibrated wrappers cleanly via `_unwrap_linear_estimator`, and exposed `calibration_method` cleanly via `Predictor` and `/api/model/metrics`.

### 2. Group-Disjoint Inner Tuning & Nested Publisher CV (`ml/experiments.py`)
- Updated `_tune_c_pipeline()` with group-aware `_build_inner_folds()` (`StratifiedGroupKFold` / `GroupShuffleSplit`) so `source_grouped_domain` and `near_duplicate_grouped` enforce strict group separation in validation too.
- Upgraded `run_publisher_rigorous_cv()` with nested group-aware `C` tuning across all folds (`GroupKFold(5)`, `StratifiedGroupKFold(5)`), full **22-canonical-domain `LeaveOneGroupOut`**, exact **95% Wilson CIs**, **pooled Out-Of-Fold (`OOF`) metrics and confusion matrices** (`SGKF5 OOF = 50.51%`, `LOGO all-22 OOF = 50.01%`), and explicit mathematical explanations when single-class publishers have undefined per-class Macro-F1 / balanced accuracy.

### 3. CPU Semantic Features, Error Analysis & GPU Script (`ml/features.py`, `ml/experiments.py`, `ml/colab_banglabert_experiment.py`)
- Added CPU-compatible dense LSA features (`TruncatedSVD(64)` over Word+Char TF-IDF: `logreg_word_char_lsa`, achieving `92.40%` clean temporal accuracy vs `87.41%` tuned Word LogReg, and cutting temporal Long-Fake false-real misses from `35.86%` to `14.14%`).
- Added `PairLsaSemanticTransformer` headline–content latent semantic cosine similarity benchmark (`logreg_relation_lsa_paired`: `97.70%` Bal Acc randomly, `92.11%` Bal Acc temporally, and `7.7×` higher swapped-Real detection than baseline binary paired model).
- Added False Positive / False Negative error breakdown (`error_analysis` across `random_stratified`, `source_grouped_domain`, `time_based`) to `fake_real_evaluation.json`.
- Added documented standalone Colab T4 transformer script (`ml/colab_banglabert_experiment.py`) for `csebuetnlp/banglabert` / `xlm-roberta-base`.

### 4. Relation Triage, Matched/Missing Terms & Bilingual Explanations (`ml/features.py`, `ml/explain.py`, `ml/predict_v2.py`, `backend/`, `frontend/`)
- Upgraded `compute_lexical_overlap_metrics()` & `compute_headline_content_overlap()` to return `matched_terms`, `missing_terms`, `matched_digits`, `missing_digits`, and explicit lexical-vs-semantic caveats.
- Added 3-way user-facing triage (`Related` / `Possibly Unrelated` / `Insufficient Evidence`) via `assess_relation_triage()`, flagging `96.5%` of 200 isolated swapped-Real pairs at `2.0%` false alarm without altering `relation_model_prediction`.
- Added plain-language bilingual explanation summaries (`explanation_summary_en`, `explanation_summary_bn`, `uncertainty.reasons_bn`), additive Pydantic schema fields in `backend/app/schemas.py`, dynamic artifact reporting in `routes.py`, and upgraded React cards (`ui.jsx`, `Result.jsx`, `Methodology.jsx`, `Limitations.jsx` fixing stale `17.02%` -> `13.83%`).

### 5. Regression Tests & Thesis Documentation (`tests/`, `docs/`)
- Added `tests/test_calibration_and_leakage.py` verifying zero calibration overlap, inner-fold group disjointness, metadata exclusion, 3-way triage, bilingual summaries, and API schema behavior.
- Created `docs/UPGRADE_AUDIT.md`, `docs/ML_METHODOLOGY.md`, `docs/MODEL_EVALUATION.md`, `docs/DATASET_LIMITATIONS.md`, `docs/TEST-REPORT.md`, and `docs/UPGRADE_CHANGELOG.md`, and updated `README.md` and `docs/PROJECT_LIMITATIONS.md`.
