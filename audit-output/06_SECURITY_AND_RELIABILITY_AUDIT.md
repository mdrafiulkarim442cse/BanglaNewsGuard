# 06 — Security, Privacy, Reliability, Testing & Performance Audit

**Audit Date:** 2026-12-03  
**Hardware Benchmarked:** Windows 11, `12th Gen Intel(R) Core(TM) i5-1240P` (`12` cores / `16` threads), `7.68 GB` usable RAM, `Intel(R) UHD Graphics` (CPU-only, no CUDA GPU).

---

## 1. Security & Privacy Review (Safe Non-Destructive Audit)

| Area | Severity | Evidence & Observed Implementation | Risk & Concrete Remediation |
|---|---|---|---|
| **Transitive `starlette 0.41.3` CVEs (`14` OSV advisories)** | **High** (Public deploy) / **Low** (Localhost) | `fastapi==0.115.6` strictly pins `starlette<0.42.0,>=0.40.0`. Read-only `osv.dev` batch scan flagged **`7` GHSAs** + `7` PYSECs (`GHSA-86qp-5c8j-p5mr` Host header path poisoning, `GHSA-jp82-jpqv-5vv3`, `GHSA-2c2j-9gv5-cj73` multipart DoS, `GHSA-7f5h-v6xp-fcq8` Range DoS, `GHSA-82w8-qh3p-5jfq` form limit DoS, `GHSA-wqp7-x3pw-xc5r` Windows StaticFiles NTLM/SSRF, `GHSA-x746-7m8f-x49c` arbitrary HTTP method dispatch). *(Note: BanglaNewsGuard has no `StaticFiles` or `FileResponse` routes, reducing immediate exposure locally, though `GHSA-86qp-5c8j-p5mr` Host validation affects reverse-proxy scenarios.)* | Upgrade `fastapi` beyond `0.115.6` to pull patched `starlette>=1.10.0` (test alongside `pydantic` & `uvicorn`). |
| **Unauthenticated History Endpoints (`DELETE /api/history`)** | **High** (Public deploy) / **Low** (Single-user localhost) | `backend/app/api/routes.py` exposes `GET /api/history`, `GET /api/history/{id}`, `DELETE /api/history/{id}`, and `DELETE /api/history` (wipe all) with **zero auth or CSRF/session token**. | Fine for local personal tool (`127.0.0.1`), unsafe for shared multi-user web hosting. Add per-user token/auth or disable shared persistence before public launch. |
| **Volatile, Unbounded In-Memory Rate Limit Dict** | **Medium** | `AnalyzeRateLimitMiddleware` (`main.py` L41–69) stores `self._hits[client_ip]` in Python process memory with `per_minute=30`. Never prunes stale expired IPs and relies on `request.client.host` (no proxy awareness / resets per serverless worker). | Prune empty IP buckets periodically (`pop`), use Redis/edge rate limiting if hosted publicly. |
| **Unpinned `scipy` vs `scikit-learn 1.5.2`** | **Medium** | `ml/requirements.txt` pins `scikit-learn==1.5.2` (requires `scipy>=1.6.0` unbounded). `pytest` already logs `DeprecationWarning: L-BFGS-B 'disp' and 'iprint' deprecated and will be removed in SciPy 1.18.0`, while `scipy 1.18.1` is already live on PyPI. | Fresh `pip install` could install `scipy 1.18.1` and break training. Pin `scipy<1.18.0` alongside `scikit-learn==1.5.2`, or upgrade stack + retrain. |
| **SQLite Schema & Query Safety** | **Low (Good)** | SQLAlchemy ORM parameterized queries (`history.py`); `make_engine` & `init_db` check columns (`ALTER TABLE` uses static tuple constants only, zero user input). `frontend/src` uses zero `dangerouslySetInnerHTML`. | Safe against SQLi and React DOM XSS. |
| **API Input Validation & Error Leakage** | **Low (Good)** | `AnalyzeRequest` strips whitespace and enforces `headline <= 500`, `content <= 20000`, `limit <= 100`. Unhandled exceptions log `type(exc).__name__` without submitted text and return generic `Internal server error.` (`500`) or `503` without local file paths (`test_no_paths_or_secrets_in_error_responses` passed). | Maintain as-is. |
| **CORS & Secrets** | **Low (Good)** | `CORSMiddleware` explicitly lists `http://localhost:5173,http://127.0.0.1:5173` (no wildcard `*`, `allow_credentials=False`). Zero hardcoded API keys, tokens, or passwords found anywhere. | Configure `BNG_FRONTEND_ORIGIN` strictly for production domains. |
| **Local History / Privacy Logging** | **Info** | Submitted Bangla news text is saved cleanly into `backend/data/app.db` (`49,152` B, `7` rows) unless `BNG_HISTORY_ENABLED=0` is set. No external telemetry leaves localhost (`index.html` Google Fonts CSS is the only external request). | Keep privacy disclosure visible; consider self-hosting fonts for 100% air-gapped privacy. |
| **`pytest 8.3.4` (`2` OSV advisories)** | **Low (Dev-only)** | `GHSA-6w46-j5rx-g56g` (`pytest` tmpdir handling), `PYSEC-2026-1845`. Dev dependency only; does not ship in production API. | Bump `pytest` when updating Python toolchain. |
| **npm Dependencies (`npm audit --json`)** | **Info (Clean)** | **`0` vulnerabilities** across all `143` dependencies (`47 prod`, `96 dev`, `66 optional`). | No action required. |

