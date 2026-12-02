# BanglaNewsGuard — Project Documentation

**Version:** 0.1.0 · **Audit date:** 30 November 2026

> **⚠️ SUPERSEDED NOTICE (2026-12-01).** This document describes the
> project as it stood on 2026-11-30, **before the dataset was obtained
> and before the real models were trained**. Its claims that "the
> trained model does not exist yet" and "the dataset is still missing"
> are **no longer true**: the BanglaFakeNews2025 v3 dataset (4,000 rows)
> is now in `data/raw/`, four models are trained in `ml/artifacts/`,
> and the app returns real predictions (Module A 94.74% accuracy on a
> random split; 24.51% on a source-grouped split — see the limitation
> in the completion report). The current, authoritative state is in
> [`docs/FINAL_PROJECT_COMPLETION_REPORT.md`](docs/FINAL_PROJECT_COMPLETION_REPORT.md)
> and [`README.md`](README.md). This file is kept for its architecture
> and design history, not as the current status.

**Auditor's note:** every claim in this document was checked against the
code and against tests actually executed on 2026-11-30. Where something
does not exist yet, this document says so instead of inventing it.

---

## 1. Project Overview

BanglaNewsGuard is a local-first web application that estimates whether a
Bangla news article looks **fake-like** or **real-like**, using a genuinely
trained machine-learning model.

- **Purpose:** help a reader decide whether a Bangla news item deserves
  verification before sharing it. A prediction is a pattern-based
  estimate, never proof of truth.
- **Users:** one user on their own Windows 11 machine (8 GB RAM, Intel
  integrated graphics). Nothing is hosted, nothing leaves the machine.
- **Stack:** React 19 + Vite 8 + Tailwind CSS v4 frontend; Python 3.12 +
  FastAPI backend; scikit-learn TF-IDF + Logistic Regression; SQLite
  history; pytest.
- **Current status (30 Nov 2026):** the application is complete and
  verified end-to-end, **except the trained model does not exist yet**
  (see §4 and §10). The app runs in an honest degraded state until the
  dataset is provided and training runs.

### What is complete vs. what is not

| Area | Status |
|---|---|
| ML training + prediction pipeline | ✅ Complete, tested (no real model yet — dataset missing) |
| FastAPI backend (all endpoints) | ✅ Complete, tested |
| React frontend (all 6 pages + 404) | ✅ Complete, tested — UI redesigned 2026-12-01 (premium dark-gradient hero, gradient verdict cards, donut chart, Plus Jakarta Sans display font, mobile-verified, no horizontal overflow) |
| Integration (frontend ↔ backend ↔ model) | ✅ Complete, tested with a synthetic smoke model |
| Real trained model + real metrics | ❌ Blocked — dataset never provided |
| Git version control | ❌ Not initialised |
| Frontend automated tests | ❌ None |

---

## 2. System Architecture

```
┌─────────────────────────────┐     ┌──────────────────────────────┐
│  React frontend (Vite)      │     │  FastAPI backend (uvicorn)   │
│  http://localhost:5173      │     │  http://127.0.0.1:8000       │
│                             │     │                              │
│  Pages: Home, Analyzer,     │     │  /api/health, /api/analyze,  │
│  Result, Dashboard,         │     │  /api/history, /api/history/ │
│  History, About, 404        │     │  /api/statistics, / (root)   │
│                             │     │                              │
│  src/api/client.js ─────────┼────▶│  services/predictor.py ──────┼──▶ ml/artifacts/model.joblib
│  (fetch, API_BASE=/api)     │     │  (loads pipeline once)       │    (TF-IDF + LogReg Pipeline)
│                             │     │  services/history.py ────────┼──▶ backend/data/app.db (SQLite)
└─────────────────────────────┘     └──────────────────────────────┘
        ▲ Vite dev/preview proxy /api → 127.0.0.1:8000
        (production: set VITE_API_URL to the backend origin)

Offline training (separate from serving):
  data/raw/*.xlsx ──▶ ml/train.py ──▶ ml/artifacts/model.joblib
                                   ──▶ ml/reports/evaluation_report.{json,txt}
                                   ──▶ ml/reports/confusion_matrix.png
                                   ──▶ ml/reports/dataset_summary.json
                                   ──▶ data/processed/cleaned_dataset.csv
```

**Key design decisions**

