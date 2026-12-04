# BanglaNewsGuard (v1.0)

**An Explainable Machine Learning-Based Bangla Fake News Detection System**  
**Designed & Developed by Md. Rafiul Karim** · *Final Year Design Project (FYDP), Dept. of CSE, Daffodil International University*  
© 2026 Md. Rafiul Karim. All rights reserved. *(Applies to original project code, design, and documentation; third-party libraries and datasets remain under their respective licenses.)*

**Academic Thesis Title:** "Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection"

**Full documentation:** [`DOCUMENTATION.md`](DOCUMENTATION.md) (historical v0.1.0 pre-dataset snapshot — superseded where it conflicts),
[`docs/FINAL_PROJECT_COMPLETION_REPORT.md`](docs/FINAL_PROJECT_COMPLETION_REPORT.md),
[`docs/DATASET_AUDIT.md`](docs/DATASET_AUDIT.md),
[`docs/REPOSITORY_AUDIT.md`](docs/REPOSITORY_AUDIT.md),
[`docs/UPGRADE_AUDIT.md`](docs/UPGRADE_AUDIT.md),
[`docs/ML_METHODOLOGY.md`](docs/ML_METHODOLOGY.md),
[`docs/MODEL_EVALUATION.md`](docs/MODEL_EVALUATION.md),
[`docs/DATASET_LIMITATIONS.md`](docs/DATASET_LIMITATIONS.md),
[`docs/UPGRADE_CHANGELOG.md`](docs/UPGRADE_CHANGELOG.md),
[`docs/TEST-REPORT.md`](docs/TEST-REPORT.md),
[`TEST-REPORT.md`](TEST-REPORT.md),
[`docs/DESIGN.md`](docs/DESIGN.md),
[`docs/DESIGN_TOKENS.md`](docs/DESIGN_TOKENS.md),
[`docs/COMPONENTS.md`](docs/COMPONENTS.md),
[`docs/PAGE_INVENTORY.md`](docs/PAGE_INVENTORY.md),
[`docs/ANIMATION_GUIDE.md`](docs/ANIMATION_GUIDE.md).
Title-defense & final-defense packages: [`docs/title-defense/`](docs/title-defense/),
[`docs/final-defense/`](docs/final-defense/).

## Status — Version v1.0 (2026-12-03, Official Release)

**Complete for local CPU use.** The real dataset is preserved unmodified in `data/raw/`, leak-free 3-way calibrated production (`fake-real-v3-sigmoid`) and paired relation (`relation-paired-v2`) models are trained and verified, and full audit/evaluation/UI/test upgrades are complete.

