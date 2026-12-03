# BanglaNewsGuard — System Architecture (`docs/SYSTEM_ARCHITECTURE.md`)

**Baseline:** v0.2.0-upgrade (commit `2d28c2c`, tag `v0.2.0-upgrade`), 2026-12-03.
**Scope of this document:** the **shipped implementation** as it is in the
tree. It deliberately does **not** describe the title-phase design in
`docs/title-defense/SYSTEM_ARCHITECTURE.md` (a proposed architecture from
before the build); where the two differ, this document wins. The
title-phase doc's `core/` and `database/` subfolders, `data/processed/`,
`ml/data|experiments|evaluation|scripts/` subfolders, and
`docs/architecture|research|…/` folders do **not** exist in the shipped
tree.

**Sources:** `backend/app/` (`main.py`, `config.py`, `db.py`, `models.py`,
`schemas.py`, `api/routes.py`, `services/predictor.py`,
`services/history.py`, `services/sample_loader.py`), `ml/` (`preprocess.py`,
`features.py`, `experiments.py`, `explain.py`, `predict_v2.py`, `train.py`),
`frontend/src/` (`App.jsx`, `main.jsx`, `api/client.js`, `i18n.jsx`,
`components/`, `pages/`), `mcp_server.py`, `api/index.py`, `vercel.json`,
`start.bat`, `scripts/`, `ml/artifacts/*.metadata.json`,
`docs/API_DOCUMENTATION.md`, `docs/DEPLOYMENT_GUIDE.md`.

---

## 1. System at a glance

BanglaNewsGuard is a **monolithic, local-first, full-stack web app** with
three layers and no external services at runtime:

| Layer | Technology | Location |
|---|---|---|
| Frontend | React 19 + Vite 8 + Tailwind CSS 4 + React Router 7 | `frontend/src/` (dev port 5173) |
| Backend | FastAPI 0.115.6 + SQLAlchemy 2.0.36 + SQLite | `backend/app/` (port 8000) |
| ML | scikit-learn 1.5.2 joblib pipelines, loaded once at startup | `ml/artifacts/`, `ml/predict_v2.py`, `ml/explain.py` |
| Data | BanglaFakeNews2025 v3 `.xlsx` files (read-only at runtime, samples only) | `data/raw/` |
| History store | SQLite file, one table (`analyses`) | `backend/data/app.db` (default) |
| Optional extras | FastMCP server (`mcp_server.py`); Vercel serverless entrypoint (`api/index.py`, prepared, not deployed) | repo root / `mcp/` |

Design invariants (verified in code):

1. **CPU-only, offline after install.** No torch/CUDA, no paid APIs, no
   network calls in the app path. All inference is local.
2. **Fail-closed, never fabricate.** If no model loads, the app starts
   degraded, `/api/health` reports `"degraded"` / `model_loaded: false`,
   and `/api/analyze` returns **503**. No placeholder prediction is ever
   returned.
3. **Metadata never a feature.** Only cleaned headline + content text
   reaches the models. Domain, Source, Relation, F-Type, Label, Date,
   Category, Article ID are excluded from features (asserted by
   `tests/test_calibration_and_leakage.py`).
4. **Warnings never overwrite verdicts.** The mismatch guard and the
   3-way triage are merged alongside the Module B model prediction;
   `relation_model_prediction` is preserved separately.
5. **History is local-only.** Nothing leaves the machine; there is no
   cloud sync, no analytics, no auth.

### 1.1 Overall system architecture

