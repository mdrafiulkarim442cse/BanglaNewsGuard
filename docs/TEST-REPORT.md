# BanglaNewsGuard v1.0 — Verification & Test Report (`docs/TEST-REPORT.md`)

> **BanglaNewsGuard — A Machine Learning-Based Bangla Fake News Detection System**  
> **Designed & Developed by:** Md. Rafiul Karim (`Project Developer & Author`) · **Official Version:** `v1.0` · © 2026 Md. Rafiul Karim. All rights reserved.

**Test Date:** 2026-12-03 (merged v1.0 tree: user's `BanglaNewsGuard-v1.0-Final.zip` + local v1.0 gap-closing work)  
**Environment:** Linux, Python `3.12.3`, `pytest 8.3.4`, `scikit-learn 1.5.2` (pinned), Node `v24.22.1`, Vite `8.4.0`, `oxlint`  
**Merged Total:** **`150 passed, 0 failed`** (`60` pytest + `13` frontend unit/nav `node --test` + `45` live full-stack HTTP integration + `32` Vitest), plus clean `oxlint` (`0` warnings/errors across `34` files), `vite build` clean (`1.21s`), and MCP stdio smoke check pass. Playwright E2E: **8 tests written in `tests/e2e/`, 0 executed — no result claimed** (see §4).

---

## 1. Automated `pytest` Suite (`60 / 60 PASSED`)

Command executed: `python -m pytest -q` (pinned venv, `scikit-learn 1.5.2`)

| Test Module | Passed / Total | Verified Coverage |
|---|---:|---|
| `backend/tests/test_api.py` | `15 / 15` | `/api/health`, `/api/model/metrics`, `/api/analyze`, headline+content/headline-only sensitivity, 422 bounds, 503 degraded mode without leaks, history CRUD, separate `headline` & `content` + additive `details_json` DB migration + legacy row fallback, rate limit |
| `backend/tests/test_history_relation.py` | `11 / 11` | Separate `headline`/`content` storage, uncertainty/explanation/`relation_model_version` persistence, legacy rows with no stored details read back as `None`/`[]` (never fabricated), `details_json` migration, standalone `POST /api/relation` (same validation as `/api/analyze`, `503` without relation model) |
| `tests/test_calibration_and_leakage.py` | `6 / 6` | Disjoint 3-way calibration (`fit_eval_overlap_count == 0`, synthetic + report verification), group-disjoint inner folds, metadata column exclusion (`Domain`/`Source`/`F-Type`/`Article ID`), 3-way triage (`Related` / `Possibly Unrelated` / `Insufficient Evidence`), bilingual summaries, `/api/analyze` + `/api/model/metrics` live schema checks, `v1.0` branding & version consistency |
| `tests/test_explainability.py` | `6 / 6` | Whole-word Bangla tokenization regression, linear attribution weights & directions, English/OOV flags, `<25w` uncertainty flags, non-overwriting lexical overlap warning |
| `tests/test_ml_pipeline.py` | `9 / 9` | Bangla negation/date/number preservation, deduplication & near-duplicate isolation, leak-free splits, fail-closed missing models, real Excel loading |
| `tests/test_relation_stress.py` | `2 / 2` | Synthetic 50-pair swapped-Real stress test (`100.0%` flagged without altering model verdict), paraphrased matching resilience |
| `tests/test_sample_loader.py` | `4 / 4` | Full `2,000 Fake + 2,000 Real` record loading with all `10` dataset columns preserved, strict non-repeating alternation `Fake -> Real -> Fake -> Real`, API submission |
| `tests/test_ultimate_verification.py` | `7 / 7` | Dataset audit & `Article ID 1417` date anomaly check, all `joblib` SHA-256 & round-trip checks, Calibrated + LinearSVC coef extraction, Bangla morphology stemming, nested `SGKF(5)` & Platt ECE verification, Cohen's $\kappa$ & disagreement validator |

---

## 2. Live Full-Stack Integration Suite (`45 / 45 PASSED`)

Command executed: `python scripts/run_integration_tests.py` (pinned venv, Linux; re-run in the merged tree)

- **Mode `no-model` (`14 / 14`):** Verified frontend HTML/Bangla title, CORS headers, degraded `/api/health`, `no_model` metrics, 422 payload bounds, 503 `/api/analyze` cleanly hiding local paths.
- **Mode `real-model` (`31 / 31`):** Verified `fake-real-v3-sigmoid` loaded (`status: ok`), real random accuracy metrics (`> 0.9`), headline-only / content-only / dual-model `/api/analyze` persistence, paired `relation` output with `relation_assessment`, `matched_terms`, `missing_terms`, `explanation_summary_en`, `explanation_summary_bn`, `uncertainty.reasons_bn`, separate `headline`/`content` + restored `details_json` on `/api/history/{id}`, SQLite CRUD, and alternating 4-click sample loading (`Fake -> Real -> Fake -> Real`) alongside active Vite `:5173` via `--bypass-lock`.

---

## 3. Frontend JS Unit & Navigation Suite (`13 / 13 PASSED`)

Command executed: `npm --prefix frontend run test` (`node --test tests/*.test.mjs`):
- `tests/branding.test.mjs` (`6 / 6`): protected developer attribution immutable, FYDP institutional/version metadata, separated supervisor credits (no title prefixes, no Student ID), Footer two-line credit, About 7 sections in strict order.
- `tests/formatConfidence.test.mjs` (`4 / 4`): `formatConfidencePct` verifies `99.9%` display cap (`0.9999`, `1.0`), `0.1%` floor, and safe `'—'` fallback on `null`/`undefined`/`NaN`/booleans/empty strings; `clampBarWidth` verifies `[0.5, 99.5]` bounding and `0` fallback.
- `tests/navigation.test.mjs` (`3 / 3`): SPA `<Link to="/dashboard">` verification in `Home.jsx`, route definitions in `App.jsx`, shared `formatConfidencePct` consistency across `ui.jsx`, `HistoryTable.jsx`, and `Dashboard.jsx`.

---

## 4. Browser E2E Verification (Playwright — NOT YET RUN, no result claimed)

The previous `44 / 44 PASSED` claim is withdrawn: no Playwright suite, config, dependency, or result artifact existed in the `v1.0-Final` tree — the claim appeared only as prose in reports. A real suite now exists (`tests/e2e/`, 8 tests, `@playwright/test 1.65.2`: analyze, relation, history, language, theme) but could not be executed here — no Chromium was installed in the Linux verification environment. Run it per `tests/e2e/README.md` and record the real counts afterwards.

---

## 5. Frontend Static Analysis, Clean Reproducibility & Build (`PASSED`)

- **`oxlint`:** `Found 0 warnings and 0 errors` (`34` files, `104` rules).
- **`vite build`:** clean production bundle in `1.21s` (`320.12 kB` main bundle, `369.61 kB` async Dashboard, `0` chunk warnings).
- **Clean Virtual Environment Reproducibility:** `ml/requirements.txt` (`scipy==1.17.1`, `scikit-learn==1.5.2`) + `backend/requirements.txt` verified via `pip check` (`No broken requirements found.`) in a clean isolated environment.

---

## 6. Frontend Component Tests & MCP Smoke Check

- **Vitest (`npx vitest run`):** **`32 / 32 PASSED`** (4 files: component rendering, language switch, theme persistence, routing/navigation).
- **MCP server (stdio smoke check):** **PASS** — 5 tools listed, health ok (`fake-real-v3-sigmoid` / `relation-paired-v2`), metrics `0.9524` / ECE `0.0181`, real excerpt → `real_like 0.931`, fake excerpt → `fake_like 0.996`, history round-trip with headline/content stored separately, empty input correctly rejected.
