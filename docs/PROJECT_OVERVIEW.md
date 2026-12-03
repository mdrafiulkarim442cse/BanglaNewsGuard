# BanglaNewsGuard — Project Overview (`docs/PROJECT_OVERVIEW.md`)

**Baseline:** v0.2.0-upgrade (commit `2d28c2c`, tag `v0.2.0-upgrade`), 2026-12-03.
**Status of this document:** describes the shipped implementation as it is,
not the v1.0 target. The application version strings still say **0.2.0**
(`backend/app/main.py`, root `package.json`; frontend `package.json` says
`0.0.0` — never set). The v1.0 identity (version string, developer credit,
copyright line) has not been applied yet.

**Sources:** `README.md`, `docs/REFERENCE_PROJECT_AUDIT.md`,
`docs/V1_GAP_ANALYSIS.md`, `docs/DATASET_AUDIT.md`, `docs/MODEL_EVALUATION.md`,
`docs/final-defense/FINAL_PROJECT_REPORT.md` (Ch. 1),
`docs/title-defense/OBJECTIVES_AND_SCOPE.md`,
`backend/app/main.py`, `frontend/src/App.jsx`, `ml/artifacts/*.metadata.json`.

---

## 1. What the project is

**BanglaNewsGuard** is a local-first web application that screens Bangla
news text for two kinds of misinformation, explains its reasoning in Bangla
and English, and warns the user when a prediction is uncertain. It is a
**DIU CSE Final Year Design Project** (student Md. Rafiul Karim, ID
241-15-442, Batch 66, per `docs/final-defense/FINAL_PROJECT_REPORT.md`),
built for the Batch-66 Title Phase Evaluation (8–14 December 2026).

It is **not** a fact-checker. Every prediction carries the disclaimer
*"This is an automated ML prediction, not independent fact verification."*
and `requires_verification: true`. The system detects statistical text
patterns learned from a labelled dataset; it cannot verify a claim against
the real world.

## 2. Who it is for

- **Ordinary Bangla readers** who want a fast, local screen of a suspicious
  headline + article before sharing it.
- **The FYDP examiners / supervisor**, who need a reproducible, honestly
  evaluated student system: audited data, calibrated models, grouped
  evaluation, and documented limitations.
- **Future maintainers** of the project (the docs in `docs/` are written so
  the next developer can reproduce the training and evaluation from the
  files in the tree).

## 3. The two analysis modules

| Module | Question it answers | Model (production) | Headline result (random split, n = 798) |
|---|---|---|---|
| **A — Fake/Real** | Does this article read like real or fake news? | Word TF-IDF (1–2g, 20,000 features) + Logistic Regression (C = 3.0), Platt-sigmoid calibrated — artifact `fake_real_production.joblib`, version `fake-real-v3-sigmoid` | Accuracy **95.24%**, Macro-F1 95.24%, ECE **0.0181**, Brier 0.0364, LogLoss 0.1276 (`ml/reports/calibration_report.json`) |
| **B — Headline–Content relation** | Does the headline match the article body? | Paired TF-IDF (headline 8,000 + content 16,000 features) + 6 pairwise similarity features + balanced LogReg (C = 2.0) — artifact `relation.joblib`, version `relation-paired-v2` | Accuracy **98.62%**, Macro-F1 97.04%, balanced accuracy 97.23% (`ml/reports/relation_evaluation.json`) |

Both modules run on every analysis (`POST /api/analyze`). There is **no
standalone relation-only endpoint** and no standalone Fake/Real-only
endpoint — relation is only available inside the combined response.

Supporting capabilities (all shipped):

- **Explainability (Module C):** coefficient-based influential words
  (`top_features` with contribution + direction) for both models, plus
  bilingual explanation summaries (`explanation_summary_en` /
  `explanation_summary_bn`). The UI states that influential words are not
  factual evidence.
- **Uncertainty (Module D):** statuses *Normal prediction / Low Confidence /
  Insufficient Text / High OOV / Language Mismatch*, triggered by
  confidence < 0.55, < 25 words, OOV rate > 0.50, or non-Bangla dominance
  (`ml/reports/calibration_thresholds.json`). Uncertain results are never
  converted into confirmed labels — display wording stays "সম্ভাব্য…"
  ("likely…").
- **Mismatch guard:** a lexical-overlap warning (threshold 0.42, selected
  on validation) with matched/missing terms and digits. It **never
  overwrites** the Module B model prediction; the 3-way triage
  (*Related / Possibly Unrelated / Insufficient Evidence*) is merged
  alongside it, with `relation_model_prediction` kept separately.
- **History:** every analysis is saved to a local SQLite database and can
  be listed, viewed, deleted one-by-one, or cleared entirely.
