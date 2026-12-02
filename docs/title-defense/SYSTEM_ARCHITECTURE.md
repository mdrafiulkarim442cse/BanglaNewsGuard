# System Architecture

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Date | December 2026 |

---

## 1. Architectural style

**Manageable monolith.** One repository, three layers, one deployment
unit. There is no separate model service, no message queue, no
microservices, no Docker/Kubernetes: for a single-user, local,
undergraduate system those would add failure modes without adding
value. The frontend talks to exactly one backend over HTTP; the backend
owns the models and the database; the ML code is a library the backend
imports, not a separate service.

## 2. High-level diagram

```mermaid
flowchart TB
    User([User — Bangla reader]) --> FE[React 19 + Vite + Tailwind v4\nfrontend :5173]
    FE -->|POST /api/analyze\nGET /api/health, /api/model/metrics\nGET /api/history, /api/statistics| API[FastAPI backend :8000\nPydantic validation\nCORS: configured origin only]
    API --> PRED[Predictor service\nloads pipelines once]
    PRED --> ML[ml/ library\npreprocess / predict\nTF-IDF + Logistic Regression]
    ML --> ART[(Model artifacts\nmodel.joblib + metadata)]
    API --> DB[(SQLite\nanalyses table)]
    API -->|OpenAPI /docs| User
```

**Plain-text description.** The user opens the React frontend in a
browser. The frontend sends the headline and article to the FastAPI
backend. The backend validates the request with Pydantic, then calls
the predictor service, which loads the trained scikit-learn pipelines
once at startup and reuses them for every request. The predictor uses
the shared `ml` library (the same preprocessing as training) and
returns both models' outputs plus explanations and uncertainty flags.
The backend stores the analysis in a local SQLite database and returns
the result. The frontend renders the two verdict cards, the
explanation, and any warning. API documentation is served by FastAPI
itself at `/docs`.

## 3. Layers and responsibilities

| Layer | Technology | Responsibility |
|---|---|---|
| Presentation | React 19, Vite 8, Tailwind CSS v4, React Router 7, Recharts 3 | Pages (Home/Dashboard, Analyzer, Result, History, About, Methodology), form validation, loading/error states, responsive layout, Bangla-first UI with English option |
| API | FastAPI 0.115.6, Pydantic, Uvicorn | HTTP endpoints, request validation (headline ≤ 500 chars, content ≤ 20,000 chars), error mapping (422 / 503 / 404), CORS, OpenAPI |
| Service | `backend/app/services/predictor.py`, `history.py` | Model loading (once), prediction orchestration, explanation assembly, history CRUD |
| ML | Python 3.12, scikit-learn 1.5.2, NumPy, joblib | `ml/preprocess.py` (cleaning), `ml/train.py` (training), `ml/predict.py` (inference), `ml/experiments.py`, `ml/audit_dataset.py` |
| Data | SQLite (SQLAlchemy 2.0) | `analyses` table; local only; user can delete records or clear all history; disabled with `BNG_HISTORY_ENABLED=0` |
| Config | Environment variables | `BNG_MODEL_PATH`, `BNG_DB_PATH`, `BNG_FRONTEND_ORIGIN`, `BNG_HISTORY_ENABLED`; SQLite defaults to `/tmp` on Vercel (`VERCEL=1`) |

## 4. Frontend structure (actual)

```
frontend/
  index.html                 # lang="bn", Inter + Noto Sans Bengali + Plus Jakarta Sans
  vite.config.js             # /api proxy -> 127.0.0.1:8000, host 127.0.0.1
  src/
    main.jsx  App.jsx
    api/client.js            # real API client, no mocks
    components/  Layout.jsx  ui.jsx  HistoryTable.jsx
    pages/  Home.jsx  Analyzer.jsx  Result.jsx  Dashboard.jsx
            History.jsx  About.jsx  NotFound.jsx
```

**Deliberate stack note.** The frontend is React + Vite, **not**
Next.js/TypeScript. The master brief suggested Next.js, but a working,
tested React frontend already exists in this repository; rebuilding it
in Next.js would discard verified code for no academic benefit. This
decision is recorded here and in the proposal; Next.js and TypeScript
are not claimed anywhere in this document set.

## 5. Backend structure (actual)