---

## 2. Automated Testing & Coverage Audit (Executed Read-Only)

| Suite | Executed Command | Results Observed | Key Gaps & Findings |
|---|---|---|---|
| **Backend + ML `pytest`** | `.\.venv\Scripts\python.exe -m pytest -v` | **`48 / 48 PASSED`** (`25.20s`, `36` warnings) | Covers API routes (`14`), calibration/leakage (`6`), explainability/tokenization (`6`), ML pipeline (`9`), swapped-Real stress (`2`), sample loader (`4`), verification/SHA (`7`). |
| **Frontend Lint (`oxlint`)** | `npx.cmd --prefix frontend oxlint frontend/src` | **`0 warnings, 0 errors`** (`20` files, `176ms`) | Clean JSX/React static rules. |
| **Live Integration (`run_integration_tests.py`)** | `.\.venv\Scripts\python.exe -u scripts\run_integration_tests.py` | **`0 passed, 2 failed`** *(vite startup timeout in this run)* | **Real bug exposed:** Vite `8.4.0` (`vite:command-lock`) blocked spawning `:15173` because the user's dev server PID `19932` is active on `:5173`. Passing `--bypass-lock` fixes parallel test runs. *(Previously passed `44/44` when `:5173` was idle.)* |
| **Live Running Endpoints (`:8000` & `:5173`)** | Read-only Python `GET` probe | **`4 / 4` endpoints HTTP `200`** | Verified `/`, `/api/health`, `/api/model/metrics`, `/api/samples/status` via live Vite proxy. |
| **Frontend Unit/Component Tests** | Not present | **Missing (`0` files)** | No `vitest` / `@testing-library/react` unit tests exist inside `frontend/` (e.g., to catch `HistoryTable.jsx` showing `100%` or `Home.jsx` hard `<a href>` reload). |
| **Repo-Committed Browser E2E** | Not in repo `tests/` | **Gap** | Playwright E2E checks reside in external conversation scratch rather than `tests/` CI script. |

---

## 3. Performance, Memory & Bundle Footprint (Measured Live on i5-1240P / 7.68 GB RAM)

| Metric | Measured Value | Assessment for Current Hardware |
|---|---|---|
| **Process RSS (base Python)** | `134.45 MB` | Lightweight. |
| **Process RSS after loading BOTH production models** | **`160.57 MB`** (`+26.12 MB`) | Excellent for `7.68 GB` RAM (`~2%` of system RAM). |
| **Process RSS after loading all `4,000` dataset samples** | **`172.88 MB`** (`+12.31 MB`) | Negligible overhead; keeps `DatasetSampleLoader` O(1) instant in RAM. |
| **Model Cold-Load Time** (`fake_real_production` + `relation`) | **`428.25 ms`** | Fast cold startup under `0.5s`. |
| **Dataset `.xlsx` Cold-Load Time** (`4,000` rows stdlib XML) | **`842.58 ms`** | Acceptable; slightly faster if `.csv` or cached JSON/SQLite used. |
| **Dual-Model `predict_all` Latency** (`50` warm runs) | **Mean `65.34 ms` · p50 `60.11 ms` · p95 `88.43 ms`** | Real-time interactive speed (< 100 ms) on CPU without GPU! |
| **Disk Artifacts (`ml/artifacts/`)** | **`13.24 MB` total** (`4.35 MB` for the 2 active models) | Very compact, though duplicate aliases bloat deployment bundle unnecessarily. |
| **Frontend Bundle (`frontend/dist/assets/`)** | **`814.38 KB` total** (`Dashboard`: `369.30 KB` / Recharts, `index`: `308.73 KB`) | `Dashboard` chunk (`369.3 KB`) is large strictly because of Recharts (`PieChart` alone); all other route chunks are code-split (`0.3–22.9 KB`). |
