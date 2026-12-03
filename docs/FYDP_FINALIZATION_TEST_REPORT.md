# BanglaNewsGuard v1.0 — FYDP Finalization Test Report (`docs/FYDP_FINALIZATION_TEST_REPORT.md`)

**Project:** BanglaNewsGuard **v1.0** (`fake-real-v3-sigmoid` & `relation-paired-v2`)  
**Developer:** Md. Rafiul Karim (ID: 241-15-442, DIU CSE FYDP)  
**Environment:** Windows 11, Python `3.12.10` (`.venv`), `scikit-learn==1.5.2`, `scipy==1.17.1`, Node `24.22.1`, Vite `8.4.0`, `oxlint`  

---

## 1. Automated Verification Summary

| Suite | Command | Outcome | Notes |
|---|---|---|---|
| **Backend & ML `pytest`** | `.\.venv\Scripts\python.exe -m pytest -v` | **49 passed, 0 failed** | Covers API health/422/503, SQLite `details_json` migration & separate fields (`15` tests in `test_api.py`), 3-way zero-overlap calibration (`6`), explainability (`6`), ML pipeline (`9`), swap stress (`2`), sample loader (`4`), ultimate checks (`7`). |
| **Frontend Unit & Nav (`node --test`)** | `npm.cmd --prefix frontend run test` | **7 passed, 0 failed** | Covers `formatConfidencePct` `99.9%` cap / `0.1%` floor / null handling, `clampBarWidth`, shared component usage (`ui.jsx`, `HistoryTable.jsx`, `Dashboard.jsx`), and `<Link to="/dashboard">` SPA routing in `Home.jsx`. |
| **Live Full-Stack Integration** | `.\.venv\Scripts\python.exe -u scripts\run_integration_tests.py` | **45 passed, 0 failed** | `14` `no-model` + `31` `real-model` checks across isolated Uvicorn `:18000` & Vite `:15173` (`--bypass-lock` active alongside live `:5173`), including separate `headline`/`content` + restored `details_json` checks. |
| **Frontend Static Lint (`oxlint`)** | `npm.cmd --prefix frontend run lint` | **0 warnings, 0 errors** | Checked `24` JS/JSX/MJS files under `104` rules (`vite` + project sources + `frontend/tests/`). |
| **Frontend Production Build** | `npm.cmd --prefix frontend run build` | **Passed (`0` chunk warnings)** | Vite `8.4.0` build cleanly splits async `Dashboard` chunk (`369.24 kB`) and main bundle (`308.88 kB`). |
| **Clean Reproducibility Check** | Isolated `%TEMP%\bng-repro-venv` install (`ml/requirements.txt` + `backend/requirements.txt`) | **Passed (`pip check`: 0 issues)** | Verified `scipy==1.17.1` resolves cleanly alongside `scikit-learn==1.5.2` without mutating `.venv`. |
| **Baseline Parity & Integrity** | Artifact SHA-256 + Raw Dataset SHA-256 + `predict_all()` + `app.db` (`7` pre-edit rows) | **Exact 100% Match** | Zero mutation to any `.joblib`, `data/raw/*.xlsx`, `audit-output/`, or pre-existing `app.db` rows. |

*(Pre-finalization Note: `44` Playwright Chromium desktop/mobile E2E checks passed earlier on `v1.0` UI prior to Tasks A–E; all post-finalization suites above were executed directly after the final edits.)*