```mermaid
flowchart TB
    User([User — browser]) --> FE["Frontend\nReact 19 + Vite 8 + Tailwind 4\nfrontend/src/ — port 5173"]
    FE -->|REST JSON /api| BE["Backend\nFastAPI + SQLAlchemy\nbackend/app/ — port 8000"]
    BE --> PRED["Predictor service\nbackend/app/services/predictor.py\nloads joblib once at startup"]
    PRED --> P2["ml/predict_v2.py predict_all()"]
    P2 --> M1["Module A artifact\nml/artifacts/fake_real_production.joblib\nfake-real-v3-sigmoid"]
    P2 --> M2["Module B artifact\nml/artifacts/relation.joblib\nrelation-paired-v2"]
    P2 --> EX["ml/explain.py\ncoefficient explanations\nuncertainty + triage"]
    BE --> HIST["History service\nbackend/app/services/history.py"]
    HIST --> DB[("SQLite\nbackend/data/app.db\ntable: analyses")]
    BE --> SAMP["Sample loader\nbackend/app/services/sample_loader.py"]
    SAMP --> XLSX[("Dataset files (read-only)\ndata/raw/*.xlsx")]
    BE --> MET["GET /api/model/metrics\nreads ml/reports/*.json"]
    MCP["MCP server — mcp_server.py\nFastMCP: analyze_news, get_model_metrics,\nget_health, get_history, get_statistics"] --> PRED
    MCP --> HIST
    BE -.->|prepared, not deployed| VERCEL["Vercel\nvercel.json + api/index.py\nsame FastAPI app; SQLite in /tmp"]
```

### 1.2 Frontend–backend architecture

```mermaid
flowchart LR
    subgraph FE["Frontend — frontend/src/"]
        APP["App.jsx\nBrowserRouter, 9 routes + *"]
        LAY["components/Layout.jsx\nheader, nav, language toggle"]
        PAGES["pages/\nHome, Analyzer, Result, Methodology,\nLimitations, References, Dashboard,\nHistory, About, NotFound"]
        CLIENT["api/client.js\nfetch wrapper for /api"]
        I18N["i18n.jsx\nSTRINGS bn/en, localStorage bng-lang"]
        UI["components/ui.jsx\ncards, buttons, confidence display"]
    end
    subgraph BE["Backend — backend/app/"]
        MAIN["main.py\ncreate_app(), lifespan, CORS,\nrate limit, 500 handler"]
        ROUTES["api/routes.py\n/health, /model/metrics, /analyze,\n/history, /statistics, /samples/*"]
        SCH["schemas.py\nPydantic request/response models"]
        PRED2["services/predictor.py\nPredictor.load() / .predict()"]
        HIST2["services/history.py\nsave/list/get/delete/statistics"]
        DB2["db.py + models.py\nengine, init_db, AnalysisRecord"]
    end
    APP --> LAY
    APP --> PAGES
    PAGES --> CLIENT
    PAGES --> I18N
    PAGES --> UI
    CLIENT -->|HTTP JSON| MAIN
    MAIN --> ROUTES
    ROUTES --> SCH
    ROUTES --> PRED2
    ROUTES --> HIST2
    HIST2 --> DB2
```

**Routing note:** `frontend/src/App.jsx` defines exactly these routes —
`/` Home, `/analyze` Analyzer, `/result/:id` Result, `/methodology`,
`/limitations`, `/references`, `/dashboard`, `/history`, `/about`, `*`
NotFound. There is **no** `/settings` route and **no** separate
headline–content analysis page; `/analyze` is the combined flow.
`Analyzer` and `Result` are lazy-loaded (`React.lazy`); Home is eager.

---

## 2. Module map (what lives where)

### 2.1 Backend (`backend/app/`)