- **Dataset samples:** one-click real Fake ↔ Real examples loaded verbatim
  from the original dataset files, alternating without repetition.
- **MCP server:** `mcp_server.py` (FastMCP) exposes `analyze_news`,
  `get_model_metrics`, `get_health`, `get_history`, `get_statistics` for
  MCP clients. Extra beyond the original brief; tested end-to-end over
  stdio (see `mcp/README.md`).

## 4. Architecture at a glance

```
User ──► React 19 + Vite + Tailwind frontend (http://localhost:5173)
              │  REST /api (JSON)
              ▼
         FastAPI backend (http://127.0.0.1:8000)
              ├── Predictor: ml/predict_v2.py ──► joblib artifacts (ml/artifacts/)
              ├── History service ──► SQLite (backend/data/app.db)
              └── Sample loader ──► data/raw/*.xlsx (read-only)
```

- **Frontend:** React 19, Vite 8, Tailwind v4, React Router 7. 9 pages
  (`/`, `/analyze`, `/result/:id`, `/methodology`, `/limitations`,
  `/references`, `/dashboard`, `/history`, `/about`) + 404. Bangla-first
  with an English toggle (persisted in `localStorage` key `bng-lang`).
  **No dark mode exists** (0 `dark:` classes in `frontend/src`) and
  **no Settings page**.
- **Backend:** FastAPI + SQLAlchemy + SQLite, one table (`analyses`).
  Endpoints: `GET /api/health`, `GET /api/model/metrics`,
  `POST /api/analyze` (201), `GET/DELETE /api/history[/…]`,
  `GET /api/statistics`, `GET /api/samples/*`, `POST /api/samples/next`.
  Full details in `docs/API_DOCUMENTATION.md` and
  `docs/SYSTEM_ARCHITECTURE.md`.
- **ML:** scikit-learn 1.5.2 pipelines only — no torch, no GPU, no paid
  APIs. Training/evaluation in `ml/experiments.py`, `ml/features.py`,
  `ml/preprocess.py`, `ml/explain.py`, `ml/predict_v2.py`; reports in
  `ml/reports/*.json`; 8 artifacts in `ml/artifacts/` with
  `.metadata.json` (SHA-256, hyperparameters, metrics, seed 42).
- **Deployment:** local-first. `start.bat` double-click startup on
  Windows 11; `scripts/run-backend.bat/.ps1`, `run-frontend.bat/.ps1`.
  Vercel is **prepared but not deployed** (`vercel.json`, `api/index.py`;
  no live URL). On Vercel the SQLite file lives in `/tmp` and history is
  therefore ephemeral.

## 5. Dataset

BanglaFakeNews2025 v3 (Mendeley Data, DOI `10.17632/c6hf7g5f3t.3`,
CC BY 4.0): 4,000 articles (2,000 Real + 2,000 Fake) across 22 canonical
domains, deduplicated to **3,987 rows** for training. Full audit:
`docs/DATASET_AUDIT.md`; column dictionary: `docs/DATA_DICTIONARY.md`.

## 6. Key results (the honest one-paragraph version)

On a random stratified holdout the production models look strong
(Module A 95.24%, Module B 98.62%). On grouped splits that hold out whole
publishers, Module A collapses — source-grouped accuracy **29.17%**,
22-domain Leave-One-Publisher-Out pooled accuracy **50.01%** — because the
dataset is almost perfectly confounded by publisher (Cramér's V 0.9862:
Facebook Page and Earki.com supply 97.9% of all Fake articles and 0 Real
articles). Time-based accuracy is 87.41% (uncalibrated) / 98.45%
(calibrated). A length-only diagnostic reaches 82.96%, so article length
is a real signal the models lean on. All of this is published in
`docs/MODEL_EVALUATION.md`, `docs/PROJECT_LIMITATIONS.md`, and on the
Methodology and Limitations pages — not hidden.

## 7. Tech stack

| Layer | Technology (pinned versions where the tree pins them) |
|---|---|
| ML | Python 3.11/3.12, scikit-learn 1.5.2, pandas 2.2.3, numpy 1.26.4, joblib 1.4.2, openpyxl 3.1.5, matplotlib 3.9.2, pytest 8.3.4 (`ml/requirements.txt`, exact pins) |
| Backend | FastAPI 0.115.6, uvicorn[standard] 0.34.0, SQLAlchemy 2.0.36, httpx 0.28.1 (`backend/requirements.txt`, exact pins) |
| Frontend | React 19.3.1, react-router-dom 7.18.7, recharts 3.11.3, Vite 8.4.0, Tailwind CSS 4.3.5 (`frontend/package.json`, caret ranges + `package-lock.json`) |
| Database | SQLite via SQLAlchemy (local file; no server, no auth) |
| Target machine | Windows 11, Intel i5-1240P-class CPU, 8 GB RAM, no GPU required |

