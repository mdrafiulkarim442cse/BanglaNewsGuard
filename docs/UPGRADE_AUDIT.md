# BanglaNewsGuard v0.2.0 — Pre-Upgrade Repository Audit (`docs/UPGRADE_AUDIT.md`)

> **Historical Pre-Upgrade Snapshot:** This audit documents the repository state *before* the leak-free 3-way calibration (`fake-real-v3-sigmoid`), nested publisher CV, and `v1.0` FYDP finalization upgrades. For current post-upgrade results and engineering changes, see [`docs/UPGRADE_CHANGELOG.md`](UPGRADE_CHANGELOG.md), [`docs/MODEL_EVALUATION.md`](MODEL_EVALUATION.md), and [`docs/FYDP_FINALIZATION_CHANGELOG.md`](FYDP_FINALIZATION_CHANGELOG.md).

**Audit Date:** 2026-12-03  
**Git Backup Baseline:** `main` branch commit `chore: baseline v0.2.0 snapshot before reliability upgrade` (`upgrade/thesis-reliability` working branch)  
**Target Dataset (Immutable):** `BanglaFakeNews2025 v3` (`DOI: 10.17632/c6hf7g5f3t.3`, License: `CC BY 4.0`) at `data/raw/` (`Bangla_Real_News_Dataset.xlsx`, `Bangla_Fake_News_Dataset.xlsx`)  
**Host Runtime Verified:** Windows 11, `7.68 GB` RAM, Intel64 Family 6 Model 154 CPU, Python `3.12.10`, `scikit-learn 1.5.2`, `scipy 1.17.1`, `pandas 2.2.3`, `numpy 1.26.4`, `joblib 1.4.2`, `fastapi 0.115.6`, `pytest 8.3.4`. Note: `torch`, `transformers`, `sentence_transformers`, `lightgbm`, and `xgboost` are **not installed** in `.venv`.

---

## 1. Existing System Architecture

BanglaNewsGuard is a modular four-tier local web application and reproducible ML experiment workspace:

1. **ML Research, Auditing & Training Pipeline (`ml/`):**
   - `ml/preprocess.py`: Unicode NFKC normalization, zero-width stripping, URL/punctuation normalization, hash deduplication, and `near_duplicate_key`.
   - `ml/features.py`: Domain/source canonicalization (`22` canonical domains, `43` canonical sources), Bangla suffix inflection normalization, word truncation (`100` / `200` words), `compute_lexical_overlap_metrics()` (`word_overlap`, `stem_overlap`, `char3_overlap`, `bigram_overlap`, `digit_entity_match`, composite `lexical_overlap_score`), and paired sklearn transformers (`PairFieldSelector`, `PairSimilarityFeatures`, `PairVocabularyOOV`).
   - `ml/experiments.py` (`1,188` lines): Reproducible benchmark runner generating splits, calibration comparisons, publisher-grouped cross-validation, length-bias ablation, Relation evaluation, and `.joblib` + JSON report exports.
   - `ml/explain.py`: Linear model feature contribution extraction (`coef_ * x_i`), headline–content overlap diagnostics, and 4-factor uncertainty gating (`confidence < 0.55`, `OOV > 0.50`, `< 25` words, dominant non-Bangla script).
   - `ml/predict_v2.py`: Dual-model inference engine combining Module A (Fake/Real), Module B (Relation), non-overwriting overlap warning, explanations, and status tags.
   - `ml/audit_dataset.py`, `ml/generate_charts.py`, `ml/annotation_workflow.py`, `ml/train.py`.

2. **Artifacts & Reports (`ml/artifacts/`, `ml/reports/`, mirrored `backend/ml/reports/`):**
   - Saved `.joblib` models: `fake_real_production.joblib`, `fake_real_calibrated.joblib`, `fake_real_content_only.joblib`, `fake_real_svc.joblib`, `fake_real_svm.joblib`, `relation.joblib`, `headline_consistency.joblib`, each with matching `.metadata.json`.
   - Evaluation reports read live by `/api/model/metrics`: `fake_real_evaluation.json`, `relation_evaluation.json`, `calibration_report.json`, `calibration_thresholds.json`, `length_bias_evaluation.json`, `headline_matching_analysis.json`, `model_selection_report.json`, `synthetic_stress_report.json`, `dataset_audit.json`.

