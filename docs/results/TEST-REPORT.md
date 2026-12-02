# BanglaNewsGuard — Test Report

**Latest Verification Run:** `2026-12-03` (post-optimization codebase + all 5 regenerated `.joblib` artifacts, `scikit-learn 1.5.2`)  
**Result:** **94 passed, 0 failed** across all automated unit, stress, live integration, browser Playwright UI, lint, and bundle suites.

---

## Totals

| Suite | Command | Result | Key Details |
|---|---|---|---|
| **Unit, Stress & Verification (`pytest`)** | `.\.venv\Scripts\python.exe -m pytest backend\tests\test_api.py tests\test_ml_pipeline.py tests\test_explainability.py tests\test_relation_stress.py tests\test_ultimate_verification.py` | **38 passed, 0 failed** (`10.24s`) | 14 API + 9 ML pipeline + 6 explainability + 2 relation stress + 7 ultimate verification |
| **Live Integration Suite** | `.\.venv\Scripts\python.exe scripts\run_integration_tests.py` | **41 passed, 0 failed** | 14 `no-model` fail-closed `503`/`422` + 27 `real-model` dual-module HTTP round-trip |
| **Browser UI Checks (Playwright Chromium)** | `.\.venv\Scripts\python.exe scratch\verify_ui_and_screenshots.py` | **15 passed, 0 failed** | Desktop `1280px` & Mobile `390px`, `0` uncaught JS page errors `[]` |
| **Frontend Lint (`oxlint`)** | `npm.cmd --prefix frontend run lint` | **0 warnings, 0 errors** (`123ms`) | `19` source files, `104` rules, `16` threads |
| **Frontend Production Build (`vite build`)** | `npm.cmd --prefix frontend run build` | **Passed** (`466ms`) | Main chunk `299.57 kB` (`93.73 kB` gzip); async `Dashboard` `369.29 kB`; `0` chunk warnings |
| **Total Automated Checks** | — | **94 passed, 0 failed** | `0` skipped, `0` failed (`38 + 41 + 15`) + clean lint & build |

---

## 1. Unit, Stress & Ultimate Verification (`pytest`) — 38 passed (`10.24s`)

- `backend/tests/test_api.py` (**14 passed**): `/api/health`, fail-closed `503` in `no-model` mode (no internal filesystem paths leaked), Pydantic `422` validation (empty/whitespace/oversized headline `>500` chars / oversized content `>20,000` chars / wrong types), `/api/analyze` dual-model predictions, `/api/history` pagination/detail/delete, `/api/statistics`, and `/api/model/metrics` live report schema.
- `tests/test_ml_pipeline.py` (**9 passed**): SHA-256 dataset audit integrity (`4,000` raw rows, `3,987` deduplicated, `Article ID 1417` future-date anomaly logged & excluded from time split), Bangla whole-word regex tokenizer preservation, leakage-free deduplication before splitting, deterministic `seed=42` training parity, and `joblib.load()` serialization round-trip checks across all 5 artifacts.
- `tests/test_explainability.py` (**6 passed**): Linear Logistic Regression token contributions, `LinearSVC` margin contributions (`svm_linear_hyperplane_contribution`), calibrated `CalibratedClassifierCV` coefficient unwrapping, validation-selected uncertainty thresholds (`confidence_threshold = 0.55`, `oov_threshold = 0.50`, `short_input_words = 25`), explicit `prediction_status` enums, and Bangla script ratio flagging.
- `tests/test_relation_stress.py` (**2 passed**): Strict isolation guarantee for `SYNTHETIC_STRESS_TEST_ONLY` (`n = 50` swapped pairs), validation-calibrated `overlap_threshold = 0.42` triggering (`100.0%` flagged on synthetic swaps, `2.0%` false alarm), and strict non-overwriting invariance proving `lexical_overlap_score` warnings never mutate `relation_model_prediction`.
- `tests/test_ultimate_verification.py` (**7 passed**): End-to-end checks for all 5 required `.joblib` artifacts (`fake_real_production.joblib`, `fake_real_calibrated.joblib`, `fake_real_content_only.joblib`, `fake_real_svm.joblib`, `headline_consistency.joblib`) + aliases, `StratifiedGroupKFold` / `within_fake_independent_eval` metrics, `ml/annotation_workflow.py` templates + exact `cohens_kappa()`, and `prediction_statuses` API exposure.

---

## 2. Live Integration Tests — 41 passed, 0 failed

- **`no-model` mode (14 passed):** Static `index.html` serving (`200`), CORS preflight check, `health` degraded (`model_loaded = false`), `metrics status = no_model`, `422` validation guards, `history`/`statistics` (`200`), and fail-closed `POST /api/analyze -> 503` without leaking local file paths.
- **`real-model` mode (27 passed):** Live `fake-real-v2` health (`model_loaded = true`), `/api/model/metrics` verification (`acc = 0.9474` on calibrated holdout / live reports), valid submissions (`headline only`, `content only`, `headline + content`, real fake article -> `fake_like`), dual-model `relation` + `overlap_threshold = 0.42` (`mismatch_guard_triggered`), word-level explanations for both modules, uncertainty block with `prediction_status: 'Normal prediction'` and `thresholds_applied.source: 'validation_calibrated'`, SQLite persistence (`total = 4` -> delete -> `total = 3`).

---

## 3. Browser UI Checks (Playwright Chromium) — 15 passed, 0 failed

1. Home renders in Bangla by default (`1280px` desktop, zero horizontal overflow).
2. Language toggle switches Home cleanly to English.
3. Result page renders calibrated `Fake/Real` verdict badge & probability gauge.
4. Result page renders independent Paired `Headline–Content Consistency` card & mismatch warning badge.
5. Result page renders Bangla Important Notice disclaimer (`স্বয়ংক্রিয় ML পূর্বাভাস`).
6. Result page renders word-level explanation chips for both modules.
7. Uncertainty alert triggers explicitly on English / OOV text (`prediction_status` + `oov_rate` reasons).
8. Methodology (`/methodology`) renders live validation-tuned, `StratifiedGroupKFold`, `GroupKFold`, `LOGO`, calibration (`Brier`/`ECE`), `Within-Fake`, and length diagnostic tables.
9. Limitations (`/limitations`) renders honest boundaries & §15 strict classification tags (`FIXED`, `MITIGATED`, `DATASET-INTRINSIC`, `NEEDS NEW HUMAN-LABELLED DATA`, `OUTSIDE SCOPE`).
10. References (`/references`) renders `BanglaFakeNews2025 v3` DOI (`10.17632/c6hf7g5f3t.3`), license, and academic citations.
11. Dashboard (`/dashboard`) displays live database analysis statistics (`total >= 2`).
12. History (`/history`) renders stored analyses and `Clear All` control.
13. Mobile (`390px`) responsive layout exhibits zero horizontal overflow.
14. Zero uncaught JavaScript page errors (`[]`).

---

## 4. History & Measured Boundaries Note

- **Test History:** `2026-11-30` `58 passed` -> `2026-12-01` `79 passed` -> `2026-12-02` `87 passed` (`31` pytest) -> **`2026-12-03` `94 passed, 0 failed` (`38` pytest + `41` integration + `15` Playwright + clean `oxlint` `123ms` & `vite build` `466ms`)**.
- **Boundaries:** Passing all `94` automated checks verifies software correctness, deterministic reproducibility, fail-closed API safety, and faithful reporting. Source-label confounding (`Cramér's V = 0.9862`) and dataset `Unrelated` class skew (`Earki.com = 98.3%`) remain genuine dataset properties documented in `docs/PROJECT_LIMITATIONS.md`.
