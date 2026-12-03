# BanglaNewsGuard — Verification & Test Report (`TEST-REPORT.md`)

> Synced with [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md) and [`docs/results/TEST-REPORT.md`](docs/results/TEST-REPORT.md).

**Test Date:** 2026-12-03 (`upgrade/thesis-reliability` branch; re-verified the same day on Linux — Python `3.12.3`, `pytest 8.3.4`, Node `v24.22.1`)  
**Environment:** Windows 11 (`7.68 GB` RAM, Intel CPU), Python `3.12.10`, `pytest 8.3.4`, Vite `8.4.0`, `oxlint`, Headless Chromium  
**Summary:** **`135 passed, 0 failed`** (`58` pytest + `45` live integration + `32` Vitest) · Playwright E2E: **8 tests written in `tests/e2e/`, 0 executed — not yet run** (no Chromium in the Linux verification environment; see `docs/TEST-REPORT.md` §3) · `oxlint`: `0` warnings / `0` errors · `vite build`: clean.

- **Unit, ML, Leakage & API (`pytest -q`):** **`58 / 58 PASSED`** (`backend/tests/test_api.py` 14, `backend/tests/test_history_relation.py` 11, `tests/test_calibration_and_leakage.py` 5, `tests/test_explainability.py` 6, `tests/test_ml_pipeline.py` 9, `tests/test_relation_stress.py` 2, `tests/test_sample_loader.py` 4, `tests/test_ultimate_verification.py` 7).
- **Live Server Integration (`scripts/run_integration_tests.py`):** **`45 / 45 PASSED`** (`14` in `no-model` mode, `31` in `real-model` mode verifying `fake-real-v3-sigmoid`, `relation_assessment`, `matched_terms`/`missing_terms`, `explanation_summary_bn`/`en`, SQLite persistence, separate headline/content history detail, and alternating `Fake -> Real` sampling).
- **Frontend Vitest (`npx vitest run`):** **`32 / 32 PASSED`** (4 test files: component rendering, language switch + English-title policy, theme persistence, routing/navigation).
- **Playwright Browser E2E:** **NOT YET RUN — no result claimed.** The previous `27 / 27 PASSED` claim is withdrawn: no Playwright suite existed in the tree at baseline (commit `2d28c2c`). A real suite now exists (`tests/e2e/`, 8 tests, `@playwright/test 1.65.2`) but could not be executed here — no Chromium was installed and the browser download did not complete. Run it per `tests/e2e/README.md` and record the real counts afterwards.
- **Frontend Lint & Build:** `oxlint` `0 warnings / 0 errors` (`28` files, `220ms`); `vite build` clean in `1.61s`.

See [`docs/MODEL_EVALUATION.md`](docs/MODEL_EVALUATION.md) and [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md) for complete breakdowns.
