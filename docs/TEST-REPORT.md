# BanglaNewsGuard — Verification & Test Report (`docs/TEST-REPORT.md`)

**Test Date:** 2026-12-03 (`upgrade/thesis-reliability` branch; re-verified the same day on Linux — see note below)  
**Environment:** Windows 11 (`7.68 GB` RAM, Intel CPU), Python `3.12.10`, `pytest 8.3.4`, Node/Vite `8.4.0`, `oxlint`, Headless Chromium (Microsoft Edge WebDriver channel)  
**Re-verification (2026-12-03, Linux):** Python `3.12.3`, `pytest 8.3.4`, Node `v24.22.1`, Vite `8.4.0`, `oxlint`, run against the working tree including the in-progress v1.0 changes. The pytest and integration totals below are from this re-verification run; the Playwright suite was written but could not be executed (no Chromium in that environment — see §3).  
**Grand Total (executed tests):** **`135 passed, 0 failed`** (`58` pytest + `45` live full-stack HTTP integration + `32` Vitest), plus clean `oxlint` (`0` warnings/errors) and clean `vite build` (`1.61s`). **Playwright E2E: 8 tests written in `tests/e2e/`, 0 executed — not yet run** (see §3).

---

## 1. Automated `pytest` Suite (`58 / 58 PASSED`)

Command executed: `.venv/bin/python -m pytest -q` on Linux (`57.30s`, `0` failed). (The original Windows run on this date reported `47 / 47`; the total grew to `58` because the working tree gained `backend/tests/test_history_relation.py` with 11 new tests for the standalone relation endpoint and separate history storage.)

Environment note: the `58 / 58` result requires the pinned scikit-learn 1.5.2. A development venv with scikit-learn 1.9.1 gives `57 passed, 1 failed` — `test_calibration_split_disjoint_zero_overlap` fails there because `CalibratedClassifierCV(cv='prefit')` was removed in newer scikit-learn. Re-create the venv from the pinned `ml/requirements.txt` before running the suite.

| Test Module | Passed / Total | Verified Coverage |
|---|---:|---|
| `backend/tests/test_api.py` | `14 / 14` | `/api/health`, `/api/model/metrics`, `/api/analyze`, headline+content/headline-only sensitivity, 422 bounds, 503 degraded mode without leaks, history CRUD, rate limit |
| `backend/tests/test_history_relation.py` | `11 / 11` | Separate headline/content storage, uncertainty + explanation + relation-model-version storage, legacy-DB migration adding the new columns, standalone `POST /api/relation` endpoint (same relation block as `/api/analyze`, headline-only/content-only, validation parity, 503 without any model / without relation model) |
| `tests/test_calibration_and_leakage.py` | `5 / 5` | Disjoint 3-way calibration (`fit_eval_overlap_count == 0`, synthetic + report verification), group-disjoint inner folds, metadata column exclusion (`Domain`/`Source`/`F-Type`/`Article ID`), 3-way triage (`Related` / `Possibly Unrelated` / `Insufficient Evidence`), bilingual summaries, `/api/analyze` + `/api/model/metrics` live schema checks |
| `tests/test_explainability.py` | `6 / 6` | Whole-word Bangla tokenization regression, linear attribution weights & directions, English/OOV flags, `<25w` uncertainty flags, non-overwriting lexical overlap warning |
| `tests/test_ml_pipeline.py` | `9 / 9` | Bangla negation/date/number preservation, deduplication & near-duplicate isolation, leak-free splits, fail-closed missing models, real Excel loading |
| `tests/test_relation_stress.py` | `2 / 2` | Synthetic 50-pair swapped-Real stress test (`100.0%` flagged without altering model verdict), paraphrased matching resilience |
| `tests/test_sample_loader.py` | `4 / 4` | Full `2,000 Fake + 2,000 Real` record loading with all `10` dataset columns preserved, strict non-repeating alternation `Fake -> Real -> Fake -> Real`, API submission |
| `tests/test_ultimate_verification.py` | `7 / 7` | Dataset audit & `Article ID 1417` date anomaly check, all `joblib` SHA-256 & round-trip checks, Calibrated + LinearSVC coef extraction, Bangla morphology stemming, nested `SGKF(5)` & Platt ECE verification, Cohen's $\kappa$ & disagreement validator |

---

## 2. Live Full-Stack Integration Suite (`45 / 45 PASSED`)

Command executed: `.venv/bin/python -u scripts/run_integration_tests.py` on Linux (`45 passed, 0 failed`).

- **Mode `no-model` (`14 / 14`):** Verified frontend HTML/Bangla title, CORS headers, degraded `/api/health`, `no_model` metrics, 422 payload bounds, 503 `/api/analyze` cleanly hiding local paths.
- **Mode `real-model` (`31 / 31`):** Verified `fake-real-v3-sigmoid` loaded (`status: ok`), real random accuracy metrics (`> 0.9`), headline-only / content-only / dual-model `/api/analyze` persistence, paired `relation` output with `relation_assessment`, `matched_terms`, `missing_terms`, `explanation_summary_en`, `explanation_summary_bn`, `uncertainty.reasons_bn`, SQLite history/statistics CRUD, history item detail storing headline/content separately, and alternating 4-click sample loading (`Fake -> Real -> Fake -> Real`). (This mode previously had 30 cases; the extra case is the separate headline/content history-detail check.)

---

## 3. Headless Browser E2E Verification (Playwright) — NOT YET RUN

- **Correction:** the previous version of this report claimed `27 / 27 PASSED`. That claim is withdrawn: no Playwright suite, config, or dependency existed in the tree at baseline (commit `2d28c2c`), so the number 27 was unverifiable (see `docs/V1_GAP_ANALYSIS.md` §21). No Playwright result is claimed here.
- **A real suite now exists:** `tests/e2e/` — 8 tests in 5 spec files (`analyze.spec.js` 2, `relation.spec.js` 2, `history.spec.js` 1, `language.spec.js` 1, `theme.spec.js` 2), `@playwright/test 1.65.2`, `playwright.config.js` (baseURL `http://127.0.0.1:5173`, single worker). It covers: sample load → analyze → verdict with calibrated confidence; relation display plus a mismatched headline/content pair verified against the live API (`Possibly Unrelated`, 23% lexical overlap); history appearance and reopen; Bangla/English toggle persistence (`bng-lang`); theme toggle and Settings radios persistence (`bng-theme`). Test discovery was verified (`playwright test --list`: 8 tests), and the app side was verified live (backend `/api/health` ok with `fake-real-v3-sigmoid`, Vite dev serving on 5173, `/api` proxy working).
- **Why not run:** no Chromium exists in the Linux environment used for this verification (no system browser, `~/.cache/ms-playwright` absent), and `npx playwright install chromium` did not complete there (the download's approval timed out). **0 Playwright tests executed, 0 passed, 0 failed.**
- **To run:** start the backend and frontend as documented in `tests/e2e/README.md`, then `cd tests/e2e && npm install && npx playwright install chromium && npm test`. Record the real pass/fail counts here afterwards; do not claim a result until then.

---

## 4. Frontend Static Analysis & Production Build (`PASSED`)

- **Vitest (`npx vitest run`):** **32 / 32 PASSED** (4 test files: `src/components/__tests__/ui.test.jsx`, `i18n.test.jsx`, `theme.test.jsx`, `src/pages/__tests__/routing.test.jsx` — component rendering, language switch + English-title policy, theme persistence, routing/navigation).
- **`oxlint`:** `Found 0 warnings and 0 errors` (`28` files, `104` rules, `220ms`).
- **`vite build`:** clean bundle built in `1.61s` (`0` warnings/errors).
