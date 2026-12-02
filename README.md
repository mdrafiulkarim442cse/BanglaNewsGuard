# BanglaNewsGuard

Machine learning-based Bangla fake news detection — an explainable
full-stack web app. DIU CSE final-year individual development project.

**Title:** "Design and Development of an Explainable Bangla News
Analysis System for Fake-News Classification and Headline–Content
Mismatch Detection"

**Full documentation:** [`DOCUMENTATION.md`](DOCUMENTATION.md) (pre-dataset
era — superseded by the completion report where it conflicts),
[`docs/FINAL_PROJECT_COMPLETION_REPORT.md`](docs/FINAL_PROJECT_COMPLETION_REPORT.md)
(current state, 2026-12-02),
[`docs/DATASET_AUDIT.md`](docs/DATASET_AUDIT.md),
[`docs/REPOSITORY_AUDIT.md`](docs/REPOSITORY_AUDIT.md),
[`TEST-REPORT.md`](TEST-REPORT.md).
Title-defense & final-defense packages: [`docs/title-defense/`](docs/title-defense/),
[`docs/final-defense/`](docs/final-defense/).

## Status — 2026-12-02 (version 0.2.0, Priority 1–3 Reliability Upgrade)

**Complete for local use.** The real dataset is present, validation-tuned
production models (`fake-real-v2` and `relation-paired-v2`) are trained on
real data, full dataset/bias/calibration optimizations are complete, the app runs
end-to-end across `5` verified `.joblib` artifacts, and **94 automated checks pass**.