3. **FastAPI Backend (`backend/app/` & `api/index.py`):**
   - `backend/app/config.py`: Resolves `DEFAULT_PRODUCTION_PATH` (`ml/artifacts/fake_real_production.joblib`), `DEFAULT_RELATION_PATH` (`ml/artifacts/relation.joblib`), fallback paths, and SQLite path (`backend/data/app.db` or `/tmp/banglanewsguard.db` on Vercel).
   - `backend/app/services/predictor.py`: Loads `fake_real_production.joblib` and `relation.joblib` cleanly at startup, runs `predict_all()`, and falls back safely if missing.
   - `backend/app/services/sample_loader.py`: Reads both unmodified Excel datasets (`Bangla_Fake_News_Dataset.xlsx`, `Bangla_Real_News_Dataset.xlsx`) and provides strict alternating non-repeating random sampling (`1st click Fake -> 2nd click Real -> 3rd Fake -> ...`) with all 10 original columns preserved.
   - `backend/app/services/history.py` & `models.py`: SQLite persistence & analytics statistics.
   - `backend/app/api/routes.py`: Routes `/api/health`, `/api/model/metrics`, `/api/analyze`, `/api/history`, `/api/history/{id}`, `/api/statistics`, `/api/samples/status`, `/api/samples/next`, `/api/samples/reset`.

4. **React 19 + Vite Frontend (`frontend/src/`):**
   - Bilingual (`EN` / `BN`) UI (`i18n.jsx`), routes `/`, `/analyzer`, `/result/:id`, `/methodology`, `/limitations`, `/history`, `/dashboard`, `/about`, `/references`.

---

## 2. Dataset Structure (`BanglaFakeNews2025 v3`)

- **Raw Records:** `4,000` rows (`2,000` Real `Label=1`, `2,000` Fake `Label=0`), `10` columns (`Article ID`, `Domain`, `Date`, `Category`, `Headline`, `Content`, `Label`, `Source`, `Relation`, `F-Type`). Zero missing labels.
- **After Exact/Normalized Deduplication:** `3,987` rows (`1,993` Real, `1,994` Fake), `3,946` near-duplicate clusters (`35` high-similarity pairs $\ge 0.90$).
- **Extreme Domain Confounding (`Cramér's V = 0.9862` across `22` canonical domains):**
  - `Facebook Page` contributes `1,426` deduplicated Fake rows and `0` Real rows (`2.59%` LOPO accuracy when held out).
  - `Earki.com` contributes `527` Fake rows and `0` Real rows (`0.38%` LOPO accuracy when held out).
  - Together `Facebook Page` + `Earki.com` account for ~98% of Fake rows, while mainstream news portals supply almost exclusively Real rows.
- **Extreme Relation Label Confounding:** `3,451 Related` vs `536 Unrelated`. All `536` `Unrelated` rows occur in `Label=0` (Fake), and `527 / 536` (`98.32%`) originate from `Earki.com` satire articles; `2,000 / 2,000` Real rows are labeled `Related`.
- **Metadata Anomaly:** `Article ID 1417` has an anomalous year date handled cleanly by excluding it from chronological splits (`n = 2,447`).

---

## 3. Identified Critical Bugs, Leakage Risks & Documentation Contradictions

### Bug 1 — CRITICAL: In-Sample Calibration Fitting & Selection Leakage (`ml/experiments.py:452-514`)
In `run_calibration_and_threshold_study()`:
- `X_tr` is split into `tr_sub_idx` (`82%`) and a single `val_cal_idx` (`18%`).
- `platt_clf` (`CalibratedClassifierCV(..., method="sigmoid", cv="prefit")`) and `iso_clf` (`method="isotonic", cv="prefit"`) are **fit directly on `(Z_val, y_val)` (`val_cal_idx`)**.
- Immediately afterward, `val_calibration` metrics (line 477), `best_cal_name` selection (lines 483–487), and `confidence_threshold_sweep` (lines 490–513) are **evaluated on that same `val_cal_idx`**.
- **Measured consequence:** Isotonic regression memorizes its own fit split to **`ECE = 0.0000`** and **`Brier = 0.0176`** on `val_calibration`, winning `best_calibrator_on_validation = "isotonic"` — yet on unseen `random_test` (`n=798`), **`Platt Sigmoid` (`ECE = 0.0104`, `Brier = 0.0336`, `Acc = 0.9549`) materially outperforms `Isotonic` (`ECE = 0.0293`, `Brier = 0.0382`, `Acc = 0.9474`)**.

### Bug 2 — CRITICAL: Random Inner Hyperparameter Validation Inside Grouped Splits (`ml/experiments.py:220-254` & `687-732`)
- `_tune_c_pipeline()` unconditionally runs `train_test_split(..., stratify=y_tr)` with **zero group awareness**.
- When called for `source_grouped_domain` (canonical publisher holdout) or `near_duplicate_grouped`, inner `C` selection leaks articles from the *same* publishers and near-duplicate clusters across inner train/val folds.

