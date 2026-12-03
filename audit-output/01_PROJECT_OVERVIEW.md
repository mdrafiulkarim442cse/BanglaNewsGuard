# 01 — Project Overview, Architecture & Production Application Audit

**Project:** BanglaNewsGuard  
**Official Application Version:** `v1.0` (`1.0.0`)  
**Official Thesis Title:** *"Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection"*  
**Developer:** Md. Rafiul Karim (`Project Developer & Author`)  
**Audit Date:** 2026-12-03 (`upgrade/thesis-reliability` branch, commit `74ae5e0`)  
**Repository Root:** `C:\Users\RaFi\Downloads\banglanewsguard (1)`  
**Audit Scope:** Strictly read-only, evidence-based technical inspection (zero source, config, artifact, or dataset modifications).

---

## 1. Repository & System Architecture

BanglaNewsGuard is structured as a modular local-first full-stack web application with an offline scikit-learn ML workbench:

```text
BanglaNewsGuard (v1.0)
├── branding.json                  # Canonical identity, version (v1.0), dataset attribution & AI disclaimer
├── api/                           # Optional Vercel ASGI wrapper (api/index.py, api/requirements.txt)
├── backend/app/                   # FastAPI REST API, Pydantic schemas, SQLite ORM, Predictor & SampleLoader
├── data/
│   ├── raw/                       # Immutable BanglaFakeNews2025 v3 (.xlsx) + excluded English translations
│   └── annotations/               # Zero-record human annotation protocol & templates
├── ml/                            # Preprocessing, whole-word Bangla TF-IDF/features, explainability, experiments
│   ├── artifacts/                 # 8 trained .joblib files + 8 .metadata.json files (13.24 MB total)
│   └── reports/                   # 11 verified JSON/CSV/MD evaluation reports (mirrored to backend/ml/reports/)
├── frontend/src/                  # React 19 + Vite 8 + Tailwind CSS v4 SPA (9 routes + Error/Loading states)
├── docs/                          # Methodology, Evaluation, Limitations, Defense packages (DOCX/PDF/PPTX) & screenshots
├── scripts/                       # Cross-platform npm CLI (cli.mjs), Windows launch scripts, integration runner
└── tests/ & backend/tests/        # 48 automated pytest cases + 44 live integration cases
```

### Runtime Flow Verified Live (`127.0.0.1:5173` -> `127.0.0.1:8000`)
1. **Startup (`backend/app/main.py` lifespan):**
   - Calls `init_db(engine)` on local SQLite (`backend/data/app.db`, currently `49,152` bytes with `7` rows in table `analyses`).
   - Loads `DatasetSampleLoader` (`2,000` Fake + `2,000` Real rows from `data/raw/*.xlsx` via pure stdlib XML/ZIP parser in `842.58 ms`).
   - Loads `Predictor` (`fake_real_production.joblib` + `relation.joblib` in `428.25 ms`, fail-closed on missing Fake/Real model).
2. **Prediction (`POST /api/analyze`):** Validates `AnalyzeRequest` via Pydantic (`headline <= 500`, `content <= 20000`), invokes `predict_all()`, saves analysis record to SQLite (when `BNG_HISTORY_ENABLED=1`), and returns verdict, calibrated probabilities, 3-state relation triage, token-level linear explanations, bilingual plain-language summaries, and 4-factor uncertainty warnings.

---

## 2. Complete API & Application Route Inventory