- **Dataset:** BanglaFakeNews2025 v3, 4,000 rows (2,000 Real / 2,000 Fake;
  3,987 deduplicated; **22 canonical domains**, **Cramér's V = 0.9862**;
  **43 canonical sources**, Cramér's V = 0.7553), audited — see
  [`docs/DATASET_AUDIT.md`](docs/DATASET_AUDIT.md) and
  `backend/ml/reports/dataset_statistics.csv`.
- **Module A (Fake/Real, `fake-real-v2`):** Word (1–2g) TF-IDF +
  validation-tuned Logistic Regression (`C=3.0` selected on inner validation),
  **95.11% accuracy / 95.11% Macro-F1** on random stratified holdout (`n=798`),
  **96.49%** on near-duplicate-grouped (`n=797`), and **87.41%** on time-based
  holdout excluding anomalous `Article ID 1417` (`n=2,447`; `87.42%` with `1417`).
  `Platt Sigmoid` calibration reaches **95.49%** random (`ECE = 0.0104`, `Brier = 0.0336`)
  and `Isotonic` calibration reaches **0.0000 ECE** on validation (`Brier = 0.0176`);
  Word+Char LogReg reaches **95.86%** random / **89.50%** time; Linear SVM reaches
  **95.61%** random / **90.68%** time.
- **Module B (Paired Relation, `relation-paired-v2`):** Separate Headline TF-IDF (`8k`)
  + Content TF-IDF (`16k`) + `6` Bangla-stemmed & lexical pairwise similarity features
  + balanced LogReg (`C=2.0`): **98.62% accuracy / 97.04% Macro-F1** (`97.23%` balanced
  accuracy) randomly, and **94.99% accuracy / 96.28% balanced accuracy** when evaluated
  independently strictly inside `Fake` articles (`n=399`). Returns non-overwriting
  `relation_model_prediction`, `lexical_overlap_score`, `possible_mismatch_warning`
  (`0.42` validation cutoff, flagging `100.0%` of isolated synthetic swaps at `2.0%` false
  alarm), and `6` explicit `prediction_status` indicators (`conf < 0.55`, `OOV > 0.50`, `< 25w`).
  `possible_mismatch_warning`, and `uncertainty_warning`.
- **Priority 1–3 Honest Limitations:** On a canonical source-grouped split
  (`n=2,036`), Module A collapses to **29.17% accuracy** (`49.57%` balanced
  acc, `22.92%` Macro-F1); `Leave-One-Publisher-Out` drops to **2.59%** on
  withheld `Facebook Page` (`1,426` Fake) and **0.38%** on withheld `Earki.com`
  (`527` Fake, which accounts for **98.3% of all `Unrelated` rows**). `StratifiedGroupKFold(5)`
  averages **69.41%–70.69%** (`43.23%–45.10%` Macro-F1), while Long-Fake False-Real errors
  drop from `72.98%` (truncated) / `35.86%` (`Prod v2`) to `21.72%` (`LinearSVC` time)
  alongside explicit `<25`-word cautions. See `docs/PROJECT_LIMITATIONS.md`, `/methodology`, and `/limitations`.
- **Tests:** `38` pytest + `41` live integration + `15` browser checks =
  **94 passed, 0 failed** (0 lint errors/warnings, 0 Vite chunk warnings; see `TEST-REPORT.md`).
- **Vercel:** prepared but **not deployed** — no live URL exists yet.
  See `docs/DEPLOYMENT_GUIDE.md`.

## What the app does

A user pastes a Bangla news headline and the full article. The system
independently returns:

1. **Fake/Real assessment** — `সম্ভাব্য ভুয়া` (fake-like) or
   `সম্ভাব্য সত্য` (real-like), with a model score.
2. **Headline–Content consistency** — Related or Unrelated, with its
   own score.
3. **Explanation** — the words that pushed each prediction one way or
   the other (Logistic Regression coefficients), with the note that
   influential words are not factual evidence.
4. **Uncertainty warning & explicit statuses** — shown with `prediction_status` when
   confidence is low (< `0.55`), text is `< 25` words, non-Bangla script dominates, or OOV > `0.50`.

Every result carries the notice: "This result is an automated model
prediction, not independent verification of the news claim." The system
never labels anything VERIFIED TRUE or PROVEN FAKE.

## Quick start

Easiest 2-command start in PowerShell (creates `.venv`, installs Python + Node packages, then starts **both** backend and frontend):

```powershell
npm.cmd run setup
npm.cmd run dev
```

Or double-click [`start.bat`](start.bat) (Windows one-click). Separate manual start also works:

```bash
# Backend (from the project root, in .venv)
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000

# Frontend (new terminal, from the frontend folder)
npm --prefix frontend run dev
```

- App: http://127.0.0.1:5173
- API docs: http://127.0.0.1:8000/docs

Full setup: [`docs/INSTALLATION_GUIDE.md`](docs/INSTALLATION_GUIDE.md).
Using the app: [`docs/USER_MANUAL.md`](docs/USER_MANUAL.md).
API reference: [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md).
Problems: [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md).

### ⚠️ PowerShell error: "npm.ps1 cannot be loaded because running scripts is disabled"

A Windows execution-policy block, not a project bug. Fix it one of
these ways (no admin needed):

```powershell
# Option A — quickest: use npm.cmd instead of npm
npm.cmd run setup
npm.cmd run dev

# Option B — permanent: allow local scripts for your user, then restart PowerShell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned

# Option C — avoid PowerShell entirely: double-click start.bat
```

## Project layout

```
banglanewsguard/
├── frontend/            React 19 + Vite + Tailwind v4 (Home, Analyzer,
│                        Result, Methodology, Limitations, References,
│                        Dashboard, History, About)
├── backend/app/         FastAPI + Pydantic + SQLite history
├── backend/ml/reports/  Mirrored dataset_audit.json & dataset_statistics.csv
├── ml/                  audit, experiments, chart generation, explainability
│   ├── artifacts/       4 trained models + metadata (fake_real_production,
│   │                    fake_real_content_only, fake_real_svc, relation)
│   └── reports/         dataset_audit.json, dataset_statistics.csv,
│                        *_evaluation.json, EXPERIMENTS.md
├── data/raw/            BanglaFakeNews2025 v3 (originals, never modified)
├── docs/                guides, figures/, results/, screenshots/,
│                        title-defense/, and final-defense/
├── scripts/             run_integration_tests.py, Windows .bat/.ps1 helpers
├── api/                 Vercel ASGI entry + slim requirements
└── start.bat            one-click Windows start
```

## ML pipeline

- `ml/preprocess.py` — NFC normalisation, URL/HTML removal, Bangla
  characters, digits, dates and negations preserved; no stopword removal.
- `ml/audit_dataset.py` — full dataset audit (hashes, duplicates,
  Relation/F-Type coverage, source/domain/date analysis).
- `ml/experiments.py` — trains and evaluates Module A (content-only vs
  headline+content, LogReg vs Linear SVC) and Module B (relation),
  with random, source-grouped and time-based splits; whole-word Bangla
  tokenizer (`[\w\u0980-\u09FF]+`); seed 42; duplicates removed before
  splitting.
- `ml/explain.py` — word-level/margin/calibrated contributions + validation-tuned
  uncertainty (`conf < 0.55`, `OOV > 0.50`, `< 25` words, `overlap < 0.42`).
- `ml/predict_v2.py` — dual-model prediction used by the backend.
- `ml/generate_charts.py` — generates publication-grade experimental
  figures (`docs/figures/*.png`) and `docs/results/experiment_summary.csv`.
- `ml/train.py` — legacy single-model training pipeline (kept, tokenizer
  fixed).

Retrain & regenerate figures (dataset already present):

```bash
python -m ml.audit_dataset   # re-runs the dataset audit + CSV statistics
python -m ml.experiments     # retrains all models + rewrites evaluation reports
python -m ml.generate_charts # regenerates docs/figures/* & docs/results/*
```

## Backend (FastAPI)

`backend/app/` — both production models loaded once at startup from
`ml/artifacts/` (or `BNG_PRODUCTION_MODEL_PATH` /
`BNG_RELATION_MODEL_PATH` env overrides). Preprocessing is reused from
the ML code, never re-implemented. SQLite history in `backend/data/app.db`
(or the path in `BNG_DB_PATH`).

Endpoints: `GET /api/health`, `GET /api/model/metrics`,
`POST /api/analyze` (201, returns both models + explanations +
uncertainty), `GET /api/history`, `GET /api/history/{id}`,
`DELETE /api/history/{id}`, `DELETE /api/history`,
`GET /api/statistics`. CORS allows `http://localhost:5173,http://127.0.0.1:5173`
by default (`BNG_FRONTEND_ORIGIN`, comma-separated). Input limits: headline 500 chars, content
20,000 chars; empty input → 422, missing model → 503 (never a
fabricated prediction). Rate limit: 30 analyze/min/IP → 429.

**History policy:** analyses are stored only in the local SQLite file
on this machine, never uploaded anywhere. Each record can be deleted,
or all history cleared. Set `BNG_HISTORY_ENABLED=0` to not store
history at all.

If no model file exists, the server starts degraded
(`{"status":"degraded","model_loaded":false}`) and `/analyze` returns
503 — the no-model behaviour is itself tested (14 integration cases).

## Frontend (React + Vite + Tailwind)

`frontend/src/` — React 19, Vite 8, Tailwind CSS v4, React Router 7,
Recharts 3. Pages: Home, Analyzer (`/analyze`), Result (`/result/:id`),
Methodology (`/methodology`), Limitations (`/limitations`), References
(`/references`), Dashboard (`/dashboard`), History (`/history`), About
(`/about`). Bangla-first with an English toggle (Bangla default, saved in
the browser). All data comes from the real FastAPI endpoints via
`src/api/client.js` (`/api` proxied to 127.0.0.1:8000 in dev/preview);
no fake predictions, no hardcoded statistics. Backend down → connection
error banner; model not loaded → amber banner and the Analyze button
disabled. The Result page shows both model cards, both explanations, the
uncertainty warning and a limitations section with the grouped-split
numbers. The Methodology page shows the live metrics from
`/api/model/metrics`.

Verification 2026-12-03: `npm.cmd --prefix frontend run build` → **passed**
in `466ms` (`React.lazy` code-split: `299.57 kB` main chunk, `369.29 kB` async Dashboard, **0 chunk warnings**). `npm.cmd --prefix frontend run lint` → **0 errors, 0 warnings** (`19` files, `104` rules).

## Deploy on Vercel (free Hobby tier) — prepared, not deployed

The project is Vercel-ready: `vercel.json` builds the frontend,
`api/index.py` serves FastAPI as a serverless function (ASGI natively,
no adapter), `api/requirements.txt` lists **serving-only** dependencies
(~215 MB, under Vercel's 500 MB Python limit), SQLite defaults to
`/tmp` on Vercel.

**Status: no live URL exists.** The Vercel connector (MCP) route is
blocked by a 403 team-scope error on `room490s-projects` (a known
Vercel MCP issue). Deploy from your own Windows PC with the CLI —
free on the Hobby plan:

```powershell
npm i -g vercel
vercel login
cd banglanewsguard
vercel --prod
```

Then set `BNG_FRONTEND_ORIGIN=https://<your-project>.vercel.app` in
the Vercel dashboard and redeploy once. History does **not** persist
on Vercel (ephemeral `/tmp` filesystem). Full details:
[`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md).

## Tests — 2026-12-02 (see `TEST-REPORT.md`)

- Unit tests: **38 passed** (`pytest backend/tests/test_api.py
  tests/test_ml_pipeline.py tests/test_explainability.py tests/test_relation_stress.py tests/test_ultimate_verification.py`).
- Live integration (`python scripts/run_integration_tests.py`):
  no-model mode 14 passed, real-model mode 27 passed — headline-only,
  content-only, headline+content and a real fake article all return
  201 real predictions with both models, non-overwriting §4D fields
  (`relation_model_prediction`, `lexical_overlap_score`,
  `possible_mismatch_warning`, `uncertainty_warning`), explanations, and uncertainty;
  empty/long/wrong-type inputs 422; no-model analyze 503; history +
  statistics consistent; rate limit 429.
- Browser checks (Playwright Chromium, 390×844 mobile + 1280×860
  desktop): **15 passed**, including real Analyzer form submits, Bangla/English toggle, `prediction_status` OOV + short-input warnings, non-overwriting lexical overlap card, Methodology, Limitations (§15 statuses), References, Dashboard, History Clear, and 0 JS errors.
- **Total: 94 passed, 0 failed** (`0` lint warnings, `0` build warnings).

## Dataset citation

BanglaFakeNews2025, Version 3. Mendeley Data,
https://data.mendeley.com/datasets/c6hf7g5f3t/3,
DOI 10.17632/c6hf7g5f3t.3, CC BY 4.0. Contributors: Samia Maliha,
Md. Shahrukh Hossain (Bangladesh University of Professionals);
supervisor Md. Musfique Anwar (Jahangirnagar University).