- **Dataset:** BanglaFakeNews2025 v3, 4,000 rows (2,000 Real / 2,000 Fake;
  3,987 deduplicated; **22 canonical domains**, **Cramér's V = 0.9862**;
  **43 canonical sources**, Cramér's V = 0.7553), audited — see
  [`docs/DATASET_AUDIT.md`](docs/DATASET_AUDIT.md) and
  [`docs/DATASET_LIMITATIONS.md`](docs/DATASET_LIMITATIONS.md).
- **Module A (Fake/Real, `fake-real-v3-sigmoid` promoted):** Word (1–2g) TF-IDF +
  group-aware validation-tuned Logistic Regression (`C=3.0`) calibrated cleanly via **Platt Sigmoid (`cv=5`)**
  after a **strictly disjoint 3-way study (`train_base=1,913 / cal_fit=638 / cal_val=638`, zero overlap)**
  verified lower LogLoss (`0.1020` vs raw `0.1979`) and dropped Random **ECE `0.1065` -> `0.0181`**
  (Brier `0.0525 -> 0.0364`, Random Acc `95.24%`) and Time **ECE `0.1242` -> `0.0161`**
  (Time Acc `98.45%` under clean base split, `87.41%` tuned Word LogReg on temporal split `n=2,447`).
  **CPU Semantic Benchmark (`logreg_word_char_lsa`, `TruncatedSVD(64)`):** reaches **`95.24%` Random / `92.40%` Temporal**
  and lowers temporal Long-Fake misses (`35.86% -> 14.14%`). GPU Transformer Colab script: [`ml/colab_banglabert_experiment.py`](ml/colab_banglabert_experiment.py).
- **Module B (Paired Relation, `relation-paired-v2` + 3-Way Triage):** Separate Headline TF-IDF (`8k`)
  + Content TF-IDF (`16k`) + `6` Bangla-stemmed & lexical pairwise similarity features
  + balanced LogReg: **98.62% random / 97.04% Macro-F1** (`98.75%` / `97.32%` with CPU LSA cosine).
  Emits non-overwriting 3-way **`relation_assessment` (`Related` | `Possibly Unrelated` | `Insufficient Evidence`)**
  with matched & missing headline key terms/digits (`96.5%` detection on 200 isolated swapped-Real articles
  at `2.0%` false alarm; `100.0%` on 50-pair stress suite) alongside bilingual `explanation_summary_en` / `explanation_summary_bn`.
- **Honest Generalization Limits (`docs/MODEL_EVALUATION.md`):** On canonical `GroupShuffleSplit`
  (`n=2,036`), the production model (`logreg_word_char_lsa`, base of `fake-real-v3-sigmoid`) drops to **30.70%** (`25.31%` Macro-F1); nested `StratifiedGroupKFold(5)`
  yields `70.18%` mixed-fold mean vs **50.51% pooled OOF** (`35.85%` Macro-F1, `3,987` rows),
  and 22-domain nested `LOGO` pooled OOF is **50.01%** (`Facebook Page = 2.31%`, `Earki.com = 0.19%`).
  Domain-grouped `within_fake` (`2.23%`) confirms `Earki.com` (`527/536` `Unrelated`) saturation.
  See [`docs/PROJECT_LIMITATIONS.md`](docs/PROJECT_LIMITATIONS.md), `/methodology`, and `/limitations`.
- **Vercel:** prepared but **not deployed** — no live URL exists yet.
  See `docs/DEPLOYMENT_GUIDE.md`.

## What the app does

A user loads an alternating real sample directly from the original Fake/Real
datasets (`Load Sample` / `Next Sample`: 1st click = Fake News Dataset,
2nd click = Real News Dataset, non-repeating random draw per pool with separate
`Dataset Source` and `Ground Truth` indicators alongside all 10 preserved
dataset columns) or pastes any custom Bangla headline and article. The system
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
│   ├── artifacts/       Calibrated & comparison models + metadata
│   │                    (fake_real_production [fake-real-v3-sigmoid],
│   │                     fake_real_calibrated, fake_real_raw_logreg,
│   │                     fake_real_content_only, fake_real_svm/svc,
│   │                     headline_consistency / relation)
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
`GET /api/samples/status` (and `/info`), `GET /api/samples/random`,
`POST /api/samples/next` (alternating non-repeating Fake/Real dataset sampler),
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

Verification 2026-12-04 (Dec 4 tree, Linux): `npm --prefix frontend run build` → **passed**
in `1.75s` (`Dashboard` async chunk `9.06 kB` / `2.86 kB` gzip, **0 chunk warnings**). `npm --prefix frontend run lint` → **0 errors, 0 warnings** (`44` files, `104` rules). `npm --prefix frontend run test` → **13 passed, 0 failed**; `npx vitest run` → **47 passed, 0 failed**.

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

## Tests — 2026-12-04 (see `TEST-REPORT.md` & `docs/FYDP_FINALIZATION_TEST_REPORT.md`)

- Backend & ML Unit / Leakage / API / DB Migration Tests (`pytest -v`): **65 passed, 0 failed** (`backend/tests/test_api.py` 15, `backend/tests/test_api_upgrade.py` 5, `backend/tests/test_history_relation.py` 11, `tests/test_calibration_and_leakage.py` 6, `tests/test_explainability.py` 6, `tests/test_ml_pipeline.py` 9, `tests/test_relation_stress.py` 2, `tests/test_sample_loader.py` 4, `tests/test_ultimate_verification.py` 7).
- Frontend Unit & Navigation Tests (`npm --prefix frontend run test`): **13 passed, 0 failed** (`tests/branding.test.mjs` 6, `tests/formatConfidence.test.mjs` 4, `tests/navigation.test.mjs` 3 — `formatConfidencePct` `99.9%` cap & `<Link>` SPA navigation).
- Frontend Component Tests (`npx vitest run`): **47 passed, 0 failed** across 8 files (`i18nParity.test.js` 1, `highlightBanglaTokens.test.js` 5, `i18n.test.jsx` 6, `theme.test.jsx` 7, `ui.test.jsx` 13, `upgrades.test.jsx` 5, `bilingual.test.jsx` 4, `routing.test.jsx` 6).
- Live integration (`python -u scripts/run_integration_tests.py`, per `TEST-REPORT.md` — Windows run, not re-executed in this Linux verification):
  no-model mode `14` passed, real-model mode `31` passed (**45 total**, `--bypass-lock` safe alongside active `:5173`) — including
  headline-only, content-only, headline+content, real fake article,
  `GET /api/samples/status` (`2,000` Fake + `2,000` Real), alternating
  `Fake -> Real -> Fake -> Real` sample draws, separate DB `headline` &
  `content` + `details_json` persistence, and sample-to-`/api/analyze` round-trip.
- Frontend Static Analysis & Build: `oxlint` **0 errors, 0 warnings** (`44` files), `vite build` **passed** (`1.75s`, `0` chunk warnings).
- MCP Server (stdio smoke check): **passed** (5 tools, health ok, models `fake-real-v3-sigmoid` / `relation-paired-v2` loaded, metrics `0.9524` / ECE `0.0181`, sample article `real_like 0.793`, history round-trip).
- **Total: 184 passed, 0 failed** (65 pytest + 13 frontend JS unit/navigation + 45 live integration + 47 Vitest + 14 Playwright). Playwright E2E: **14 tests in `tests/e2e/`, 14 passed on Microsoft Edge (Windows)** per `TEST-REPORT.md` — count verified (14 `test()` calls in the specs); execution not re-run in this Linux environment (no Chromium/Edge here).

## Dataset Attribution & Citation

- **Dataset:** BanglaFakeNews2025 v3
- **Source:** Mendeley Data (https://data.mendeley.com/datasets/c6hf7g5f3t/3)
- **Official DOI:** `10.17632/c6hf7g5f3t.3`
- **License:** CC BY 4.0

Original dataset created by Samia Maliha and Md. Shahrukh Hossain (Bangladesh University of Professionals), supervised by Md. Musfique Anwar (Jahangirnagar University). BanglaNewsGuard uses only the unmodified Bangla Excel records and makes no claim of ownership over the dataset.

## AI Prediction Disclaimer

BanglaNewsGuard provides machine-learning-based predictions and analytical insights. These predictions do not independently verify the factual truth of a news article. Users should consult reliable sources before making important decisions based on news content.

---

**BanglaNewsGuard** · Version **v1.0** · **Designed & Developed by Md. Rafiul Karim**  
© 2026 Md. Rafiul Karim. All rights reserved.