- **One pipeline artifact.** Training and serving share a single
  scikit-learn `Pipeline` (TF-IDF + Logistic Regression) with the
  preprocessing function baked in (`ml/preprocess.clean_bangla_text`
  as the vectorizer's `preprocessor`), so training and serving cannot
  drift apart. The backend never re-implements preprocessing.
- **Fail closed, never fake.** If the model file is missing, the
  backend starts degraded (`/health` → `degraded`, `/analyze` → 503)
  and the frontend disables analysis. No hardcoded prediction exists
  anywhere in the codebase (verified by audit grep, 30 Nov 2026).
- **Local-first.** History lives only in a local SQLite file.
  CORS allows exactly one origin, `http://localhost:5173`.
- **Lightweight.** No Docker, no cloud, no GPU, no paid APIs. The
  model is a linear classifier over TF-IDF features; the production
  JS bundle is 651 kB (195 kB gzip).

### Folder structure

```
banglanewsguard/
├── README.md, DOCUMENTATION.md, TEST-REPORT.md
├── .gitignore
├── ml/                  # preprocess.py, train.py, predict.py, requirements.txt
│   ├── artifacts/       # model.joblib + model_metadata.json (EMPTY until training)
│   └── reports/         # evaluation reports (EMPTY until training)
├── data/
│   ├── raw/             # BanglaFakeNews2025 files go here (EMPTY — see §4)
│   └── processed/       # cleaned_dataset.csv (created by training)
├── backend/
│   ├── app/             # config, main, schemas, db, models, api/routes,
│   │                    # services/predictor.py, services/history.py
│   ├── tests/           # test_api.py (8 tests)
│   └── requirements.txt
├── frontend/            # React app (src/pages, src/components, src/api)
│   ├── src/             # App.jsx, main.jsx, index.css, api/client.js
│   └── vite.config.js   # /api proxy → 127.0.0.1:8000
├── tests/               # test_ml_pipeline.py (9 tests), integration_live.py
├── scripts/             # run-backend / run-frontend (.ps1 + .bat),
│                        # run_integration_tests.py
└── .venv/               # Python venv (not in git)
```

---

## 3. Machine Learning Methodology

**Model:** one scikit-learn `Pipeline`: `TfidfVectorizer` →
`LogisticRegression` (`C` selected on validation, `class_weight="balanced"`,
`solver="lbfgs"`, `max_iter=1000`).

**Labels:** Real = 1, Fake = 0 (as specified).

**Input:** headline + article content, combined (headline first) and
cleaned with `ml/preprocess.clean_bangla_text`:

- Unicode NFC normalisation; URLs and HTML removed.
- Bangla block (U+0980–U+09FF), Latin letters, Bengali + ASCII digits
  preserved — numbers and dates can carry signal.
- **No stopword removal**, so negations (না, নয়, নি, …) are never
  stripped.
- The same function runs at training and prediction time.

**Deduplication (before any split):** exact duplicates on cleaned text,
then punctuation-insensitive near-duplicates. A report also counts
record groups sharing the same first 200 characters (reported, not
silently removed).

**Splitting:** stratified 70 / 15 / 15 train / validation / test,
`random_state=42`. After splitting, the overlap of cleaned-text hashes
across every pair of splits is **asserted to be zero** — training and
testing on the same samples is impossible by construction.

**Hyperparameter selection:** 3 TF-IDF configurations × C ∈ {0.1, 1.0, 10.0}
= 9 candidates, scored on validation macro-F1:

| Experiment | Analyzer | n-grams | max_features |
|---|---|---|---|
| word_unigram | word | (1, 1) | 20,000 |
| word_unigram_bigram | word | (1, 2) | 30,000 |
| char_wb_3_5 | char_wb | (3, 5) | 30,000 |

The winner is refit on train + validation and evaluated **once** on the
untouched test set.

**Features never used:** publisher, source, website, domain, URL, link,
author, reporter, published date. The model sees headline + article text
only, so it cannot learn "this outlet is usually fake".

**Prediction:** `ml/predict.predict_news(text, headline=None)` returns
predicted label, label (1/0), score (probability of the predicted class),
per-class probabilities, model version, and an English + Bangla disclaimer
that a prediction does not prove factual truth. It fails closed with
`FileNotFoundError` when no model exists.

**Filename labelling (a real bug that was found and fixed):**
`BanglaFakeNews2025_Real.xlsx` contains the substring "fake" (in
"FakeNews"), so a naive substring check would label the Real file as
Fake. `ml/train.py` tokenises the filename and lets the distinguishing
last token win; an explicit label column always takes priority over the
filename.

---

## 4. Dataset Description

**Dataset:** BanglaFakeNews2025 — **not provided. This folder is empty.**

- **Expected location:** `data/raw/` — two files, e.g.
  `BanglaFakeNews2025_Real.xlsx` and `BanglaFakeNews2025_Fake.xlsx`
  (any `*real*` / `*fake*` `.xlsx` / `.xls` / `.csv` also works, or one
  combined file with a label column).
- **Expected columns:** a headline/title column and/or a content/body/
  text column. Column names are detected, not assumed — the loader prints
  the actual columns and dtypes and saves them in `dataset_summary.json`,
  and fails with the actual columns listed if none is found.
- **Attribution / provenance:** unknown — the dataset was described to
  the author as "provided" but no files, no source link, no licence and
  no publisher information were supplied. **No attribution can honestly
  be given until the files arrive.** When they do, record here: source,
  licence, row counts, class balance, date range, and any known biases.
- **What is known:** nothing about the dataset's size, balance,
  provenance or quality. **No dataset statistics are claimed in this
  document.**
- **Why training cannot run:** `python -m ml.train` raises
  `FileNotFoundError: No dataset files found in …/data/raw/` and trains
  nothing (verified 2026-11-30, exit 1). This is the designed behaviour,
  not an error to work around.

---

## 5. Model Evaluation Report

**There is no model evaluation to report.** No real model has been
trained, so no accuracy, precision, recall, F1-score, classification
report or confusion matrix exists, and none is claimed anywhere in this
document.

What the pipeline **will** produce once the dataset is provided
(verified by a synthetic smoke run in `/tmp`, see below):

- `ml/reports/evaluation_report.txt` and `.json` — accuracy, macro
  precision / recall / F1, weighted F1, per-class precision/recall,
  confusion matrix, full classification report, all computed on the
  untouched test set.
- `ml/reports/confusion_matrix.png` — 2×2 matrix, rows = true Fake/Real.
- `ml/reports/dataset_summary.json` — files, columns, cleaning counts,
  split sizes, label definition.
- `ml/artifacts/model_metadata.json` — best experiment, all 9 validation
  results, test metrics, sklearn version, training timestamp.

**Smoke verification (not a real evaluation):** on 2026-11-30 the full
`train()` path was run in `/tmp/bng-smoke` on hand-written templated
sentences only, to prove the grid / refit / report / PNG code works end
to end. It completed and wrote all outputs. Its test accuracy of 1.00 is
an artefact of templated synthetic data and is **not** real performance;
the smoke model was never saved into the project.

**How to produce the real report:** upload the two Excel files to
`data/raw/`, run `python -m ml.train`, then read
`ml/reports/evaluation_report.txt`. Only then may any metric be quoted.

---

## 6. API Documentation

Base URL (local): `http://127.0.0.1:8000` · Interactive docs: `/docs`
(Swagger UI, verified 200). All responses are JSON. No file paths,
environment values or secrets appear in any response (covered by a test).

### `GET /` — service root
`{"service": "BanglaNewsGuard", "status": "ok" | "degraded", "model_loaded": bool}`

### `GET /api/health` — 200
```json
{"status": "ok", "model_loaded": true, "model": "Logistic Regression",
 "model_version": "2026-11-29T21:13:33Z", "database": "ok"}
```
With no model: `{"status": "degraded", "model_loaded": false, "model": null,
"model_version": null, "database": "ok"}`.

### `POST /api/analyze` — 201 on success
Request: `{"headline": "…", "content": "…"}` — at least one non-empty;
headline ≤ 500 chars, content ≤ 20,000 chars.
```json
{"id": 1, "prediction": "fake_like", "display_label": "সম্ভাব্য ভুয়া",
 "model_score": 0.82, "probabilities": {"real": 0.18, "fake": 0.82},
 "model": "Logistic Regression", "model_version": "…",
 "requires_verification": true,
 "disclaimer": "This is an automated ML prediction, not independent fact verification.",
 "headline": "…", "created_at": "…"}
```
(`model_score` in the example is illustrative; real values come from the
model. `id` is the history record id, or `0` if history storage is disabled.)
Errors: **422** empty/invalid input or over the limits; **503** model not
loaded — no prediction is fabricated.

### `GET /api/history?limit=20&offset=0` — 200
`{"total": n, "items": [{"id", "headline", "text_excerpt" (≤200 chars),
"prediction", "display_label", "model_score", "model_version", "created_at"}]}`
`limit` 1–100, `offset` ≥ 0.

### `GET /api/history/{id}` — 200 / 404
Full record including the complete submitted `content` and
`probabilities: {"real", "fake"}`.

### `DELETE /api/history/{id}` — 204 / 404
Deletes one record.

### `DELETE /api/history` — 200
`{"deleted": n}` — clears all history.

### `GET /api/statistics` — 200
`{"total_analyses", "fake_like", "real_like", "average_model_score",
"last_analyzed_at"}` — counts only; never accuracy.

### Configuration (environment variables)
| Variable | Default | Meaning |
|---|---|---|
| `BNG_MODEL_PATH` | `ml/artifacts/model.joblib` | Model file (fallback `ml/models/model.joblib`) |
| `BNG_DB_PATH` | `backend/data/app.db` | SQLite file |
| `BNG_FRONTEND_ORIGIN` | `http://localhost:5173` | The only allowed CORS origin |
| `BNG_HOST` / `BNG_PORT` | `127.0.0.1` / `8000` | Backend bind address |
| `BNG_HISTORY_ENABLED` | `1` | `0` disables storing history |

---

## 7. Installation Guide (Windows 11, PowerShell)

> Audit note: these commands were verified by inspection on this Linux
> VM, where PowerShell (`pwsh`) is not installed, so they were **not**
> executed as PowerShell. They are the standard, documented commands for
> the tools involved (venv, pip, npm, uvicorn) and use only Windows paths.
> Run them in order on Windows 11.

**Prerequisites:** Python 3.11/3.12, Node.js 20+ (with npm), Git optional.
8 GB RAM and Intel integrated graphics are enough — no GPU needed.

> If PowerShell says `npm.ps1 cannot be loaded because running scripts
> is disabled`, use `npm.cmd` instead of `npm` (e.g. `npm.cmd install`),
> or double-click `start.bat` in the project root — it runs everything
> through cmd.exe, where the block never applies. See README.md for the
> permanent `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` fix.

```powershell
# 1. Get the code (or copy the banglanewsguard folder)
cd banglanewsguard

# 2. Python environment + ML + backend dependencies
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r ml\requirements.txt
pip install -r backend\requirements.txt

# 3. Frontend dependencies
cd frontend
npm install
cd ..
```

**Train the model (once the dataset is provided):**

```powershell
# Put BanglaFakeNews2025_Real.xlsx and BanglaFakeNews2025_Fake.xlsx in data\raw\
python -m ml.train
# Read ml\reports\evaluation_report.txt — those are the real metrics.
```

**Run the application (two terminals):**

```powershell
# Terminal 1 — backend (http://127.0.0.1:8000)
powershell -ExecutionPolicy Bypass -File scripts\run-backend.ps1
# or: scripts\run-backend.bat
# or directly: uvicorn backend.app.main:app --host 127.0.0.1 --port 8000

# Terminal 2 — frontend (http://localhost:5173)
powershell -ExecutionPolicy Bypass -File scripts\run-frontend.ps1
# or: scripts\run-frontend.bat
# or directly: cd frontend ; npm run dev
```

The scripts now check their prerequisites and print a clear error if
`.venv` or `node_modules` is missing instead of failing obscurely.
If the model is not trained yet, the backend starts degraded and the
frontend shows the model-not-loaded banner — that is expected.

**Production build:** `cd frontend ; npm run build` → `frontend/dist/`
(served with `npm run preview`; set `VITE_API_URL` to the backend origin
when the frontend is served from elsewhere).

---

## 8. User Guide

1. **Open** http://localhost:5173 (backend must be running first).
2. **Home** shows live totals from the backend and how the tool works.
3. **Analyzer** (`/analyze`): paste a Bangla headline and/or the full
   article, then **Analyze News**. At least one field is required;
   headline ≤ 500 chars, article ≤ 20,000 chars.
4. **Result:** a card shows **সম্ভাব্য সত্য** (real-like, green) or
   **সম্ভাব্য ভুয়া** (fake-like, red), the model score, P(Real) /
   P(Fake), model name and version, and the verification disclaimer.
   The submitted text is shown below. Results are also stored in
   History (unless disabled) and can be re-opened from there.
5. **Dashboard:** totals, fake-like vs real-like counts, average model
   score, a prediction-split chart and recent analyses — all from the
   API. These are *counts of analyses*, not accuracy figures.
6. **History:** every analysis, newest first, with view and delete.
   History is stored only on this machine and can be cleared.
7. **If the backend is down**, pages show a connection error instead of
   invented data. **If the model is not trained**, analysis is disabled
   with an explanation.

**What the tool cannot do:** it cannot fact-check a claim, verify a
source, or prove truth. Always check important news against trusted
sources before sharing.

---

## 9. Testing Report

Only tests actually executed are listed. Nothing here is claimed from
a run that did not happen.

| Suite | Command | Result (30 Nov 2026) |
|---|---|---|
| ML + API unit tests | `pytest backend/tests/test_api.py tests/test_ml_pipeline.py -q` | **17 passed** (9 ML + 8 API) |
| Frontend production build | `npm run build` (in `frontend/`) | **Pass** — 651 kB JS, chunk-size warning only |
| Frontend lint | `npm run lint` (oxlint) | **0 errors, 2 warnings** (setState-in-effect in Dashboard/History — the standard fetch-on-mount pattern, benign) |
| Live integration, no-model | `python scripts/run_integration_tests.py` | **13 passed** — health degraded, analyze 503, empty/long/wrong-type 422, history/statistics 0, CORS preflight OK |
| Live integration, smoke-model | same runner | **22 passed** — headline-only, content-only, headline+content, fake-like submissions all 201 with real scores; history total 4, statistics consistent, delete 204 |
| Browser checks (Playwright Chromium) | mobile 390×844 + desktop 1280×800 | **6 passed** — pages render with no page-level horizontal scroll; a real Analyzer form submit in the mobile viewport navigated to the result page |
| Live backend re-check (audit) | start backend, curl health/analyze/history/statistics/docs | **Pass** — degraded, analyze 503, empty 422, history/statistics 0, `/docs` 200 |
| Train without dataset | `python -m ml.train` | **Fails as designed** — `FileNotFoundError`, exit 1, no artifact |

**Total executed in the integration pass: 58 passed, 0 failed**
(17 unit + 35 live integration + 6 browser; build and lint separate).

**Test coverage notes**

- API tests cover: valid input, headline-only, empty, invalid types,
  missing model (degraded + 503), history delete, and "no paths or
  secrets in error responses".
- ML tests cover: Bangla cleaning (negations, numbers, dates preserved),
  headline+content combination, exact + near-duplicate removal,
  stratified leak-free splits, pipeline train/evaluate on a fixture,
  empty-text rejection, fail-closed model loading, empty-dataset error,
  and reading real/fake Excel files.
- The fixture is 24 hand-written Bangla sentences for code verification
  only — it is **not** training data and produces no performance claim.
- **No frontend automated tests exist** (no component or E2E test suite
  in the repo; browser checks above were ad-hoc Playwright scripts in
  `/tmp`, not committed tests). See §10.

**Known test anomaly (open, unproven):** during the first browser run,
one Analyzer submit returned HTTP 500 from a backend instance left
running by a crashed screenshot script, whose logs were discarded. After
a clean restart the identical flow passed twice and all 35 integration
cases passed. Root cause is unproven; if it recurs on a clean start,
capture the backend log and treat it as a real bug. (Full detail in
`TEST-REPORT.md`.)

---

## 10. Known Limitations

**Blockers (the app is not fully functional until these are resolved)**

1. **No dataset, no model, no metrics.** The BanglaFakeNews2025 files
   were never provided. Training cannot run, no real accuracy exists,
   and the production app cannot predict. This is the single most
   important remaining issue.
2. **Dataset provenance unknown.** No source, licence or publisher
   information was supplied, so no attribution can be given and no
   bias assessment is possible until the files arrive.

**Issues found by this audit (fixed during the audit)**

3. `frontend/README.md` was the untouched Vite scaffold template —
   replaced with a project-specific README.
4. Two dangling documentation references (`docs/dataset.md`,
   `docs/history-policy.md`) — reworded to point at the README.
5. The PowerShell/`.bat` launch scripts failed obscurely when `.venv`
   or `node_modules` was missing — they now check first and print a
   clear error.

**Minor issues (not fixed; low impact)**

6. **No git repository** in the project folder — no version history,
   no way to review or roll back changes. Initialise one before
   further work.
7. **No frontend automated tests** — no component tests, no committed
   E2E suite. Browser verification was done with ad-hoc scripts.
8. **Result page with history disabled:** when `BNG_HISTORY_ENABLED=0`,
   `POST /api/analyze` returns `id: 0`; the result still renders from
   the navigation state, but reloading `/result/0` shows "not found".
9. **Google Fonts are loaded from a CDN** (`fonts.googleapis.com`);
   without internet the UI falls back to system fonts (verified — it
   still renders correctly). Self-hosting the fonts would remove the
   dependency.
10. **Lint warnings:** 2 oxlint `setState-in-effect` warnings in
    Dashboard/History (benign fetch-on-mount pattern).
11. **Build warning:** the JS bundle (651 kB) exceeds Vite's 500 kB
    chunk-size warning, mostly Recharts. Code-splitting would shrink
    the initial load.
12. **Mobile nav** wraps to two rows on a 390 px screen — usable, but a
    hamburger menu would be cleaner.
13. **Stale-artifact risk:** `ml/preprocess.py` must stay importable as
    `ml.preprocess.clean_bangla_text` — the saved pipeline pickles it
    by reference. Renaming or moving it would break loading of any
    already-trained model.
14. **No rate limiting or authentication** on the API — acceptable for a
    local-only single-user app bound to 127.0.0.1, not for any network
    exposure. Do not expose the backend beyond localhost without adding
    both.

## 11. Hosting on Vercel (free Hobby tier)

Prepared 2026-11-30; deployment itself needs the user's Vercel account
to be connected (Muse cannot deploy to Vercel without it).

**Files:** `vercel.json` (builds `frontend`, outputs `frontend/dist`),
`api/index.py` (exports the same FastAPI `app` as the local server —
Vercel's Python runtime runs ASGI apps natively, no Mangum needed),
`api/requirements.txt` + root `requirements.txt` (serving-only deps),
`.vercelignore` (excludes `.venv`, `node_modules`, `data/`, tests),
`.python-version` (`3.12`).

**How it works:** the React app is served as static files; browser
calls to `/api/*` on the same origin are routed by Vercel to the
`api/index.py` function, so the frontend needs no `VITE_API_URL`.

**Environment variables (Vercel dashboard → Project → Settings →
Environment Variables):**

| Variable | Value |
|---|---|
| `BNG_FRONTEND_ORIGIN` | `https://<your-project>.vercel.app` (set after first deploy, then redeploy once) |
| `BNG_DB_PATH` | optional — defaults to `/tmp/banglanewsguard.db` automatically when `VERCEL=1` |
| `BNG_HISTORY_ENABLED` | optional — set `0` to disable history storage entirely |

**Verified before deployment (local, 2026-11-30):** the `api/index.py`
entrypoint was exercised with FastAPI's TestClient in both modes —
no-model: health `degraded`, analyze 503, statistics 0; with a
freshly rebuilt synthetic smoke model: health `ok`, analyze 201
`real_like` 0.71, statistics 1. Unit tests (17 passed) and the
frontend build still pass after the Vercel changes. (The smoke model
is synthetic test data only, not real performance.)

**Limits of the free tier for this project:**

- SQLite history does **not** persist — `/tmp` is ephemeral and
  per-instance. Treat History/Dashboard on the hosted app as
  best-effort, not a record.
- No trained model exists yet, so the hosted app starts degraded
  (analysis disabled) until a real `model.joblib` is trained and
  included in the deployment.
- Serving dependencies are ~215 MB (scikit-learn + numpy + scipy +
  fastapi + sqlalchemy), under Vercel's 500 MB Python bundle limit —
  achieved by excluding pandas/matplotlib/openpyxl, which are only
  needed for training, not serving.
- Vercel's usual flow deploys from a Git repository; this project has
  no git repo yet, so the first deploy may need one created, or a
  CLI/file-based deploy through the Vercel connector.

**Future improvements (not required for the current scope)**

- Train on the real dataset and publish the real evaluation report;
  then consider calibration, per-class thresholds, and a second model
  (e.g. a Bangla transformer) for comparison.
- Expose per-word feature weights from the API so the Result page can
  highlight influential words (it currently explains honestly that the
  backend does not provide them).
- URL fetching for news articles (currently paste-only, by design).
- Commit the Playwright browser checks as a real E2E suite.
- Initialise git, add CI (pytest + build + lint on push).