## 8. How to run it

Prerequisites: Python 3.11/3.12 and Node.js (see
`docs/INSTALLATION_GUIDE.md` for the full guide).

```powershell
# Option A — double-click (Windows 11): start.bat
#   creates .venv, installs dependencies, starts both servers.

# Option B — manual, from the project root:
# Backend (port 8000):
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
# Frontend (port 5173):
cd frontend; npm install; npm run dev
```

Then open `http://localhost:5173`. If no model file is present, the
backend still starts but `/api/health` reports `"degraded"` /
`model_loaded: false` and `/api/analyze` returns **503** — it never
fabricates a prediction. Train with `python -m ml.experiments` (needs the
dataset in `data/raw/`).

Useful commands (see `scripts/cli.mjs` and `package.json` scripts):

| Command | What it does |
|---|---|
| `npm test` | Runs the pytest suite (note: `scripts/cli.mjs` lists 6 of the 7 pytest files — it omits `tests/test_calibration_and_leakage.py`, so it runs 42 pytest tests, not 47; see `docs/V1_GAP_ANALYSIS.md` §21) |
| `pytest` (from root) | Full pytest suite — 47 test functions across 7 files |
| `cd frontend; npm run build` | Production build (`vite build`) |
| `cd frontend; npm run lint` | `oxlint` |

## 9. Verification status (as reported, not re-run here)

- **pytest:** 47 test functions across 7 files (counted in the files;
  reported passing in `docs/TEST-REPORT.md`).
- **Live integration:** 44 tests claimed (`tests/integration_live.py` +
  `scripts/run_integration_tests.py`).
- **Playwright E2E:** 27/27 claimed in `docs/TEST-REPORT.md` but
  **UNVERIFIED — no Playwright files, config, or dependency exist in the
  tree**, so that claim cannot be reproduced from the repo as-is
  (`docs/REFERENCE_PROJECT_AUDIT.md` §7, `docs/V1_GAP_ANALYSIS.md` §21).
- **Frontend tests:** none exist (no test framework, no `*.test.*` files).
- **Live deployment:** none (Vercel prepared, not deployed).
- **Human-verified external evaluation:** none exists in the tree.
- **BanglaBERT / transformer results:** none exist; only the Colab
  experiment script `ml/colab_banglabert_experiment.py` (not run locally).

## 10. Known limitations (summary)

1. **Publisher confounding** — random-split accuracy does not generalise
   to unseen publishers (29.17% grouped, 50.01% LOGO).
2. **Length bias** — Real articles are far longer than Fake ones
   (median 253 vs 53 words); length alone scores 82.96%.
3. **Satire concentration** — 527/536 Unrelated headlines are Earki.com
   satire; Module B's within-Fake domain-grouped accuracy is 2.23%.
4. **No fact verification** — the system screens text patterns only.
5. **Local single-user only** — no auth, no cloud multi-user, no dark
   mode, no Settings page, no standalone relation endpoint.
6. **History defect (baseline state)** — the stored `content` column
   contains headline + content concatenated (see `docs/DATABASE_DESIGN.md`).

Full detail: `docs/SCOPE_AND_LIMITATIONS.md`,
`docs/PROJECT_LIMITATIONS.md`, `docs/DATASET_LIMITATIONS.md`,
`docs/ERROR_ANALYSIS.md`.

## 11. Where to read next

| Question | Document |
|---|---|
| What are the objectives? | `docs/OBJECTIVES.md` |
| What is in/out of scope? | `docs/SCOPE_AND_LIMITATIONS.md` |
| How is it built? (with diagrams) | `docs/SYSTEM_ARCHITECTURE.md` |
| How is history stored? | `docs/DATABASE_DESIGN.md` |
| What do the columns mean? | `docs/DATA_DICTIONARY.md` |
| How were the models trained/evaluated? | `docs/ML_METHODOLOGY.md`, `docs/MODEL_EVALUATION.md` |
| Where does it fail? | `docs/ERROR_ANALYSIS.md` |
| Is it secure / private? | `docs/SECURITY_AND_PRIVACY.md` |
| What comes next? | `docs/FUTURE_WORK.md` |
| How does the thesis map to the report? | `docs/THESIS_CHAPTER_MAPPING.md` |
| How do I install / use / call it? | `docs/INSTALLATION_GUIDE.md`, `docs/USER_MANUAL.md`, `docs/API_DOCUMENTATION.md` |