| File | Responsibility |
|---|---|
| `main.py` | `create_app()`: FastAPI app (`title="BanglaNewsGuard"`, `version="0.2.0"`), lifespan (init DB, load sample loader, load models), CORS middleware, `AnalyzeRateLimitMiddleware`, generic `Exception` handler → 500 `{"detail": "Internal server error."}`, root `GET /` (`service`, `status`, `model_loaded`). Module-level `app = create_app()`; `__main__` runs uvicorn with `settings.host`/`port`. |
| `config.py` | `Settings` dataclass. All settings from the environment with safe local defaults; no secret is read; no setting value is ever returned in an API response. See §5 for the variable table. |
| `db.py` | `make_engine(db_path)` (SQLite, `check_same_thread: False`, creates parent dirs), `init_db(engine)` (`Base.metadata.create_all` + non-destructive ALTER TABLE migration for the three relation columns), `make_session_factory(engine)` (SQLAlchemy sessionmaker, `autoflush=False, autocommit=False`). |
| `models.py` | SQLAlchemy `Base` + `AnalysisRecord` (`analyses` table). See `docs/DATABASE_DESIGN.md`. |
| `schemas.py` | Pydantic models: `AnalyzeRequest` (headline ≤ 500, content ≤ 20,000, at least one non-empty), `RelationResult`, `MismatchWarning`, `Explanation`, `Uncertainty`, `AnalyzeResponse`, `ModelMetricsResponse`, `HistoryItem`, `HistoryResponse`, `StatisticsResponse`, `HealthResponse`, `SampleStatusResponse`, `NextSampleRequest`, `DatasetSampleResponse`. See `docs/DATA_DICTIONARY.md` §5. |
| `api/routes.py` | All `/api` endpoints (see §3). Owns the `_excerpt` (200-char) helper and `_load_evaluation_json` (reads `ml/reports/*.json` from disk per request). |
| `services/predictor.py` | `Predictor`: loads `fake_real_production.joblib` (fallback: legacy `model.joblib`, which does not exist in the tree) then `relation.joblib` (fallback: `headline_consistency.joblib`); reads each artifact's `.metadata.json`; exposes `loaded`, `relation_loaded`, `model_version`, `relation_model_version`; `predict()` delegates to `ml.predict_v2.predict_all` and stamps `model`, `model_version`, `model_calibration_method`, `relation_model(_version)`. Raises `ModelNotLoadedError` when unloaded. |
| `services/history.py` | Pure SQLite CRUD: `save_analysis`, `list_history` (newest first, `created_at DESC, id DESC`), `get_history_item`, `delete_history_item`, `delete_all_history`, `get_statistics`. No prediction logic. |
| `services/sample_loader.py` | `DatasetSampleLoader`: loads the two original `.xlsx` files at startup, preserves all 10 columns, returns ground-truth labels, alternating non-repeating Fake ↔ Real sampling (server-side cycle + client-tracked `seen_*_indices`). |

**Layout difference from the brief:** the brief's suggested layout
`backend/app/{api,core,services,database,schemas,models}` is only partly
realised — `api/` and `services/` exist; there is **no `core/` or
`database/`** subfolder (DB code lives in `db.py` + `models.py` at app
level) and `schemas/` is a single `schemas.py` file.

### 2.2 ML (`ml/`)

