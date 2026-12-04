# BanglaNewsGuard v1.0 — Verification & Test Report (`TEST-REPORT.md`)

> **BanglaNewsGuard — An Explainable Machine Learning-Based Bangla Fake News Detection System**  
> **Designed & Developed by** Md. Rafiul Karim (`Student & Project Developer`, Dept. of CSE, Daffodil International University) · **Official Version:** `v1.0` · © 2026 Md. Rafiul Karim. All rights reserved.  
> **Academic Supervision:** Nazia Nuzhat (`Lecturer`, `Supervisor`) · Chayti Saha (`Lecturer`, `Co-Supervisor`)  
> Synced with [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md) and [`docs/results/TEST-REPORT.md`](docs/results/TEST-REPORT.md).

**Test Date:** 2026-12-04 (`BanglaNewsGuard-1.0.0` global bilingual UI & leak-free ML verification)  
**Environment:** Windows, Python `3.12.10`, `pytest 8.3.4`, `scikit-learn 1.5.2`, `scipy 1.17.1`, Vite `8.4.0`, `oxlint`, Playwright (`msedge`)  
**Summary:** **`184 passed, 0 failed`** (`65` pytest + `13` frontend unit/nav + `47` Vitest + `45` live integration + `14` Playwright Microsoft Edge E2E) · `oxlint`: `0` warnings / `0` errors (`44` files) · `vite build`: clean (`673ms`; `Dashboard` async chunk `9.06 kB` / `2.86 kB` gzip).

- **Unit, ML, Leakage, Migration, Search/Export, SPA Serving & API (`pytest`):** **`65 / 65 PASSED`** (`backend/tests/test_api.py` 15, `backend/tests/test_api_upgrade.py` 5, `backend/tests/test_history_relation.py` 11, `tests/test_calibration_and_leakage.py` 6, `tests/test_explainability.py` 6, `tests/test_ml_pipeline.py` 9, `tests/test_relation_stress.py` 2, `tests/test_sample_loader.py` 4, `tests/test_ultimate_verification.py` 7).
- **Frontend JS Unit & Navigation (`node --test`):** **`13 / 13 PASSED`** (`tests/branding.test.mjs` 6, `tests/formatConfidence.test.mjs` 4, `tests/navigation.test.mjs` 3).
- **Frontend Component Tests (`vitest run`):** **`47 / 47 PASSED`** across 8 files (`i18nParity.test.js` 1, `highlightBanglaTokens.test.js` 5, `i18n.test.jsx` 6, `theme.test.jsx` 7, `ui.test.jsx` 13, `upgrades.test.jsx` 5, `bilingual.test.jsx` 4, `routing.test.jsx` 6).
- **Live Server Integration (`npm.cmd run integration`):** **`45 / 45 PASSED`** (`14` in `no-model` mode, `31` in `real-model` mode).
- **Playwright Browser E2E (`msedge`):** **`14 / 14 PASSED`** (`analyze` 2, `history` 1, `language` 2, `relation` 2, `theme` 2, `upgrades` 5 — including complete global `bn` ↔ `en` UI switching across all 9 routes, full About/Footer bilingual parity, independent 3-mode News Content Translation, direct `http://127.0.0.1:8000/` SPA HTML UI, deep-route reload, live ML prediction, `/api/health` & `/api/status` JSON, zero 404/console errors).
- **Frontend Lint & Build:** `oxlint` `0 warnings / 0 errors` (`44` files, `104` rules); `vite build` clean (`673ms`), bundled offline `@fontsource` WOFF2/WOFF assets.

See [`docs/MODEL_EVALUATION.md`](docs/MODEL_EVALUATION.md), [`docs/results/MODEL_COMPARISON_VERIFICATION.md`](docs/results/MODEL_COMPARISON_VERIFICATION.md), and [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md) for complete breakdowns.
