# BanglaNewsGuard — Ultimate Project & Model Audit

> **Historical Optimization Snapshot Notice:** Sections 1–4 below record the **2026-12-02 pre-3-way-calibration (`fake-real-v2`) optimization pass** before the zero-leakage calibration upgrade (`fake-real-v3-sigmoid`) and `v1.0` FYDP finalization. For the current active `v1.0` production artifacts, SHA-256 digests, and test metrics, see [`docs/MODEL_EVALUATION.md`](MODEL_EVALUATION.md), [`docs/results/MODEL_COMPARISON.md`](results/MODEL_COMPARISON.md), and [`docs/FYDP_FINALIZATION_CHANGELOG.md`](FYDP_FINALIZATION_CHANGELOG.md).

**Audit Date:** 2026-12-02 *(Historical snapshot annotated 2026-12-03 for v1.0 traceability)*  
**Project Title:** *Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection*  
**Primary Dataset:** `BanglaFakeNews2025` Version 3 (`data/raw/`, DOI: `10.17632/c6hf7g5f3t.3`, CC BY 4.0)  
**Environment:** Windows 11, Python `3.12.10`, scikit-learn `1.5.2`, CPU-only

---

## 1. Resolution of Historical Contradictions

Earlier project files (`DOCUMENTATION.md`, dated `2026-11-30`) stated that no dataset was present and no models had been trained. Direct inspection of the active repository resolves this contradiction conclusively:

1. **Primary Dataset Is Present & Unmodified:** Both original Excel files live in `data/raw/`:
   - `Bangla_Real_News_Dataset.xlsx`: `2,000` rows, `3,506,810` bytes, `Label = 1` in every row, SHA-256 `e0cc6d5a9522ab738c0ea8f7ebb95e1a54fa2c7ef5e84b81344442dbdf5dac4e`.
   - `Bangla_Fake_News_Dataset.xlsx`: `2,000` rows, `1,297,305` bytes, `Label = 0` in every row, SHA-256 `95d6cf3782cb4884df1cfb4665b56b4c5fafe4a4ff2e50d5e0e0c645800a7009`.
   - English translation workbooks in `data/raw/english/` remain cleanly separated and are never imported into Bangla models.
2. **Real Trained Models Exist (`scikit-learn 1.5.2`):** Inspected all `.joblib` artifacts in `ml/artifacts/` (`2026-12-02 23:23` local / `17:23:26Z`):
   - `fake_real_production.joblib` (`1,173,569` B, SHA-256 prefix `408c86dba438550c`): fitted `Pipeline(['tfidf', 'clf'])`, `fake-real-v2`, Word `1–2g` TF-IDF + `LogisticRegression(C=3.0)`, classes `[0, 1]`.
   - `fake_real_content_only.joblib` (`1,173,025` B, SHA-256 prefix `65e40843cdd9fa27`): fitted `Pipeline(['tfidf', 'clf'])`, `fake-real-content-only-v1`.
   - `fake_real_svc.joblib` (`1,173,485` B, SHA-256 prefix `a6ca8829dcd98f45`): fitted `Pipeline(['tfidf', 'clf'])`, `fake-real-svc-v1`.
   - `relation.joblib` (`2,747,085` B, SHA-256 prefix `967ff14a87df2bed`): fitted `Pipeline(['features', 'clf'])`, `relation-paired-v2`, `FeatureUnion` (`headline_tfidf`, `content_tfidf`, `pairwise_similarity`) + balanced `LogisticRegression(C=2.0)`.
   - Verification check confirmed all four artifacts load via `joblib.load()` cleanly and execute `.predict()` without error.

---

## 2. Architecture & Component Verification Summary