### FastAPI Endpoints (`backend/app/api/routes.py` & `main.py`)
| Endpoint | Method | Verified Status | Purpose & Observed Live Output |
|---|---|---|---|
| `/` | `GET` | **Working** | Service banner (`service: "BanglaNewsGuard"`, `version: "v1.0"`, `developer: "Md. Rafiul Karim"`, `status: "ok"`, `model_loaded: true`) |
| `/api/health` | `GET` | **Working** | Health probe (`app_version: "v1.0"`, `model_loaded: true`, `model: "Logistic Regression"`, `model_version: "fake-real-v3-sigmoid"`, `database: "ok"`) |
| `/api/model/metrics` | `GET` | **Working** | Returns live loaded artifact metadata (`artifact_sha256_prefix`, `calibration_method`) and all `ml/reports/*.json` evaluations |
| `/api/analyze` | `POST` | **Working** | Dual-model analysis + XAI + uncertainty + relation triage; returns HTTP `201`, `422` on invalid input, `429` over rate limit, `503` if degraded |
| `/api/history` | `GET` | **Working** | Paginated SQLite history (`limit` 1..100, `offset >= 0`) returning excerpts (`<= 200` chars) |
| `/api/history/{record_id}` | `GET` | **Working** | Full saved record detail (`404` if absent); note: explanations/uncertainty are not persisted in SQLite |
| `/api/history/{record_id}` | `DELETE` | **Working** | Deletes one SQLite record (`204 No Content`) |
| `/api/history` | `DELETE` | **Working** | Clears all history (`{"deleted": N}`) — unauthenticated |
| `/api/statistics` | `GET` | **Working** | Aggregate SQLite counts (`total_analyses`, `fake_like`, `real_like`, `average_model_score`, `last_analyzed_at`) |
| `/api/samples/status` & `/info` | `GET` | **Working** | Returns `fake_count: 2000`, `real_count: 2000`, all `10` columns, `default_first_dataset: "fake"` |
| `/api/samples/random` | `GET` | **Working** | Server-tracked alternating non-repeating random dataset draw |
| `/api/samples/next` | `POST` | **Working** | Stateless client-tracked alternating random draw (`seen_fake_indices`, `seen_real_indices`) |

### React Frontend Routes (`frontend/src/App.jsx`)
`/` (`Home`), `/analyze` (`Analyzer`), `/result/:id` (`Result`), `/methodology` (`Methodology`), `/limitations` (`Limitations`), `/references` (`References`), `/dashboard` (`Dashboard`), `/history` (`History`), `/about` (`About`), `*` (`NotFound`).

---

## 3. Complete Feature Verification Inventory

| Feature | Purpose | Key Files | Implementation Status | Verified Working? | Verification Method |
|---|---|---|---|---|---|
| **Dual-Model Fake/Real Classification** | Calibrated `fake_like` / `real_like` screening using Bangla Word 1–2g TF-IDF + Platt LogReg | `ml/predict_v2.py`, `ml/experiments.py`, `ml/artifacts/fake_real_production.joblib` | Implemented & active | **Yes** (within distribution limits) | Live `/api/health`, `pytest` (`48/48`), runtime inference benchmark (`65.3 ms` mean) |
| **Paired Headline–Content Consistency & 3-Way Triage** | Paired TF-IDF + 6 pairwise similarity features + stem/digit overlap -> `Related` / `Possibly Unrelated` / `Insufficient Evidence` | `ml/features.py`, `ml/explain.py`, `ml/artifacts/relation.joblib` | Implemented & active | **Yes** (`96.5%` swapped-Real caught by overlap guard; paired ML alone catches `1.5%`) | `test_relation_stress.py`, `test_calibration_and_leakage.py` |
| **Linear XAI & Bilingual Summary** | Extracts token `tfidf * coef` weights (including averaged fold weights from `CalibratedClassifierCV`) + EN/BN summaries | `ml/explain.py`, `frontend/src/components/ui.jsx`, `Result.jsx` | Implemented & active | **Yes** | `test_explainability.py`, `test_ultimate_verification.py` |
| **4-Factor Uncertainty Gating** | Flags `Low confidence` (`<0.55`), `High unseen vocabulary` (`OOV>0.50`), `Short input` (`<25w`), `Unusual input` | `ml/explain.py`, `ml/reports/calibration_thresholds.json` | Implemented & active | **Yes** | `test_explainability.py`, `test_ultimate_verification.py` |
| **Automatic Alternating Sample Loader** | Non-repeating alternating `Fake -> Real` random sampling from untouched `.xlsx` files without metadata leakage | `backend/app/services/sample_loader.py`, `frontend/src/pages/Analyzer.jsx` | Implemented (local-only; broken if `data/` excluded) | **Yes locally** (`2000/2000`) | Live `GET /api/samples/status`, `test_sample_loader.py` |
| **SQLite Local History & Dashboard** | Saves analyses locally (`backend/data/app.db`), lists, views, deletes, computes summary pie chart | `backend/app/services/history.py`, `models.py`, `db.py`, `Dashboard.jsx`, `History.jsx` | Implemented | **Partially** (see headline-concatenation & 100%-rounding UX findings in `05_UI_UX_AUDIT.md`) | `test_api.py`, read-only SQLite inspect (`7` rows) |
| **Bilingual EN/BN Toggle & Footer/About Branding** | `BanglaNewsGuard v1.0` identity (`Md. Rafiul Karim`), global `Footer`, `About` page, persisted `bng-lang` | `branding.json`, `Footer.jsx`, `About.jsx`, `i18n.jsx` | Implemented | **Partially** (EN/BN covers primary flows; secondary pages/cards stay English) | `test_v1_branding_and_version_consistency`, `oxlint` (`0w/0e`), `about-v1.png` |
| **Vercel Serverless Deployment** | Prepared ASGI entrypoint + slim requirements | `vercel.json`, `api/index.py`, `.vercelignore` | Configured only (**Not deployed**) | **Incomplete** (missing SPA rewrites, `data/` excluded, ephemeral `/tmp` DB) | Direct config & `.vercelignore` inspection |
| **Colab Transformer Benchmark (`BanglaBERT`)** | Optional GPU fine-tuning protocol | `ml/colab_banglabert_experiment.py` | Scripted external protocol | **Unavailable locally** (`torch`/`transformers` not installed on 7.68 GB CPU host) | Code inspection |
| **Human Annotation Workflow** | Schema & CSV templates for balanced multi-publisher data | `ml/annotation_workflow.py`, `data/annotations/*` | Template/tooling ready (`0` new rows) | **Workflow ready / unpopulated** | `test_annotation_workflow_cohens_kappa_and_disagreement_check` |