```
backend/app/
  main.py            # lifespan model load, CORS, root GET /
  config.py          # env-based settings
  db.py  models.py   # SQLAlchemy, analyses table
  schemas.py         # AnalyzeRequest / AnalyzeResponse / History / Statistics / Health
  services/
    predictor.py     # loads pipelines once, maps labels, disclaimer
    history.py       # SQLite history operations
  api/routes.py      # router: health, analyze, history, statistics
```

## 6. API endpoints

| Endpoint | Status | Purpose |
|---|---|---|
| `GET /` | Implemented | Service root |
| `GET /api/health` | Implemented | `ok` / `degraded`; `model_loaded` flag |
| `POST /api/analyze` | Implemented | 201; returns **both** models' outputs, explanations, uncertainty flags |
| `GET /api/history` | Implemented | Paginated past analyses |
| `GET /api/history/{id}` | Implemented | Single record (Result page reload) |
| `DELETE /api/history/{id}` | Implemented | 204 |
| `DELETE /api/history` | Implemented | Clear all history |
| `GET /api/statistics` | Implemented | Totals, fake/real counts, average score |
| `GET /api/model/metrics` | **Planned (Milestone 3)** | Serves the Milestone 2 evaluation metrics (accuracy, macro-F1, per-class F1, confusion-matrix summary) from the saved reports — not yet implemented |

**Error contract.** Empty/invalid input → 422. Missing model →
health `degraded` and analyze 503. Unknown history id → 404.
Unexpected exceptions → 500 with a generic message. No filesystem
paths and no tracebacks are ever returned to the client.

## 7. Data flow — one analysis

1. User submits headline + content in the Analyzer form (client-side
   validation: at least one non-empty, length limits shown).
2. `POST /api/analyze` validates with Pydantic (422 on failure).
3. Predictor cleans the text with the **same** `clean_bangla_text`
   used in training (NFC, URL/HTML removal, Bangla preserved).
4. Module A pipeline (headline + content) returns label, score,
   probabilities; Module B pipeline returns Related/Unrelated.
5. Explanation builder computes coefficient contributions for both
   models (top words each direction).
6. Uncertainty check: low top-probability and/or out-of-distribution
   input (very short, almost no Bangla characters) sets warning flags.
7. Record saved to SQLite (unless history disabled); response 201
   with both verdicts, explanations, warnings and the disclaimer.
8. Frontend renders the two verdict cards, the explanation section,
   the confidence display and any warning banner.

## 8. Model artifacts

| Artifact | Purpose |
|---|---|
| `ml/artifacts/model.joblib` | Fake/real pipeline (TF-IDF + Logistic Regression) |
| `ml/artifacts/model_metadata.json` | Version, features, training config |
| `ml/artifacts/relation_model.joblib` | Headline–content consistency pipeline (Milestone 2) |
| `ml/reports/evaluation_report.{json,txt}` | Milestone 2 metrics |
| `ml/reports/confusion_matrix.png` | Confusion-matrix figure |
| `backend/ml/reports/dataset_audit.json` | Dataset audit numbers |

*Note: `ml/artifacts/` is empty until Milestone 2 trains the models.
No baseline model is overwritten until its replacement candidate has
been trained and evaluated successfully.*

## 9. Cross-cutting concerns

- **Security:** Pydantic validation; request-size limits; rate
  limiting (basic, in Milestone 3); safe model loading (joblib load of
  local artifacts only, never of user-uploaded files); no secrets in
  code; no path/traceback leakage; logging without sensitive inputs.
- **Reliability:** model loaded once at startup; missing model fails
  closed (503, never a fabricated prediction); health endpoint reports
  model state honestly.
- **Performance:** TF-IDF + Logistic Regression inference is
  milliseconds on CPU; the 8 GB RAM laptop target is met with no GPU.
- **Deployment:** local-first. Optional Vercel free-tier hosting is
  prepared (`vercel.json`, `api/index.py`) with documented limits
  (ephemeral history; no model until trained and included). No
  deployment is claimed until it is actually deployed and verified.

## 10. Design decisions (with reasons)

| Decision | Reason |
|---|---|
| Monolith, not microservices | Single developer, single user, local deployment; fewer failure modes |
| React + Vite (not Next.js) | Working, tested frontend already exists; no benefit in rewriting |
| TF-IDF + Logistic Regression | CPU-friendly, deterministic, natively explainable via coefficients |
| Linear SVM as comparison | Standard strong linear baseline on the same features/splits |
| SQLite | Zero-config, local, deletable; matches the single-user design |
| No BanglaBERT in production | GPU/memory cost; optional experiment only |
| No user accounts | Unnecessary for a local screening tool |
