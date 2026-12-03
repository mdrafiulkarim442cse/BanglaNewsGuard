# 02 — Version and Technology Stack Audit

**Audit Date:** 2026-12-03  
**Host Environment Observed:** Windows 11 (`Windows-11-10.0.26300-SP0`), `12th Gen Intel(R) Core(TM) i5-1240P` (`12` cores / `16` threads), `7.68 GB` usable RAM, Intel(R) UHD Graphics.  
**Official Sources Queried (Read-Only):** PyPI JSON API (`pypi.org/pypi/<pkg>/json`), npm registry (`registry.npmjs.org/<pkg>`), `nodejs.org/dist/index.json`, `endoflife.date/api/python.json`, and `sqlite.org/changes.html`.  
**Agent/IDE Environment Info Available:** `ANTIGRAVITY_LS_VERSION=hub-2.37.0` (only version identifier exposed in legitimate process environment variables; IDE GUI build version not exposed in env).

---

## 1. Core Runtimes & Toolchains

| Technology | Installed | Declared / Config | Latest Stable (2026-12-03) | Latest Release Date | Status | Compatibility Risks & Recommended Action |
|---|---|---|---|---|---|---|
| **Python** | `3.12.10` | `.python-version`: `3.12` | `3.12.16` (3.12 branch) / `3.15.2` (newest line) | `2026-10-25` | **Patch-behind** (3.12 supported until `2028-10-31`) | Upgrading minor Python to `3.13+`/`3.15` risks binary wheel & pickle issues with `numpy 1.26.4` / `scikit-learn 1.5.2`. Stay on `3.12.x` (`3.12.16` patch safe). |
| **Node.js** | `v24.22.1` | `DEPLOYMENT_GUIDE`: `>= 20` | `v24.23.0` (Krypton LTS) / `v26.14.0` (Lithium LTS) | `2026-11-30` | **Slightly Outdated** (1 patch behind on v24 LTS) | Keep on v24 LTS or migrate to v26 LTS only after checking native Vite 8 toolchain; current `v24.22.1` runs cleanly. |
| **npm** | `12.0.2` | — | `12.2.3` (`latest`) | `2026-11-18` | **Slightly Outdated** | Patch-safe update; low urgency. |
| **SQLite** | `3.49.1` (Python stdlib) | Unpinned (runtime sqlite3) | `3.54.1` | `2026-10-16` | **Outdated** (bundled with Python binary) | Upgraded automatically with Python `3.12.16` rebuilds; low risk for local single-user storage. |

---

## 2. Python Backend, ML & Testing Dependencies

*(No Python `requirements.lock` / `uv.lock` / `poetry.lock` file exists in the repository; declared versions come from `requirements.txt`, `api/requirements.txt`, `backend/requirements.txt`, and `ml/requirements.txt`.)*

| Package | Installed (`.venv`) | Declared (`requirements*.txt`) | Lockfile | Latest Stable (PyPI, 2026-12-03) | Release Date | Update Status | Compatibility Risks & Recommended Action |
|---|---|---|---|---|---|---|---|
| **fastapi** | `0.115.6` | `==0.115.6` | None | `0.165.0` | `2026-11-18` | **Outdated** (Security & feature lag) | Pinned `0.115.6` locks **`starlette<0.42.0`**, preventing Starlette CVE fixes. Upgrade FastAPI + Starlette in coordinated backend bump and re-test ASGI/Vercel routes. |
| **starlette** | `0.41.3` | Transitive (`<0.42.0,>=0.40.0`) | None | `1.10.0` | `2026-10-24` | **Outdated (14 OSV advisories)** | Cannot upgrade cleanly while `fastapi==0.115.6` is pinned. Must upgrade `fastapi` first. |
| **uvicorn** | `0.34.0` | `[standard]==0.34.0` | None | `0.55.0` | `2026-11-28` | **Outdated** | Low-risk minor/major upgrades (`lifespan` API unchanged). Test Windows reload/process termination if bumped. |
| **pydantic** | `2.14.4` | Undeclared directly (transitive) | None | `2.14.4` | `2026-11-19` | **Current** | **Issue:** Direct schema dependency (`BaseModel`, `field_validator`, `model_validator` in `schemas.py`) is missing from explicit `backend/requirements.txt` / `api/requirements.txt`. Pin explicitly. |
| **SQLAlchemy** | `2.0.36` | `==2.0.36` | None | `2.1.9` | `2026-11-16` | **Outdated** | SQLAlchemy `2.1.x` may alter dialects/typing deprecations; stay on latest `2.0.x` patch or test migration explicitly. |
| **httpx** | `0.28.1` | `==0.28.1` (`backend`) | None | `0.29.0` | `2026-11-26` | **Slightly Outdated** | Minor patch for Starlette `TestClient` compatibility. Safe after FastAPI bump. |
| **scikit-learn** | `1.5.2` | `==1.5.2` (`root/api/ml`) | None | `1.9.1` | `2026-09-10` | **Outdated** (**CRITICAL PICKLE LOCK**) | **CRITICAL COMPATIBILITY RISK:** All 8 serialized `.joblib` models store `scikit-learn 1.5.2` internal structs. Upgrading `scikit-learn` without full retraining breaks `.joblib` unpickling/predictions. ALSO: **`scikit-learn 1.5.2` declares unbounded `scipy>=1.6.0`**. |
| **scipy** | `1.17.1` | **Undeclared** (transitive) | None | `1.18.1` | `2026-08-21` | **Outdated — HIGH BREAKAGE RISK** | **Observed Warning:** `pytest` emits `DeprecationWarning: L-BFGS-B 'disp' and 'iprint' deprecated and will be removed in SciPy 1.18.0`. Because `scipy` is unpinned and `1.18.1` is live on PyPI, a **fresh `npm run setup` install today can pull `scipy 1.18.1` alongside `scikit-learn 1.5.2` and break training**. Pin `scipy<1.18.0` or upgrade+retrain `scikit-learn`. |
| **numpy** | `1.26.4` | `==1.26.4` (`root/api/ml`) | None | `2.5.5` | `2026-11-15` | **Outdated (Major 2.x behind)** | **HIGH COMPATIBILITY RISK:** Moving NumPy `1.x -> 2.x` breaks binary ABIs & pickle compatibility for `scikit-learn 1.5.2` / `pandas 2.2.3`. Keep `1.26.4` unless upgrading the full ML stack and retraining. |
| **pandas** | `2.2.3` | `==2.2.3` (`ml`) | None | `3.1.2` | `2026-11-30` | **Outdated (Major 3.x behind)** | Pandas `3.0` brings Copy-on-Write defaults and dtype changes; stay on `2.2.3` unless auditing all `ml/experiments.py` dataframe ops. |
| **joblib** | `1.4.2` | `==1.4.2` (`root/api/ml`) | None | `1.6.0` | `2026-08-31` | **Outdated** | Low risk minor bump; keep matched with ML retrain cycle. |
| **openpyxl** | `3.1.5` | `==3.1.5` (`ml`) | None | `3.1.5` | `2024-06-28` | **Current** | Stable; note `sample_loader.py` bypasses `openpyxl` cleanly using pure Python stdlib XML. |
| **matplotlib** | `3.9.2` | `==3.9.2` (`ml`) | None | `3.11.2` | `2026-09-11` | **Outdated** | Chart generation only (`generate_charts.py`). |
| **seaborn** | `0.13.2` | **Undeclared** (installed in `.venv`) | None | `0.13.2` | `2024-01-25` | **Current** (missing declaration) | Used if styling plots; add to `ml/requirements.txt` if imported, or verify unused. |
| **pytest** | `8.3.4` | `==8.3.4` (`ml`) | None | `9.2.0` | `2026-10-27` | **Outdated (2 OSV advisories)** | Dev/test-only (`GHSA-6w46-j5rx-g56g` tmpdir handling). Safe to bump to `>=9.x` or patched `8.x` once tested. |
| **playwright** | `1.65.3` | Undeclared (installed in `.venv`) | None | `1.65.3` | `2026-12-01` | **Current** | Used only by external scratch E2E verification; missing from formal repo dev dependencies. |

