# 07 — Production & Cloud Deployment Readiness Audit

**Audit Date:** 2026-12-03  
**Current Deployment Status:** Running locally (`http://127.0.0.1:5173` + `http://127.0.0.1:8000`); **not deployed** to Vercel or any cloud host.

---

## 1. Local Deployment Readiness (Windows 11 / Ubuntu Student Laptop)
- **Status:** **READY (Verified Working Baseline)**
- **Startup UX:** One-click `start.bat` and cross-platform `npm.cmd run setup` / `npm.cmd run dev` (`scripts/cli.mjs`) cleanly manage `.venv`, install `ml/requirements.txt` + `backend/requirements.txt`, start uvicorn on `:8000`, poll `/api/health`, and start Vite `:5173`.
- **Risk Found for Fresh Installs:** Unpinned `scipy` in `ml/requirements.txt` alongside `scikit-learn==1.5.2` risks pulling `scipy 1.18.1` from PyPI, where `scipy.optimize.minimize(L-BFGS-B)` deprecated `disp`/`iprint` options break `scikit-learn 1.5.2` model training if rebuilt cleanly. Pre-built `.joblib` artifacts mitigate this for inference-only users unless retraining runs.

---

## 2. Vercel Serverless Deployment Audit (`vercel.json`, `api/index.py`, `.vercelignore`)

| Component | Configuration Inspected | Verdict & Concrete Deployment Blockers |
|---|---|---|
| **Vercel Static SPA Routing (`vercel.json`)** | `{"buildCommand": "cd frontend && npm install && npm run build", "outputDirectory": "frontend/dist"}` | **BLOCKER (High):** **Missing `rewrites` fallback to `/index.html`!** Direct visits or browser refreshes on `/analyze`, `/methodology`, `/about`, or `/result/1` on Vercel CDN return **`404 NOT_FOUND`**. |
| **Dataset Sample Loader vs. `.vercelignore`** | `.vercelignore` excludes `data/` (`data/raw/*.xlsx`); `api/index.py` runs `DatasetSampleLoader.load()` at lifespan startup | **BLOCKER (High):** Because `data/` is omitted from Vercel deployments, `DatasetSampleLoader` loads **`0` articles** on Vercel. Clicking `/api/samples/next` or `Load Sample` fails with **`404` / `"No sample records are available"`** cleanly, breaking the Try Demo showcase on cloud deploy. |
| **SQLite History Persistence (`backend/app/config.py`)** | When `VERCEL=1`, `DEFAULT_DB_PATH` switches to `/tmp/banglanewsguard.db` | **Limitation (Documented):** History resets silently on every serverless cold start / instance rotation (`Dashboard` shows `0`, `View` links in shared URLs fail). |
| **Serverless Bundle Size (`ml/artifacts/` & `requirements.txt`)** | `.vercelignore` does **NOT** ignore `ml/artifacts/` (`13.24 MB`, 8 files) or `backend/ml/reports/`. Serving deps omit `pandas`/`matplotlib`/`openpyxl` (`~200+ MB` with `scikit-learn` + `scipy` + `numpy`). | **Moderate Risk:** Bundles **all 8 `.joblib` artifacts (`13.24 MB`)** even though Vercel inference only uses 2 (`4.35 MB`), plus risks hitting Vercel's strict serverless unzipped bundle limit (`250–500 MB`) if `scipy`/`scikit-learn` wheels grow. |
| **Authentication & Rate Limiting on Public Internet** | `AnalyzeRateLimitMiddleware` (`main.py`) uses per-process RAM dict; `DELETE /api/history` has zero auth | **Risk:** Anyone visiting a public Vercel URL can trigger `POST /api/analyze` across serverless instances bypassing single-process rate limits, read others' ephemeral `/tmp` submissions on shared warm containers, or delete history freely. |
| **Security Headers & `starlette 0.41.3`** | `fastapi==0.115.6` locks `starlette<0.42.0` (`14` OSV advisories, including Host header spoofing `GHSA-86qp-5c8j-p5mr`); no `TrustedHostMiddleware` or `X-Frame-Options` / `CSP` headers | **High Risk for Public Hosting:** Public cloud exposure should upgrade `fastapi`/`starlette`, strip unneeded endpoints/docs if public, and add security headers. |

---

## 3. Summary Verdict
- **For Undergraduate Local Thesis Defense (`localhost`):** **Production-ready and reliable**, provided fresh setup pins `scipy<1.18.0`.
- **For Public Cloud Deployment (Vercel / Render / VPS):** **Not ready as-is** until adding Vercel SPA `rewrites`, handling `data/` sample availability (either excluding demo or keeping lightweight sanitized JSON sample pool), migrating history off ephemeral `/tmp` SQLite (e.g. client `localStorage` or external Postgres/Turso), removing unused `.joblib` artifacts from serverless bundles, and upgrading `fastapi`/`starlette`.