### Bug 3 — Uncalibrated Live Production Artifact & Contradictory Rationale (`backend/app/config.py:15`, `model_selection_report.json:7`)
- `backend/app/config.py` serves `fake_real_production.joblib` (`fake-real-v2`, raw `LogisticRegression C=3.0`), which exhibits **`ECE = 0.0846–0.0953` on Random and `ECE = 0.1059` on Time** (noticeably under-confident/mis-scaled probability bins).
- Meanwhile, `fake_real_calibrated.joblib` exists unused on disk and fits Isotonic (`cv=5`), while `model_selection_report.json` erroneously states *"raw LogisticRegression(C=3.0) already achieves near-optimal calibration cleanly"* alongside claiming Isotonic won validation cleanly.
- Live serving needs an empirical decision on **unbiased disjoint validation (`train_base` / `cal_fit` / `cal_val`)**: whether Platt calibration lowers ECE/Brier on held-out random, temporal, and domain-grouped splits without hurting linear interpretability (`Module C` token weights via `calibrated_classifiers_[0].estimator` or wrapped linear base model).

### Bug 4 — Incomplete Publisher-Rigorous CV Reporting (`ml/experiments.py` `publisher_generalization`)
- `run_publisher_rigorous_cv()` currently hardcodes `C=1.0` instead of group-aware nested inner tuning.
- Omitted in `fake_real_evaluation.json`: pooled out-of-fold (`OOF`) predictions + confusion matrix across folds/LOPO, `95%` confidence intervals (`Wilson` / bootstrap), and per-publisher precision / recall / Macro-F1 / balanced accuracy with explicit annotation when a held-out publisher contains only a single class (`Facebook Page`, `Earki.com`).

### Bug 5 — Relation Detection Confounding, Within-Fake Leakage & Limited Triage (`ml/experiments.py:853-867`, `ml/explain.py`, `ml/predict_v2.py`)
- `within_fake_independent_eval` splits `df_fake_only` (`Label=0`) using random `train_test_split`, leaking `Earki.com` (`527/536 Unrelated`) and `Facebook Page` (`1,426` Fake) across train and test.
- On authentic swapped-Real pairs (`synthetic_stress_report.json`), `relation.joblib` catches only **`6.0%`** of swaps (because it over-relies on `Earki.com`/satire cues rather than consistency), whereas our pairwise overlap cutoff (`0.42`) flags **`100.0%`** at `2.0%` false alarm.
- Prediction output lacks a unified 3-way user-facing relation assessment (`Related`, `Possibly Unrelated`, `Insufficient Evidence`) combining non-overwriting cues transparently, and lacks explicit EN/BN explanations showing **matched headline key words** and **missing headline stems/digits/entities**.

### Bug 6 — Stale Frontend Metric & Hardcoded Artifact Name (`Limitations.jsx`, `routes.py`)
- `frontend/src/pages/Limitations.jsx` `L3` lines `38, 40` still cite `১৬/৯৪টি (17.02%)` instead of verified current model values (`13/94` or updated Phase C error-analysis values).
- `backend/app/api/routes.py:98` hardcodes `"production_artifact": "fake_real_production.joblib"`; metadata & route should report exact loaded artifact cleanly.
- No automated tests currently fail-fast on calibration fit-vs-eval disjointness or group-aware inner tuning (`test_calibration_and_leakage.py` missing).

---

## 4. Planned Upgrade Phases & Target Files

- **Phase A (Reliability & Leakage Fixes):** `ml/experiments.py`, `backend/app/config.py`, `backend/app/services/predictor.py`, `ml/explain.py` (calibrated wrapper XAI coefficient extraction), `tests/test_calibration_and_leakage.py`.
- **Phase B (Relation Detection & Explanations):** `ml/features.py`, `ml/experiments.py`, `ml/explain.py`, `ml/predict_v2.py`, `backend/app/schemas.py`, `backend/app/api/routes.py`, `backend/app/services/history.py` (additive fields only, preserving existing contracts).
- **Phase C (CPU-Compatible NLP & Error Analysis):** `ml/experiments.py` (Word vs Word+Char vs LinearSVC vs CPU `TruncatedSVD` LSA semantic features + dense headline-content SVD cosine similarity, FP/FN error analysis, clean short/OOV/mismatch cautions, `notebooks/` or documented Colab transformer comparison script for `BanglaBERT` / `mBERT` since `torch`/`transformers` are absent on this 7.68 GB CPU host), `ml/generate_charts.py`, `backend/ml/reports/` sync.
- **Phase D (UI, Reproducible Tests & Thesis Docs):** `frontend/src/pages/{Methodology.jsx,Limitations.jsx,Result.jsx}`, `frontend/src/i18n.jsx`, `backend/tests/test_api.py`, `tests/`, `docs/{ML_METHODOLOGY.md,MODEL_EVALUATION.md,DATASET_LIMITATIONS.md,TEST-REPORT.md,UPGRADE_CHANGELOG.md}`, `README.md`, synced root `TEST-REPORT.md`, and updated zip package.

**Preserved Components (Not Broken):** Original `data/raw/*.xlsx` untouched; alternating non-repeating Fake $\leftrightarrow$ Real sample loader (`/api/samples/*`, `Analyzer.jsx`), `/api/analyze`, `/api/history`, `/api/statistics`, SQLite local DB privacy, Bangla/English UI toggle, and `ml/annotation_workflow.py` (`data/annotations/`).