*(Additional `.venv` packages installed for defense docs/tooling but absent from `requirements*.txt`: `psutil 7.2.2`, `python-docx 1.2.0`, `python-pptx 1.0.2`, `pymupdf 2.2`, `onnxruntime 1.32.0`, `pillow 13.0.0`, `PyYAML 6.0.4`, `tabulate 0.10.0`.)*

---

## 3. Frontend & Build Dependencies (`frontend/package.json` & `package-lock.json`)

| Package | Installed / Lockfile | Declared (`frontend/package.json`) | Latest Stable (npm, 2026-12-03) | Release Date | Update Status | Compatibility Risks & Recommended Action |
|---|---|---|---|---|---|---|
| **react** | `19.3.1` | `^19.3.1` | `19.3.1` | `2026-10-14` | **Current** | No action needed. |
| **react-dom** | `19.3.1` | `^19.3.1` | `19.3.1` | `2026-10-14` | **Current** | No action needed. |
| **react-router-dom** | `7.18.7` | `^7.18.7` | `7.18.7` | `2026-11-24` | **Current** | No action needed. |
| **recharts** | `3.11.3` | `^3.11.3` | `3.11.3` | `2026-11-29` | **Current** | Large client chunk (`369.3 KB` minified on `Dashboard`); consider lighter SVG donut if bundle size matters. |
| **tailwindcss** | `4.3.5` | `^4.3.5` | `4.3.5` | `2026-11-06` | **Current** | No action needed. |
| **@tailwindcss/vite** | `4.3.5` | `^4.3.5` | `4.3.5` | `2026-11-06` | **Current** | No action needed. |
| **vite** | `8.4.0` | `^8.4.0` | `8.4.1` | `2026-12-02` | **Patch-behind (1 day old)** | Note: Vite `8.4.0` introduced `vite:command-lock`, which breaks `scripts/run_integration_tests.py` when a local dev server is already running (needs `--bypass-lock`). |
| **@vitejs/plugin-react** | `6.3.0` | `^6.3.0` | `6.3.1` | `2026-12-02` | **Patch-behind (1 day old)** | Safe patch update. |
| **@types/react** | `19.3.3` | `^19.3.0` | `19.3.3` | `2026-11-25` | **Current** | Note: JS/JSX codebase; unused `.d.ts` only unless TypeScript added. |
| **@types/react-dom** | `19.3.0` | `^19.3.0` | `19.3.0` | `2026-09-09` | **Current** | Same as above. |
| **oxlint** | `1.95.0` | `^1.94.0` | `1.96.0` | `2026-11-30` | **Minor patch behind** | Safe dev-linter update. |

### Key Takeaway
- **Frontend stack** is remarkably modern (`0` npm advisories across all `143` dependencies; almost everything on late-2026 releases).
- **Backend / ML Python stack** has three genuine dependency management risks:
  1. Unpinned `scipy` vs `scikit-learn==1.5.2` (`SciPy 1.18.1` breakage hazard on fresh install).
  2. `fastapi==0.115.6` pinning vulnerable `starlette 0.41.3`.
  3. Complete absence of a reproducible Python lockfile (`requirements.lock` / `pip freeze`), plus missing explicit `pydantic` declaration and stale `ml/artifacts/*.joblib` tied strictly to `scikit-learn 1.5.2` + `numpy 1.26.4`.