---

## 4. Production Configuration & Cross-Document Consistency Audit

### Verified Matches
- **`branding.json` (`1.0.0` / `v1.0`), `package.json` (`1.0.0`), `frontend/package.json` (`1.0.0`), `frontend/index.html` (`v1.0`), FastAPI `/` & `/api/health` (`v1.0`), `README.md` (`v1.0`)**: All aligned on `BanglaNewsGuard`, `v1.0`, and `Md. Rafiul Karim`.
- **Live Predictor vs. `ml/artifacts/`:** Live server loads `fake_real_production.joblib` (`fake-real-v3-sigmoid`, SHA-256 `93f254719cd8a32c`) and `relation.joblib` (`relation-paired-v2`, SHA-256 `b8859c4f25e5d661`) with zero `$env:BNG_PRODUCTION_MODEL_PATH` override.
- **Report Mirroring (`ml/reports/` vs. `backend/ml/reports/`):** All 10 JSON/CSV files match byte-for-byte (`EXPERIMENTS.md` exists in `ml/reports/` and `docs/results/` only; `/api/model/metrics` only reads JSONs).

### Inconsistencies & Stale References Discovered
1. **Stale model version (`fake-real-v2`) & old metrics across secondary/defense docs:**  
   - [docs/API_DOCUMENTATION.md](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/docs/API_DOCUMENTATION.md) (L67, L93, L122, L195) still displays example payload `"model_version": "fake-real-v2"` instead of `"fake-real-v3-sigmoid"`.
   - [docs/FINAL_PROJECT_COMPLETION_REPORT.md](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/docs/FINAL_PROJECT_COMPLETION_REPORT.md) (L27, L132, L145), [docs/final-defense/FINAL_PROJECT_REPORT.md](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/docs/final-defense/FINAL_PROJECT_REPORT.md) (L369, L436, L535), [docs/USER_MANUAL.md](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/docs/USER_MANUAL.md) (L92), [docs/results/MODEL_COMPARISON.md](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/docs/results/MODEL_COMPARISON.md) (L11), [docs/ULTIMATE_PROJECT_AUDIT.md](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/docs/ULTIMATE_PROJECT_AUDIT.md) (L19, L61), and [docs/final-defense/presentation/](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/docs/final-defense/presentation/FINAL_DEFENSE_SPEAKER_NOTES.md) still reference `fake-real-v2` (`1,173,569` B, SHA `363e56cd...`) and pre-fix Isotonic `0.0000` / Platt `0.0104` calibration numbers in internal body sections despite `v1.0` headers.
2. **Stale test count & bundle size in Deployment Guide:**  
   - [docs/DEPLOYMENT_GUIDE.md](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/docs/DEPLOYMENT_GUIDE.md) cites `31 unit tests, 41 live integration tests, 15 browser checks` (L10) and `The model artifacts (~4 MB)` (L110), whereas actual `ml/artifacts/` is **`13.24 MB`** (`8` `.joblib` files) and current pytest count is **`48`**.
3. **Exported DOCX/PDF/PPTX defense packages:** Generated from pre-v1.0 text snapshots (not automatically regenerated on `74ae5e0`).
