# BanglaNewsGuard

**Explainable fake-news detection for Bangla — DIU CSE Final Year Design Project**

BanglaNewsGuard checks whether a Bangla news article is likely real or fake, and whether its headline matches its content. Every prediction comes with word-level explanations — and a clear disclaimer: the model analyses language patterns, it does not verify facts.

Designed & Developed by **Md. Rafiul Karim** · Department of CSE, Daffodil International University · © 2026 Md. Rafiul Karim

> **Latest release: v1.0.0 (4 December 2026).** Runs locally on Windows (CPU only). **Live demo: [banglanewsguard.vercel.app](https://banglanewsguard.vercel.app)** (Vercel, free Hobby; history does not persist between visits — see Limitations).

## What it does

- **Fake / Real classification** — a Bangla article is scored as fake-like or real-like, with a calibrated confidence score.
- **Headline–content check** — the headline is judged **Related**, **Possibly Unrelated**, or **Insufficient Evidence** against the article body.
- **Explanations** — the words that pushed each prediction, plus uncertainty warnings when confidence is low, the text is very short, or much of it is out of vocabulary.
- **Dataset samples** — load real examples straight from the original datasets, one click at a time, with the ground truth shown.
- **History & statistics** — past analyses are stored in a local SQLite file on your own machine, and can be deleted at any time.

The system never labels anything "VERIFIED TRUE" or "PROVEN FAKE". Every result carries the notice: *"This result is an automated model prediction, not independent verification of the news claim."*

## Results at a glance

| | Result | Notes |
|---|---|---|
| **Module A — Fake / Real** | **95.24% accuracy** | Calibrated model (`fake-real-v3-sigmoid`), n = 798, ECE 0.0181 |
| **Module B — Headline–Content** | **98.62% accuracy** | Macro-F1 97.04%, n = 798 |
| **Tests** | **184 passed, 0 failed** | 65 pytest + 13 JS + 47 Vitest + 45 integration + 14 Playwright |
| **Dataset** | **3,987 rows** | BanglaFakeNews2025 v3 (2,000 Real / 2,000 Fake before dedup), CC BY 4.0 |

**Honest limitation:** these headline numbers measure same-publisher performance. On unseen publishers (source-grouped split, n = 2,036) Module A falls to **30.70%** — the dataset's publishers almost perfectly predict the label. See [Limitations](#limitations) and [`docs/MODEL_EVALUATION.md`](docs/MODEL_EVALUATION.md).

## Quick start (Windows)

**You need:** Python 3.12 and Node.js 20 or newer.

1. **Download the [latest release](https://github.com/mdrafiulkarim442cse/BanglaNewsGuard/releases/latest)** and extract the ZIP.
2. **Open the folder the ZIP creates** (`BanglaNewsGuard-1.0.0`) — the commands below run from inside that folder.
3. **Set up** (creates `.venv`, installs Python and Node packages):
   ```powershell
   npm.cmd run setup
   ```
4. **Run** (starts the backend and the frontend together — or just double-click `start.bat`):
   ```powershell
   npm.cmd run dev
   ```
5. **Open http://127.0.0.1:5173** in your browser. API docs: http://127.0.0.1:8000/docs

If PowerShell blocks `npm` scripts, the `npm.cmd` form above already avoids the problem. Prefer separate terminals?

```bash
# Backend (from the project root, in .venv)
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000

# Frontend (new terminal, from the frontend folder)
npm --prefix frontend run dev
```

Full setup guide: [`docs/INSTALLATION_GUIDE.md`](docs/INSTALLATION_GUIDE.md) · Using the app: [`docs/USER_MANUAL.md`](docs/USER_MANUAL.md) · Problems: [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md)

## How to use

1. Paste a Bangla **headline** and **article** on the Analyzer page, or press **Load Sample** to try a real dataset example.
2. Press **Analyze**. You get a Fake/Real score, a headline–content verdict, the explanation, and any uncertainty warning.
3. Open **History** to revisit or delete past analyses; **Dashboard** shows overall statistics.

The interface is Bangla-first with an English toggle, and has a dark/light mode switch (saved in your browser). Page titles stay in English in both languages, by project policy.

## Project structure

```
BanglaNewsGuard-1.0.0/
├── frontend/            React 19 + Vite + Tailwind v4
│                        Home, Analyzer, Result, Methodology, Limitations,
│                        References, Dashboard, History, About, Settings
├── backend/app/         FastAPI + Pydantic + SQLite history
├── ml/                  Audit, experiments, explainability
│   ├── artifacts/       Trained models + metadata
│   └── reports/         Evaluation JSONs, EXPERIMENTS.md
├── data/raw/            BanglaFakeNews2025 v3 (originals, never modified)
├── docs/                Guides, results, figures, screenshots,
│                        title-defense/ and final-defense/
├── scripts/             Test runner, Windows .bat/.ps1 helpers
├── api/                 Vercel serverless entry (prepared, not deployed)
├── mcp_server.py        MCP server for Claude Desktop / VS Code
└── start.bat            One-click Windows start
```

## How it works

- **Module A (Fake/Real):** word (1–2g) + character TF-IDF with Logistic Regression (`C = 3.0`), Platt-calibrated (sigmoid, cv = 5) on a strictly disjoint 3-way split, with LSA semantic features. Full method: [`docs/ML_METHODOLOGY.md`](docs/ML_METHODOLOGY.md).
- **Module B (Headline–Content):** separate Headline TF-IDF + Content TF-IDF + Bangla-stemmed similarity features, balanced Logistic Regression, with a 3-way triage that never overwrites the model's own prediction.
- **Explainability:** word-level contributions from the model coefficients, bilingual summaries, and validation-tuned uncertainty rules (low confidence, short text, non-Bangla script, high out-of-vocabulary rate).
- **Evaluation:** random, source-grouped and time-based splits — including the grouped-split drop reported honestly above. Full numbers: [`docs/MODEL_EVALUATION.md`](docs/MODEL_EVALUATION.md).

Retrain and regenerate figures (dataset already present):

```bash
python -m ml.audit_dataset   # dataset audit + CSV statistics
python -m ml.experiments     # retrains all models + rewrites evaluation reports
python -m ml.generate_charts # regenerates docs/figures/*
```

## API

Base URL: `http://127.0.0.1:8000` — interactive docs at `/docs`.

| Method & path | What it does |
|---|---|
| `GET /api/health` | Server + model status (degraded if a model is missing) |
| `GET /api/model/metrics` | Accuracy, ECE, Brier and model versions |
| `POST /api/analyze` | Full analysis: both models + explanations + uncertainty (201) |
| `POST /api/relation` | Headline–content check on its own |
| `GET /api/history` | Past analyses (paged) |
| `GET /api/history/{id}` · `DELETE /api/history/{id}` | One record: read / delete |
| `DELETE /api/history` | Clear all history |
| `GET /api/statistics` | Totals and score distribution |
| `GET /api/samples/random` · `POST /api/samples/next` | Dataset samples (alternating Fake/Real) |

Input limits: headline 500 chars, content 20,000 chars. Empty input → 422; missing model → 503 (never a fabricated prediction). Rate limit: 30 analyses/min/IP → 429. Full reference: [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md).

**History & privacy:** analyses live only in the local SQLite file on your machine — nothing is uploaded. Set `BNG_HISTORY_ENABLED=0` to store nothing at all.

**MCP server:** `mcp_server.py` exposes the same models to Claude Desktop / VS Code as 5 tools (`analyze_news`, `get_model_metrics`, `get_health`, `get_history`, `get_statistics`). Setup: [`mcp/README.md`](mcp/README.md) — or double-click `setup_mcp.bat` on Windows.

## Tests

Verified 4 December 2026 — **184 passed, 0 failed** (see [`TEST-REPORT.md`](TEST-REPORT.md)):

- **65 pytest** — backend, ML, leakage, API, DB migration
- **13 frontend JS tests** (`node --test`) — branding, confidence formatting, navigation
- **47 Vitest** — components, i18n, theme, routing
- **45 live integration** — no-model and real-model runs against the running app
- **14 Playwright E2E** — on Microsoft Edge (Windows); test count verified, run as reported in `TEST-REPORT.md`

Build: `vite build` passes; `oxlint` 0 errors / 0 warnings.

## Documentation

- **Guides:** [Installation](docs/INSTALLATION_GUIDE.md) · [User manual](docs/USER_MANUAL.md) · [Troubleshooting](docs/TROUBLESHOOTING.md) · [Deployment](docs/DEPLOYMENT_GUIDE.md) · [API reference](docs/API_DOCUMENTATION.md)
- **ML & evaluation:** [Methodology](docs/ML_METHODOLOGY.md) · [Model evaluation](docs/MODEL_EVALUATION.md) · [Dataset limitations](docs/DATASET_LIMITATIONS.md) · [Test report](docs/TEST-REPORT.md) · [V1 handover](docs/V1_HANDOVER.md)
- **Design:** [System architecture](docs/SYSTEM_ARCHITECTURE.md) · [Design](docs/DESIGN.md) · [Components](docs/COMPONENTS.md)
- **Thesis & defence:** [Title defence](docs/title-defense/) · [Final defence](docs/final-defense/) · [Final project report](docs/final-defense/FINAL_PROJECT_REPORT.md)

## Limitations

- **Publisher generalisation is poor** — grouped-split accuracy 30.70% (see table above). The models recognise publishers' writing styles as much as they recognise fake news.
- **Length bias** — Real articles are much longer than Fake ones (median ~253 vs ~53 words), and the models can lean on that.
- **Satire and long Fake articles** are the hardest errors.
- **Live demo** — [banglanewsguard.vercel.app](https://banglanewsguard.vercel.app) (Vercel, free Hobby; Large Functions enabled so the Python bundle fits). History is ephemeral on serverless hosting — a page reload clears it. Deployment guide: [`docs/DEPLOYMENT_GUIDE.md`](docs/DEPLOYMENT_GUIDE.md).

## Dataset attribution & citation

- **Dataset:** BanglaFakeNews2025 v3 — Mendeley Data, https://data.mendeley.com/datasets/c6hf7g5f3t/3
- **DOI:** `10.17632/c6hf7g5f3t.3` · **License:** CC BY 4.0

Original dataset created by Samia Maliha and Md. Shahrukh Hossain (Bangladesh University of Professionals), supervised by Md. Musfique Anwar (Jahangirnagar University). BanglaNewsGuard uses only the unmodified Bangla records and makes no claim of ownership over the dataset.

## AI prediction disclaimer

BanglaNewsGuard provides machine-learning-based predictions and analytical insights. These predictions do not independently verify the factual truth of a news article. Consult reliable sources before making important decisions based on news content.

---

**BanglaNewsGuard** · Version **v1.0.0** · **Designed & Developed by Md. Rafiul Karim**
© 2026 Md. Rafiul Karim. All rights reserved. (Applies to original project code, design and documentation; third-party libraries and datasets remain under their respective licenses.)
