# BanglaNewsGuard v1.0 — Verification & Test Report (`TEST-REPORT.md`)

> **BanglaNewsGuard — A Machine Learning-Based Bangla Fake News Detection System**  
> **Designed & Developed by:** Md. Rafiul Karim (`Project Developer & Author`) · **Official Version:** `v1.0` · © 2026 Md. Rafiul Karim. All rights reserved.  
> Synced with [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md) and [`docs/results/TEST-REPORT.md`](docs/results/TEST-REPORT.md).

**Test Date:** 2026-12-03 (merged v1.0 tree: user's `BanglaNewsGuard-v1.0-Final.zip` + local v1.0 gap-closing work)  
**Environment:** Linux, Python `3.12.3`, `pytest 8.3.4`, `scikit-learn 1.5.2` (pinned), Node `v24.22.1`, Vite `8.4.0`, `oxlint`  
**Summary:** **`150 passed, 0 failed`** (`60` pytest + `13` frontend unit/nav + `45` live integration + `32` Vitest) · `oxlint`: `0` warnings / `0` errors (`34` files) · `vite build`: clean (`1.21s`) · MCP stdio smoke check: pass. Playwright E2E: **8 tests written in `tests/e2e/`, 0 executed — not yet run** (no Chromium in the Linux verification environment; see `docs/TEST-REPORT.md` §4).

- **Unit, ML, Leakage, Migration & API (`pytest`):** **`60 / 60 PASSED`** (`backend/tests/test_api.py` 15, `backend/tests/test_history_relation.py` 11, `tests/test_calibration_and_leakage.py` 6, `tests/test_explainability.py` 6, `tests/test_ml_pipeline.py` 9, `tests/test_relation_stress.py` 2, `tests/test_sample_loader.py` 4, `tests/test_ultimate_verification.py` 7).
- **Frontend JS Unit & Navigation (`node --test`):** **`13 / 13 PASSED`** (`tests/branding.test.mjs` 6, `tests/formatConfidence.test.mjs` 4, `tests/navigation.test.mjs` 3).
- **Frontend Component Tests (`npx vitest run`):** **`32 / 32 PASSED`** (4 files: component rendering, language switch, theme persistence, routing/navigation).
- **Live Server Integration (`scripts/run_integration_tests.py`):** **`45 / 45 PASSED`** (`14` in `no-model` mode, `31` in `real-model` mode via Vite `--bypass-lock`, verifying `fake-real-v3-sigmoid`, `relation_assessment`, separate `headline`/`content` + persisted `details_json`, and alternating `Fake -> Real` sampling).
- **Frontend Lint & Build:** `oxlint` `0 warnings / 0 errors` (`34` files, `104` rules); `vite build` clean (`1.21s`, `320.12 kB` main chunk, `369.61 kB` async Dashboard, `0` chunk warnings).
- **MCP Server (stdio smoke check):** **PASS** — 5 tools listed, health ok (`fake-real-v3-sigmoid` / `relation-paired-v2`), metrics `0.9524` / ECE `0.0181`, real excerpt → `real_like 0.931`, fake excerpt → `fake_like 0.996`, history round-trip with headline/content stored separately, empty input correctly rejected.
- **Playwright Browser E2E:** **NOT YET RUN — no result claimed.** The previous `44 / 44 PASSED` claim is withdrawn: no Playwright suite, config, dependency, or result artifact existed in the `v1.0-Final` tree. A real suite now exists (`tests/e2e/`, 8 tests, `@playwright/test 1.65.2`) but could not be executed here — no Chromium was installed. Run it per `tests/e2e/README.md` and record the real counts afterwards.

See [`docs/MODEL_EVALUATION.md`](docs/MODEL_EVALUATION.md) and [`docs/TEST-REPORT.md`](docs/TEST-REPORT.md) for complete breakdowns.
