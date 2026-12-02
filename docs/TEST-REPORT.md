# BanglaNewsGuard — Verification & Test Report (`docs/TEST-REPORT.md`)

**Test Date:** 2026-12-03 (`upgrade/thesis-reliability` branch)  
**Environment:** Windows 11 (`7.68 GB` RAM, Intel CPU), Python `3.12.10`, `pytest 8.3.4`, Node/Vite `8.4.0`, `oxlint`, Headless Chromium (Microsoft Edge WebDriver channel)  
**Grand Total:** **`118 passed, 0 failed`** (`47` unit/API/ML/leakage pytest + `44` live full-stack HTTP integration + `27` Playwright browser E2E), plus clean `oxlint` (`0` warnings/errors) and `vite build` (`< 1s`).

---

## 1. Automated `pytest` Suite (`47 / 47 PASSED`)

Command executed: `.\.venv\Scripts\python.exe -m pytest -v` (`52.49s`)

| Test Module | Passed / Total | Verified Coverage |
|---|---:|---|
| `backend/tests/test_api.py` | `14 / 14` | `/api/health`, `/api/model/metrics`, `/api/analyze`, headline+content/headline-only sensitivity, 422 bounds, 503 degraded mode without leaks, history CRUD, rate limit |
| `tests/test_calibration_and_leakage.py` | `5 / 5` | Disjoint 3-way calibration (`fit_eval_overlap_count == 0`, synthetic + report verification), group-disjoint inner folds, metadata column exclusion (`Domain`/`Source`/`F-Type`/`Article ID`), 3-way triage (`Related` / `Possibly Unrelated` / `Insufficient Evidence`), bilingual summaries, `/api/analyze` + `/api/model/metrics` live schema checks |
| `tests/test_explainability.py` | `6 / 6` | Whole-word Bangla tokenization regression, linear attribution weights & directions, English/OOV flags, `<25w` uncertainty flags, non-overwriting lexical overlap warning |
| `tests/test_ml_pipeline.py` | `9 / 9` | Bangla negation/date/number preservation, deduplication & near-duplicate isolation, leak-free splits, fail-closed missing models, real Excel loading |
| `tests/test_relation_stress.py` | `2 / 2` | Synthetic 50-pair swapped-Real stress test (`100.0%` flagged without altering model verdict), paraphrased matching resilience |
| `tests/test_sample_loader.py` | `4 / 4` | Full `2,000 Fake + 2,000 Real` record loading with all `10` dataset columns preserved, strict non-repeating alternation `Fake -> Real -> Fake -> Real`, API submission |
| `tests/test_ultimate_verification.py` | `7 / 7` | Dataset audit & `Article ID 1417` date anomaly check, all `joblib` SHA-256 & round-trip checks, Calibrated + LinearSVC coef extraction, Bangla morphology stemming, nested `SGKF(5)` & Platt ECE verification, Cohen's $\kappa$ & disagreement validator |

---

## 2. Live Full-Stack Integration Suite (`44 / 44 PASSED`)

Command executed: `.\.venv\Scripts\python.exe -u scripts\run_integration_tests.py`

- **Mode `no-model` (`14 / 14`):** Verified frontend HTML/Bangla title, CORS headers, degraded `/api/health`, `no_model` metrics, 422 payload bounds, 503 `/api/analyze` cleanly hiding local paths.
- **Mode `real-model` (`30 / 30`):** Verified `fake-real-v3-sigmoid` loaded (`status: ok`), real random accuracy metrics (`> 0.9`), headline-only / content-only / dual-model `/api/analyze` persistence, paired `relation` output with `relation_assessment`, `matched_terms`, `missing_terms`, `explanation_summary_en`, `explanation_summary_bn`, `uncertainty.reasons_bn`, SQLite history/statistics CRUD, and alternating 4-click sample loading (`Fake -> Real -> Fake -> Real`).

---

## 3. Headless Browser E2E Verification (`27 / 27 PASSED`)

Verified against live Vite + FastAPI servers in headless Chromium:
- Home page loads live `fake-real-v3-sigmoid` status & switches `BN` $\leftrightarrow$ `EN` cleanly.
- Analyzer loads click #1 `Fake News Dataset` and alternates click #2 `Real News Dataset`, submits to `/result/:id`, and displays calibrated confidence capped at `99.9%` (never misleading `100%` — e.g. `99.9%` on sample & `82.4%` on custom test), `In-Corpus Sample Reminder`, `Calibrated: sigmoid` badge, `Plain-Language Explanation — কেন এই ফলাফল এসেছে?` card, and updated pooled OOF limitation note (`50.51%`).
- Custom mismatched headline/content test displays **`Possibly Unrelated`** badge and **`Unmatched headline terms`**.
- `/methodology` renders `Zero-Leakage Calibration Split` (`train_base=1913 / cal_fit=638 / cal_val=638`), `Pooled OOF Acc`, `False Positive & False Negative Error Analysis` cards, `logreg_word_char_lsa`, and `200-Pair Swapped-Real` benchmark.
- `/limitations` displays verified `13/94` (`13.83%`), `50.51%` Pooled OOF, and `Platt ECE 0.1065 -> 0.0181`.
- `/dashboard`, `/history`, `/about`, `/references` render cleanly with **`0` browser console errors** and **`0` uncaught page errors**.

---

## 4. Frontend Static Analysis & Production Build (`PASSED`)

- **`oxlint`:** `Found 0 warnings and 0 errors` (`19` files, `104` rules, `158ms`).
- **`vite build`:** `640` modules transformed, clean bundle built in `1.11s` (`0` warnings/errors).
