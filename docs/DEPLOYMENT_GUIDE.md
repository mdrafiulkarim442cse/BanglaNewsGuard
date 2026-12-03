# BanglaNewsGuard — Deployment Guide

Local execution is the required baseline for this project. The app is
designed to run fully offline on a student laptop (Windows 11 / Ubuntu,
8 GB RAM). This guide explains local deployment first, then the optional
free Vercel deployment — with its limitations stated honestly.

## 1. Local deployment (required, verified)

This is the local academic deployment verified end-to-end (see `TEST-REPORT.md` and `docs/FYDP_FINALIZATION_TEST_REPORT.md` for latest test counts, `oxlint`, and clean `vite build`).

### Requirements

- Python 3.12
- Node.js 20 or newer
- No GPU, no Docker, no paid API keys, no internet connection needed
  at run time (the app works fully offline once installed).

### Steps

See `docs/INSTALLATION_GUIDE.md` for the full step-by-step. In short:

```bash
# Backend (from the project root, in .venv)
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000

# Frontend (new terminal, from the project root)
npm run dev
```

- App: http://127.0.0.1:5173
- API docs: http://127.0.0.1:8000/docs

On Windows, double-click `start.bat` for a one-click start.

### Production build (local)

The frontend can be served as a static production build instead of the
dev server:

```bash
npm run build        # produces dist/
npm run preview      # serves dist/ at http://127.0.0.1:4173
```

The backend is the same in both cases (`uvicorn backend.app.main:app`).
No separate production server configuration is provided — this is an
undergraduate project, not a production service, and the local run is
the deliverable.

### Data and history

- Analysis history is stored in a local SQLite file (`backend/data/app.db`
  in the project folder, or the path in `BNG_DB_PATH`).
- History is personal to the machine it runs on. Deleting the file
  clears all history.
- The model artifacts (`ml/artifacts/`) are included in the release
  zip, so a fresh install does **not** need to retrain.

## 2. Optional: Vercel (free Hobby tier)

> **Status: not deployed.** No live Vercel URL exists for this project.
> The project is prepared for Vercel, but the deployment itself has
> not been completed or verified. Do not claim otherwise in any
> submission.

### What is prepared

- `vercel.json` — builds the React frontend.
- `api/index.py` — FastAPI ASGI entry point (no adapter needed).
- `api/requirements.txt` — slim serving-only dependencies (~215 MB,
  under Vercel's 500 MB Python limit; pandas/matplotlib excluded).
- `.vercelignore` — keeps heavy files out of the deployment.
- `.python-version` — 3.12.
- Backend config defaults SQLite to `/tmp` on Vercel, so **history is
  ephemeral there** (it disappears when the serverless function is
  recycled). Analysis itself still works; history does not persist.

### Why it is not deployed yet

The Vercel MCP (connector) deployment route is blocked: every
team-scoped call returns **403 "Not authorized … scope
room490s-projects"**. The team scope is not retained in the
Muse/Vercel OAuth grant — a known Vercel MCP issue also reported for
ChatGPT's Vercel connector. This is an authorization-scope problem,
not a problem with the project.

The account is on the **free Hobby plan** (`room490s-projects` is the
free personal team Vercel creates automatically for every Hobby
account). **No $20/month Pro charge is involved.** Pro is only needed
for adding team members or commercial use.

### How to deploy it (from your own Windows PC, free)

```powershell
npm i -g vercel
vercel login
cd banglanewsguard
vercel --prod
```

When asked, pick the `room490s-projects` scope. The CLI uses your own
login, so it does not hit the MCP scope bug.

### Free-tier limitations on Vercel

- Hobby tier: 100 GB bandwidth/month, serverless function execution
  limits, no persistent filesystem (history ephemeral, as above).
- The `ml/artifacts/` directory (`13.24 MB` across 8 files; `4.35 MB` for the 2 active production models) would be uploaded with the deployment unless filtered; cold start loads the production artifacts into memory.
- No database is provisioned — do not expect history to survive
  between visits.

## 3. What NOT to deploy

- Do not deploy the project with the dataset files publicly exposed.
  `data/raw/` is included in the release zip for reproducibility, but
  it should not be served by a web server.
- Do not enable live trading, payments, or user accounts — none exist
  in this project and none are needed.
