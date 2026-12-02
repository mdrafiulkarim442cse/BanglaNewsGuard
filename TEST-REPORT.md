# BanglaNewsGuard — Verification & Test Report (`TEST-REPORT.md`)

> Synced with [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md) and [`docs/results/TEST-REPORT.md`](docs/results/TEST-REPORT.md).

**Test Date:** 2026-12-03 (`upgrade/thesis-reliability` branch)  
**Environment:** Windows 11 (`7.68 GB` RAM, Intel CPU), Python `3.12.10`, `pytest 8.3.4`, Vite `8.4.0`, `oxlint`, Headless Chromium  
**Summary:** **`118 passed, 0 failed`** (`47` pytest + `44` live integration + `27` Playwright E2E) · `oxlint`: `0` warnings / `0` errors · `vite build`: clean.

- **Unit, ML, Leakage & API (`pytest -v`):** **`47 / 47 PASSED`** (`backend/tests/test_api.py` 14, `tests/test_calibration_and_leakage.py` 5, `tests/test_explainability.py` 6, `tests/test_ml_pipeline.py` 9, `tests/test_relation_stress.py` 2, `tests/test_sample_loader.py` 4, `tests/test_ultimate_verification.py` 7).
- **Live Server Integration (`scripts/run_integration_tests.py`):** **`44 / 44 PASSED`** (`14` in `no-model` mode, `30` in `real-model` mode verifying `fake-real-v3-sigmoid`, `relation_assessment`, `matched_terms`/`missing_terms`, `explanation_summary_bn`/`en`, SQLite persistence, and alternating `Fake -> Real` sampling).
- **Playwright Browser E2E:** **`27 / 27 PASSED`** (`0` console errors, `0` uncaught page errors across `/`, `/analyze`, `/result/:id`, `/methodology`, `/limitations`, `/dashboard`, `/history`, `/about`, `/references`, verifying `99.9%` confidence display cap and in-corpus sample reminder).
- **Frontend Lint & Build:** `oxlint` `0 warnings / 0 errors` (`19` files, `158ms`); `vite build` clean in `1.11s`.

See [`docs/MODEL_EVALUATION.md`](docs/MODEL_EVALUATION.md) and [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md) for complete breakdowns.