| Component | Files Inspected | Verified State | Gaps Found for Ultimate Optimization |
|---|---|---|---|
| **Dataset & Audit** | `data/raw/*.xlsx`, `ml/audit_dataset.py`, `dataset_audit.json`, `docs/DATASET_AUDIT.md` | SHA-256 verified, `22` canonical domains (`Cramér's V = 0.9862`), `43` canonical sources (`V = 0.7553`), `Relation` `V = 0.3934`. | Anomalous date row (`Article ID 1417`, Real file, `2026-12-18`) lacked full row logging & exclusion impact comparison; lacked headline length stats, date-wise length stats, `Publisher × Relation`, `Relation × Length Bins`, and near-duplicate cluster audit. |
| **ML Pipeline & Artifacts** | `ml/preprocess.py`, `ml/features.py`, `ml/experiments.py`, `ml/predict_v2.py`, `ml/explain.py`, `ml/train.py`, `ml/predict.py` | Whole-word Bangla regex, dedup prior to split, inner-validation tuning, GroupKFold/LOGO, Paired Module B, non-overwriting §4D outputs, isolated stress test. | Missing `StratifiedGroupKFold`, separate Headline+Content Module A candidate, within-Fake Module B independent eval, length error analysis (short Real vs long Fake), validation-calibrated headline overlap threshold (replacing fixed `0.25`/`0.45`), Probability Calibration (`Platt`/`Isotonic` -> `fake_real_calibrated.joblib`), validation-derived uncertainty thresholds, `fake_real_svm.joblib` & `headline_consistency.joblib` artifact naming + full metadata (`artifact_sha256`, `scikit_learn_version`, val/test counts), and SVM + calibrated XAI unwrapping. |
| **Human Annotation** | *(none existed)* | Synthetic stress suite cleanly isolated. | Missing supplementary publisher & paired Relation (`Related`/`Unrelated`/`Uncertain`) human annotation workflow, templates, guidelines, adjudication flow, and **Cohen's Kappa** tool. |
| **Backend API** | `backend/app/config.py`, `main.py`, `api/routes.py`, `services/predictor.py`, `services/history.py`, `schemas.py`, `db.py`, `models.py` | Fail-closed `503`, Pydantic `422`, rate limit `429`, zero leaked paths, SQLite auto-migration, `/api/model/metrics` live JSON serving. | Needs `prediction_status` enum (`Normal prediction`, `Low confidence`, `Unusual input`, `Short input`, `High unseen vocabulary`, `Model unavailable`), artifact SHA-256/config metadata loading, and exposure of calibration, matching, length, and model selection reports via `/api/model/metrics`. |
| **Frontend UI** | `frontend/src/pages/*`, `frontend/src/components/ui.jsx`, `api/client.js`, `i18n*.js*` | `9` routes, bilingual Bangla/English, non-overwriting `RelationCard`, code-split `React.lazy`, `0` oxlint warnings. | Update `Result.jsx` / `Methodology.jsx` / `Limitations.jsx` to display explicit `prediction_status` badges, calibration results, validation-selected thresholds, and §15 Strict Limitation Classifications (`FIXED`, `MITIGATED`, `DATASET-INTRINSIC`, `NEEDS NEW HUMAN-LABELLED DATA`, `OUTSIDE SCOPE`). |
| **Reports & Charts** | `docs/figures/*`, `docs/results/*`, `README.md`, `TEST-REPORT.md` | `7` PNGs, `experiment_summary.csv`, `reliability_comparison.csv`, `EXPERIMENTS.md`, `DATASET_AUDIT.md`. | Missing `docs/ULTIMATE_PROJECT_AUDIT.md`, `docs/PROJECT_LIMITATIONS.md`, 7 dedicated analysis reports in `docs/results/*.md`, `docs/results/TEST-REPORT.md`, `docs/ANNOTATION_WORKFLOW.md`, and `relation_distribution.png` chart. |

---

## 3. Exact Investigation of the `2026-12-18` Date Anomaly (§8)

Direct workbook inspection against `data/raw/` identified the single out-of-range record:
- **Source File:** `data/raw/Bangla_Real_News_Dataset.xlsx` (`Label = 1`)
- **Article ID:** `1417`
- **Raw Excel `Date` Value:** `Timestamp('2026-12-18 01:00:00')` (pandas dtype: `datetime64[ns]`)
- **Domain / Category / Relation:** `Samakal News` / `Miscellaneous` / `Related` (`F-Type = Not Applicable`)
- **Headline:** `বিজয় দিবসে জাতীয় স্মৃতিসৌধে কর্মসংস্থান ব্যাংকের শ্রদ্ধা`
- **Valid Range Excluding Anomaly:** `2021-01-01 05:58:00` through `2025-12-31 23:45:00`
- **Governance Decision:** Preserved intact inside `data/raw/` (never deleted or altered in raw storage), flagged explicitly in `dataset_audit.json` & `DATASET_AUDIT.md`, and explicitly excluded from `time_based` ML split with side-by-side before/after reporting.