Flat `.py` files (there are **no** `ml/data|experiments|evaluation|scripts/`
subfolders — the brief's suggested layout is not the shipped layout):

| File | Responsibility |
|---|---|
| `preprocess.py` | `clean_bangla_text`, `combine_text` — Bangla Unicode-preserving cleaning shared identically by training and inference. |
| `features.py` | TF-IDF pipelines: `make_logreg` / `make_svc`, `make_word_char_pipeline` (word 20,000 + char_wb 3–5g 15,000), `make_separate_hc_pipeline` (headline 8,000 / content 16,000), `make_paired_relation_features` (paired TF-IDF + **6 pairwise similarity features**), `compute_lexical_overlap_metrics` (word/stem/char3/bigram overlap), `strip_bangla_inflections`. Token pattern `(?u)[\w\u0980-\u09FF]+` keeps Bangla words whole (vowel signs, hasanta). |
| `experiments.py` | Training + evaluation harness: `dedup`, `load_dataset`, `splits` (random / near-dup grouped / source-grouped / time-based), model comparison, grouped CV (GroupKFold / StratifiedGroupKFold / LOGO), length diagnostics. |
| `train.py` | Training entrypoint (per `main.py` log message: `python -m ml.train`). |
| `explain.py` | `explain_prediction` (coefficient attribution), `assess_uncertainty`, `assess_relation_triage`, `compute_headline_content_overlap`, `build_bilingual_explanation_summary`. |
| `predict_v2.py` | `predict_all(headline, content, fake_real_model, relation_model)` — the single inference entrypoint used by the backend. |
| `predict.py` | Legacy single-model prediction script (superseded by `predict_v2.py` for the app path). |
| `audit_dataset.py` | Produces `ml/reports/dataset_audit.json` from the raw files. |
| `generate_charts.py` | Regenerates `docs/figures/` from the reports. |
| `annotation_workflow.py` | Human-annotation schemas/templates + Cohen's Kappa (κ ≥ 0.75) validators; **0 external human-labelled records collected yet**. |
| `colab_banglabert_experiment.py` | BanglaBERT / xlm-roberta-base experiment for Colab (T4). **No results file exists**; not run locally. |
| `artifacts/` | 8 `.joblib` files + `.metadata.json` each (SHA-256, hyperparameters, metrics, seed 42). Production: `fake_real_production.joblib` (`fake-real-v3-sigmoid`, 1,816,390 B) and `relation.joblib` (`relation-paired-v2`, 2,747,117 B; `headline_consistency.joblib` is the same model under an alternate filename). |
| `reports/` | 9 JSON reports + `EXPERIMENTS.md` + `dataset_statistics.csv`. The API serves these verbatim via `GET /api/model/metrics`. |

### 2.3 Frontend (`frontend/src/`)

| File / folder | Responsibility |
|---|---|
| `main.jsx` | Entry; mounts `App`. |
| `App.jsx` | `LanguageProvider` + `BrowserRouter` + `Suspense` + route table (see §1.2). |
| `api/client.js` | Fetch wrapper for the backend (`/api/health`, `/analyze`, `/history`, `/statistics`, `/model/metrics`, `/samples/*`). Every page reads live API data; no fake statistics in the client. |
| `i18n.jsx` + `i18nContext.js` | `STRINGS` dictionaries (bn/en), `LanguageProvider`, `localStorage` key `bng-lang`, default `bn`. Dictionary covers nav, Home, Analyzer, Result, footer (~60 keys); other pages are mostly hardcoded English (see `docs/V1_GAP_ANALYSIS.md` §15). |
| `components/Layout.jsx` | Sticky header, nav, language toggle. No theme toggle (no dark mode). |
| `components/ui.jsx` | Shared UI: `.card`, `.btn-primary`, `.input-field`, confidence display (caps display at 99.9%, labelled), loading/empty/error states. |
| `pages/` | Home, Analyzer, Result, Methodology, Limitations, References, Dashboard, History, About, NotFound. |
| `index.css` | Tailwind v4 design system. **Light-only** (`bg-slate-50`, white surfaces); `prefers-reduced-motion` respected; no `dark:` variants. |

**Layout difference from the brief:** `components/`, `pages/`, `api/`
exist; there are **no `hooks/` or `styles/` folders** (styles live in
`index.css`).

### 2.4 Other top-level pieces

| Path | Responsibility |
|---|---|
| `mcp_server.py` + `mcp/` | FastMCP server (FastMCP v1 API; `mcp` pinned < 2). Reuses backend `Predictor` + SQLite history, no retraining. Tools: `analyze_news`, `get_model_metrics`, `get_health`, `get_history`, `get_statistics`. `mcp/README.md`, `mcp/requirements.txt`, `setup_mcp.bat`, `mcp/setup_mcp.py`. |
| `api/index.py` + `vercel.json` | Vercel serverless entrypoint: imports the same FastAPI `app`; `vercel.json` builds the frontend (`cd frontend && npm install && npm run build`, output `frontend/dist`). **Prepared, not deployed; no live URL.** |
| `start.bat`, `scripts/run-backend.bat/.ps1`, `scripts/run-frontend.bat/.ps1`, `scripts/cli.mjs` | Windows double-click startup and `setup`/`dev`/`test`/`integration` helpers. |
| `data/raw/` | Original dataset files (read-only at runtime except the sample loader's read). |
| `data/annotations/` | Annotation templates (`relation_annotation_template.csv`, `supplementary_publisher_template.csv`) + workflow spec; 0 records collected. |

---

## 3. API surface (as implemented)

All endpoints under `/api` (`backend/app/api/routes.py`). Full schemas in
`docs/DATA_DICTIONARY.md` §5 and `docs/API_DOCUMENTATION.md`.

| Endpoint | Method | Behaviour |
|---|---|---|
| `/health` | GET | `ok`/`degraded`, `model_loaded`, model name/version, `database: ok`. Never 500s on missing model. |
| `/model/metrics` | GET | Full evaluation JSONs (fake_real, relation, length_bias, synthetic_stress, calibration, headline_matching, thresholds, model_selection) + model/artifact metadata. `status: no_model` when unloaded. |
| `/analyze` | POST → 201 | Combined Module A + B + explanations + uncertainty; saves to history when `BNG_HISTORY_ENABLED=1`. 503 when no model; 422 on empty/invalid input; 429 when rate-limited. |
| `/history` | GET | Paginated list (`limit` 1–100, default 20; `offset` ≥ 0), excerpt only (200 chars). |
| `/history/{id}` | GET | Full stored record; 404 when absent. |
| `/history/{id}` | DELETE → 204 | Delete one; 404 when absent. |
| `/history` | DELETE → 200 | Clear all; returns `{"deleted": n}`. |
| `/statistics` | GET | Totals, fake/real counts, average score, last analysis time. |
| `/samples/status`, `/samples/info` | GET | Dataset pool status (same handler, two routes). |
| `/samples/random` | GET | Random non-repeating sample, alternating Fake → Real by default. |
| `/samples/next` | POST | Next alternating sample using the caller's `seen_*_indices`. |

**Absent (brief asked for them):** no standalone relation-only endpoint,
no standalone Fake/Real-only endpoint, no `/settings` or admin endpoint.

---

## 4. Request flow — prediction workflow

```mermaid
sequenceDiagram
    actor U as User (browser)
    participant FE as Frontend<br/>Analyzer.jsx
    participant API as FastAPI<br/>routes.py
    participant VAL as Pydantic<br/>AnalyzeRequest
    participant PR as Predictor<br/>predictor.py
    participant P2 as ml/predict_v2.py<br/>predict_all()
    participant DB as SQLite<br/>history.py
    U->>FE: Submit headline + content
    FE->>API: POST /api/analyze {headline, content}
    API->>API: Rate limit: 30/min per IP<br/>(POST /api/analyze only)
    API->>VAL: Validate: strip, ≤500 / ≤20,000 chars,<br/>at least one non-empty (else 422)
    VAL-->>API: Valid payload
    API->>PR: predict(headline, content)
    PR->>P2: predict_all(headline, content,<br/>fake_real_model, relation_model)
    P2->>P2: combine_text(headline, content)<br/>clean_bangla_text()
    P2->>P2: Module A: calibrated LogReg<br/>predict + predict_proba
    P2->>P2: explain_prediction (A)<br/>assess_uncertainty()
    P2->>P2: compute_headline_content_overlap()<br/>lexical overlap, threshold 0.42
    P2->>P2: Module B (if loaded): paired pipeline<br/>predict + explain_prediction (B)
    P2->>P2: assess_relation_triage()<br/>merge alongside model prediction
    P2->>P2: build_bilingual_explanation_summary()
    P2-->>PR: Full result dict<br/>(+ disclaimer, requires_verification=true)
    PR-->>API: Result
    API->>DB: save_analysis() if BNG_HISTORY_ENABLED=1<br/>(content = headline + " " + content — known defect)
    DB-->>API: record (id, created_at)
    API-->>FE: 201 AnalyzeResponse
    FE->>U: Result page: verdict, confidence,<br/>relation, explanations, warnings
```

**Error paths:** no model → 503 `"The trained model is not available…"`; empty
input → 422; rate limit exceeded → 429 `"Too many requests. Please wait a
minute and try again."`; unexpected exception → generic 500
`"Internal server error."` (traceback/paths logged server-side only, never
returned).

### 4.1 Fake/Real ML pipeline (Module A)

```mermaid
flowchart LR
    IN["Input\nheadline + content"] --> CLEAN["clean_bangla_text()\nml/preprocess.py\nUnicode-preserving clean"]
    CLEAN --> COMB["combine_text()\nheadline + content\nsingle string"]
    COMB --> TF["TF-IDF\nword 1–2g, max_features=20,000\ntoken pattern (?u)[\\w\\u0980-\\u09FF]+"]
    TF --> LR["LogisticRegression\nC=3.0, max_iter=1000"]
    LR --> CAL["CalibratedClassifierCV\nsigmoid (Platt), cv=5"]
    CAL --> PROB["predict_proba()\nP(real), P(fake)\nmodel_score = max prob"]
    PROB --> LAB["Label\n1 → real_like / সম্ভাব্য সত্য\n0 → fake_like / সম্ভাব্য ভুয়া"]
    LR --> XAI["explain_prediction()\ncoefficient attribution\ntop_features + direction"]
    PROB --> UNC["assess_uncertainty()\nconf<0.55, <25 words,\nOOV>0.50, Bangla ratio"]
```

Production artifact: `fake_real_production.joblib`
(`fake-real-v3-sigmoid`). The calibration was fitted on a strictly
disjoint 3-way split (train_base 1,913 / cal_fit 638 / cal_val 638, overlap
0); the raw uncalibrated LogReg is preserved as
`fake_real_raw_logreg.joblib` (`fake-real-raw-v2`). Comparison variants shipped as artifacts: content-only (C=1.0), LinearSVC (C=2.0, two filenames), earlier calibrated `fake_real_calibrated.joblib` (v1). Word+Char and LSA variants were evaluated in the reports but have **no** joblib files in `ml/artifacts/` — the 8 artifacts listed in §2.2 are the complete shipped set.

### 4.2 Headline–content relation pipeline (Module B)

```mermaid
flowchart LR
    IN2["Input\nheadline + content"] --> CL2["clean_bangla_text()\nheadline and content\ncleaned separately"]
    CL2 --> PAIRED["Paired FeatureUnion\nheadline TF-IDF 8,000 +\ncontent TF-IDF 16,000 +\n6 pairwise similarity features"]
    PAIRED --> LRB["LogisticRegression\nbalanced, C=2.0, max_iter=1000"]
    LRB --> REL["Label\n1 → related / সম্পর্কিত\n0 → unrelated / অসম্পর্কিত"]
    CL2 --> OVER["compute_lexical_overlap_metrics()\nword / stem / char3 / bigram overlap\n+ matched/missing terms & digits"]
    OVER --> GUARD["Mismatch guard\nlexical_overlap_score vs 0.42\npossible_mismatch_warning"]
    REL --> TRI["assess_relation_triage()\nRelated / Possibly Unrelated /\nInsufficient Evidence"]
    GUARD --> TRI
    TRI --> OUT["RelationResult\nmodel prediction + triage +\nwarning, kept separate"]
    LRB --> XAI2["explain_prediction()\ncoefficient attribution"]
```

Key invariant: the guard and the triage **never overwrite**
`relation_model_prediction`. The triage is a user-facing assessment built
from the model output *plus* the overlap evidence; the raw model verdict
stays visible in the response (`relation_model_prediction`,
`relation.prediction`).

### 4.3 Database ER diagram (as implemented)

```mermaid
erDiagram
    analyses {
        INTEGER id PK "autoincrement"
        VARCHAR_500 headline "nullable"
        TEXT content "not null — see note"
        VARCHAR_20 prediction "fake_like | real_like"
        VARCHAR_50 display_label "Bangla label"
        FLOAT model_score "nullable"
        FLOAT prob_real "nullable"
        FLOAT prob_fake "nullable"
        VARCHAR_100 model_version "nullable"
        VARCHAR_20 relation_prediction "nullable — migration"
        VARCHAR_50 relation_display_label "nullable — migration"
        FLOAT relation_score "nullable — migration"
        DATETIME created_at "UTC, not null"
    }
```

Single table; no foreign keys, no other tables. `relation_prediction`,
`relation_display_label`, `relation_score` are added by a non-destructive
`ALTER TABLE … ADD COLUMN … IF NOT EXISTS` migration in
`backend/app/db.py:init_db` for databases created before Milestone 3.
**Not stored:** uncertainty status, explanation data,
`relation_model_version` — no such columns exist. See
`docs/DATABASE_DESIGN.md`, including the known defect that the stored
`content` value is headline + content concatenated.

---

## 5. Configuration / environment variables (`backend/app/config.py`)

All settings come from the environment with safe local defaults. No
secret is read anywhere, and no setting value is ever returned in an API
response.

| Variable | Default | Meaning |
|---|---|---|
| `BNG_PRODUCTION_MODEL_PATH` | `ml/artifacts/fake_real_production.joblib` | Module A artifact |
| `BNG_RELATION_MODEL_PATH` | `ml/artifacts/relation.joblib` | Module B artifact |
| `BNG_MODEL_PATH` | `ml/artifacts/model.joblib` | Legacy fallback (file does not exist in the tree) |
| `BNG_FAKE_DATASET_PATH` / `BNG_REAL_DATASET_PATH` | *(unset → sample loader disabled)* | Optional explicit dataset paths for the sample loader |
| `BNG_RATE_LIMIT_PER_MINUTE` | `30` | Max `POST /api/analyze` per IP per 60 s |
| `BNG_DB_PATH` | `backend/data/app.db` (local) / `/tmp/banglanewsguard.db` (when `VERCEL=1`) | SQLite file location |
| `BNG_FRONTEND_ORIGIN` | `http://localhost:5173,http://127.0.0.1:5173` | CORS allow-list (comma-separated; no wildcard) |
| `BNG_HOST` | `127.0.0.1` | Backend bind host |
| `BNG_PORT` | `8000` | Backend port |
| `BNG_HISTORY_ENABLED` | `1` | `1` = save analyses to history; `0` = don't save (responses then carry `id: 0`) |
| `VERCEL` | *(unset)* | `=1` switches the default DB path to `/tmp` (read-only filesystem) |

Hardcoded (not env-configurable): `max_headline_chars = 500`,
`max_content_chars = 20000` (`Settings` fields). The frontend has no
runtime env configuration in the tree — the API base URL used by
`frontend/src/api/client.js` was **not verified** in this docs track
(it is presumably relative / same-origin proxied in dev; see
`docs/API_DOCUMENTATION.md` if it documents it, otherwise **UNVERIFIED**).

---

## 6. Training / evaluation workflow

```mermaid
flowchart TB
    RAW[("data/raw/*.xlsx\n4,000 rows")] --> AUD["ml/audit_dataset.py\n→ ml/reports/dataset_audit.json\nSHA-256, counts, dups, anomalies"]
    RAW --> DEDUP["ml/experiments.py: dedup()\nnormalised-text dedup\n4,000 → 3,987 rows"]
    DEDUP --> SPLIT["splits (seed 42)\nrandom 3189/798\nnear-dup grouped (n=797)\nsource-grouped (n=2,036)\ntime-based (n=2,447)"]
    SPLIT --> TRAIN["Train variants\nLogReg C sweep, LinearSVC,\nword+char, separate H+C,\ncontent-only, LSA (SVD 64)"]
    TRAIN --> EVAL["Evaluate per split\naccuracy, Macro-F1, per-class F1,\nconfusion matrix, 95% CI,\nlatency, length subgroups"]
    EVAL --> CAL["Calibration study\n3-way split 1913/638/638\nraw vs Platt vs isotonic\nECE / Brier / LogLoss"]
    CAL --> SEL["Select production models\nA: fake-real-v3-sigmoid (Platt)\nB: relation-paired-v2 (C=2.0)"]
    SEL --> ART["Export ml/artifacts/*.joblib\n+ .metadata.json (SHA-256)"]
    EVAL --> REP["ml/reports/*.json\nfake_real_evaluation, relation_evaluation,\ncalibration, length_bias, synthetic_stress,\nheadline_matching, model_selection"]
    REP --> FIGS["ml/generate_charts.py\n→ docs/figures/*.png"]
    ART --> SERVE["Backend loads artifacts\nat startup (predictor.py)"]
    REP --> SERVE2["GET /api/model/metrics\nserves reports verbatim"]
```

Reproduce with: `python -m ml.experiments` (training + evaluation) and
`python -m ml.train` (per the startup log message). Both need the dataset
in `data/raw/`. **Training time and memory usage are not recorded as
fields in the reports — UNVERIFIED.**

---

## 7. Deployment notes

### 7.1 Local (the supported path)

- **Windows 11 double-click:** `start.bat` creates `.venv`, installs
  dependencies, starts backend (8000) and frontend (5173).
- **Manual:** `uvicorn backend.app.main:app --host 127.0.0.1 --port 8000`
  (from the project root, in the project venv) + `cd frontend; npm run dev`.
- **Scripts:** `scripts/run-backend.bat/.ps1`, `run-frontend.bat/.ps1`,
  `scripts/cli.mjs` (`setup` / `dev` / `test` / `integration`).
- The backend binds `127.0.0.1` by default (localhost-only); CORS allows
  only the configured frontend origins. Nothing is exposed publicly by
  default.
- **Offline after install:** all inference is local; no network calls in
  the app path.

### 7.2 Vercel (prepared, not deployed)

- `vercel.json`: build command `cd frontend && npm install && npm run build`,
  output `frontend/dist`.
- `api/index.py`: exports the same FastAPI `app` for `/api/*` (Vercel's
  Python runtime supports ASGI natively; no Mangum adapter).
- Serving-only dependencies in `api/requirements.txt` (pandas/matplotlib/
  openpyxl deliberately excluded to keep the bundle ~215 MB, under
  Vercel's 500 MB Python limit — per the `api/index.py` docstring).
- **History on Vercel is ephemeral:** the SQLite file must live in `/tmp`
  (read-only filesystem elsewhere); each function instance has its own
  `/tmp` and nothing persists between deployments.
- **No live URL exists.** Deployment is **UNVERIFIED** (never deployed
  from this tree as far as the tree shows).

### 7.3 What is not deployed / not present

No Docker/Kubernetes, no Postgres/Redis, no auth, no admin panel, no
cloud multi-user mode, no background workers, no message queue. The
single-process in-memory rate limiter (`AnalyzeRateLimitMiddleware`)
resets on restart and does not share state between processes — fine for
the local demo, not a production rate limiter.

---

## 8. Cross-cutting concerns

| Concern | As implemented |
|---|---|
| Validation | Pydantic everywhere (`schemas.py`); 422 on empty/oversize input; 500/20,000 char limits; inputs stripped before validation. |
| Errors | Generic 500 handler (no tracebacks/paths leaked); 503 when model missing; 404 for unknown history ids; 429 for rate limit. |
| Security | Restricted CORS allow-list + `allow_credentials=False`; methods limited to GET/POST/DELETE; ORM-only SQL (no string-built queries); no hardcoded secrets found in a code scan (audit). See `docs/SECURITY_AND_PRIVACY.md`. |
| Privacy | History stored only in the local SQLite file; no data leaves the machine; user can delete one record or clear all. See `docs/SECURITY_AND_PRIVACY.md`. |
| i18n | Bangla-first, English toggle, persisted `bng-lang`; partial coverage (see §2.3). No dark mode. |
| Observability | `logging` (INFO) in `main.py`/`predictor.py`; model load success/failure logged at startup; unhandled errors logged server-side with method/path/exception type only (never the submitted text). No metrics endpoint beyond `/api/model/metrics` (evaluation reports) and `/api/statistics` (history counts). |
| Versioning | Backend `version="0.2.0"`; root `package.json` `"version": "0.2.0"`; frontend `package.json` `"version": "0.0.0"` (never set). Model versions are per-artifact (`fake-real-v3-sigmoid`, `relation-paired-v2`) and reported by `/api/health` and `/api/model/metrics`. |

## 9. Known architecture gaps (from the audit)

1. No `core/` or `database/` backend subfolders; no `hooks/`/`styles/`
   frontend folders; no `ml/data|experiments|evaluation|scripts/`
   subfolders; no `data/processed/`; no `docs/architecture|research|…/`
   subfolders.
2. No standalone relation-only or Fake/Real-only endpoint.
3. History stores headline + content concatenated in `content`
   (see `docs/DATABASE_DESIGN.md`).
4. History does not store uncertainty, explanations, or
   `relation_model_version`.
5. No dark mode; no Settings page; incomplete Bangla coverage.
6. In-memory per-process rate limiting only; no persistence of limits.
7. `/api/model/metrics` reads the JSON reports from disk on every
   request (no caching) — fine at demo scale, noted for completeness.