---

## 4. Post-Optimization Verified Artifact & Engineering Resolution State

Following execution of the Ultimate Limitation Removal & ML Optimization pipeline (`ml.audit_dataset`, `ml.annotation_workflow`, `ml.experiments`, `ml.generate_charts`):

### 4.1 Regenerated Joblib Artifact Inventory (`ml/artifacts/`, `scikit-learn 1.5.2`)

| Artifact | Alias(es) | Pipeline Role | Bytes | Exact SHA-256 Digest | Round-Trip Verified |
|---|---|---|---:|---|:---:|
| `fake_real_production.joblib` | — | Word `1–2g` TF-IDF + `LogReg(C=3.0)` (`fake-real-v2`) | `1,173,569` | `363e56cd0e2b14110274b90d4fdef524ca8778a02e81d585aaea01e7803ff6b2` | Yes |
| `fake_real_calibrated.joblib` | — | `CalibratedClassifierCV(isotonic, cv=5)` (`fake-real-calibrated-v1`) | `1,818,886` | `133159159e27fadd4867a3e7c02763e1ff5f2c19fcbe483a1dd02b4c356ddd2d` | Yes |
| `fake_real_content_only.joblib` | — | Body-Only Word `1–2g` + `LogReg(C=1.0)` (`fake-real-content-only-v1`) | `1,173,025` | `30f50b37e75a6b57f799d1c85ca3361ecc70f0585c31974e88edc14ff76ae654` | Yes |
| `fake_real_svm.joblib` | `fake_real_svc.joblib` | Word `1–2g` TF-IDF + `LinearSVC(C=2.0)` (`fake-real-svm-v2`) | `1,173,485` | `73971ec526b127eb4b529aa38172207266aaca07b4154d4f83047cff66030f1b` | Yes |
| `headline_consistency.joblib` | `relation.joblib` | Paired H-TFIDF + C-TFIDF + 6 Pairwise Sim + Balanced `LogReg(C=2.0)` (`relation-paired-v2`) | `2,747,117` | `158dec4b097df5bd99c9d59aa90cbc7671c4f12de702d34500065f13c0151673` | Yes |

### 4.2 Closed Engineering Gaps vs Dataset-Intrinsic Boundaries

- **Completed in Code, Models & Evaluations:** Full anomaly logging & time-split exclusion (`Article ID 1417`), `StratifiedGroupKFold(5)` + `GroupKFold(5)` + `LOGO`, separate H+C candidate, within-Fake Module B independent eval, length error analysis (`Short Real` vs `Long Fake`) + publisher-stratified length analysis, Bangla suffix stemming + validation-selected overlap cutoff (`0.42`), Isotonic/Platt probability calibration + validation-selected uncertainty thresholds (`confidence_threshold = 0.55`, `oov_threshold = 0.50`, `short_input_words = 25`), explicit `prediction_status` enums (`Normal prediction`, `Low confidence`, `Unusual input`, `Short input`, `High unseen vocabulary`, `Model unavailable` via `503`), SVM + calibrated XAI explanations, `8` publication-grade PNG figures (`docs/figures/`), human annotation + Cohen's Kappa workflow (`ml/annotation_workflow.py`, `data/annotations/`), and full §14–§15 documentation suite (`docs/PROJECT_LIMITATIONS.md`, `docs/ANNOTATION_WORKFLOW.md`, `docs/results/*.md`).
- **Strictly Preserved Boundaries:** Unseen-publisher domain confounding (`Cramér's V = 0.9862`) and dataset-internal satire skew (`Earki.com = 98.3%` of `Unrelated`) remain **DATASET-INTRINSIC / NEEDS NEW HUMAN-LABELLED DATA** and are never hidden or masked with synthetic training data.
