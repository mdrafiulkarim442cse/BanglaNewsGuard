# BanglaNewsGuard v1.0 — Verification & Test Report (`docs/TEST-REPORT.md`)

> **BanglaNewsGuard — An Explainable Machine Learning-Based Bangla Fake News Detection System**  
> **Designed & Developed by** Md. Rafiul Karim (`Student & Project Developer`, Dept. of CSE, Daffodil International University) · **Official Version:** `v1.0` · © 2026 Md. Rafiul Karim. All rights reserved.  
> **Academic Supervision:** Nazia Nuzhat (`Lecturer`, `Supervisor`) · Chayti Saha (`Lecturer`, `Co-Supervisor`)

**Verification Date:** 2026-12-04 (`BanglaNewsGuard-1.0.0` global bilingual UI & leak-free ML run)  
**Environment:** Windows, Python `3.12.10`, `pytest 8.3.4`, `scikit-learn 1.5.2`, `scipy 1.17.1`, Node / Vite `8.4.0`, `oxlint`, Playwright Edge (`msedge`)  
**Verified Total:** **`184 passed, 0 failed`** (`65` pytest + `13` frontend unit/nav `node --test` + `47` Vitest + `45` live full-stack HTTP integration + `14` Playwright Microsoft Edge E2E), plus `oxlint` (`0` warnings, `0` errors across `44` files) and `vite build` clean (`Dashboard` bundle `9.06 kB` / `2.86 kB` gzip vs prior `371.44 kB` Recharts).

---

## 1. Automated `pytest` Suite (`65 / 65 PASSED`)

Command executed: `.\.venv\Scripts\python.exe -m pytest backend/tests tests -q`

| Test Module | Passed / Total | Verified Coverage |
|---|---:|---|
| `backend/tests/test_api.py` | `15 / 15` | `/api/health`, `/api/model/metrics`, `/api/analyze`, headline+content/headline-only sensitivity, 422 bounds, 503 degraded mode without leaks, history CRUD, separate `headline` & `content` + legacy migration, rate limit |
| `backend/tests/test_api_upgrade.py` | `5 / 5` | Parameterized server `/api/history` filtering (`q`, `prediction`), 4-mode sorting, `/api/history/export` JSON & UTF-8 BOM CSV downloads (`scope=all|page`, default `include_content=false`, CSV formula neutralization), SQLite WAL pragma + indexes + thread concurrency, `/api/model/metrics` `dataset_audit` check, FastAPI `/` SPA HTML + static MIME types + `/api/status` & `/api/health` JSON + path traversal & `/api/*` 404 isolation |
| `backend/tests/test_history_relation.py` | `11 / 11` | Separate `headline`/`content` persistence, uncertainty/explanation/`relation_model_version` storage, legacy null compatibility, standalone `POST /api/relation` |
| `tests/test_calibration_and_leakage.py` | `6 / 6` | Disjoint 3-way calibration (`fit_eval_overlap_count == 0`, `temporal_leakage_fixed: true`), group-disjoint inner folds, metadata column exclusion, 3-way triage, bilingual summaries, branding parity |
| `tests/test_explainability.py` | `6 / 6` | Whole-word Bangla tokenization, linear attribution weights/directions, English/OOV/<25w flags, non-overwriting lexical overlap warning |
| `tests/test_ml_pipeline.py` | `9 / 9` | Bangla normalization, deduplication & near-duplicate isolation, leak-free splits, fail-closed missing models, real Excel loading |
| `tests/test_relation_stress.py` | `2 / 2` | Synthetic 50-pair swapped-Real stress test (`100.0%` flagged without altering model verdict), paraphrased matching resilience |
| `tests/test_sample_loader.py` | `4 / 4` | Full `2,000 Fake + 2,000 Real` record loading with all 10 columns preserved, alternating `Fake -> Real`, API submission |
| `tests/test_ultimate_verification.py` | `7 / 7` | Dataset audit & `Article ID 1417` date anomaly check, Joblib SHA-256 & round-trip checks, Bangla morphology stemming, nested `SGKF(5)` & Platt ECE verification |

---

## 2. Live Full-Stack Integration Suite (`45 / 45 PASSED`)

Command executed: `npm.cmd run integration` (`no-model` 14/14 + `real-model` 31/31)

- Verified CORS headers, degraded/loaded `/api/health`, `/api/model/metrics`, 422 payload guards, 503 error hygiene, dual-model inference with 3-state Relation triage & Bangla/English XAI, separate `headline`/`content`, and alternating 4-click sample loader (`Fake -> Real -> Fake -> Real`).

---

## 3. Frontend Unit, Component, Linter & Build Verification (`60 / 60 PASSED`)

1. **`npm.cmd run test` (`node --test tests/*.test.mjs`):** **`13 / 13 PASSED`** (branding immutability, supervisor separation, `formatConfidencePct` 99.9% cap & `clampBarWidth`, React Router SPA navigation).
2. **`.\node_modules\.bin\vitest.cmd run`:** **`47 / 47 PASSED`** across 8 files (`i18nParity.test.js`, `highlightBanglaTokens.test.js`, `i18n.test.jsx`, `theme.test.jsx`, `ui.test.jsx`, `upgrades.test.jsx`, `bilingual.test.jsx`, `routing.test.jsx`).
3. **`npm.cmd run lint` (`oxlint`):** **`Found 0 warnings and 0 errors`** (`44` files, `104` rules).
4. **`npm.cmd run build` (`vite build`):** Clean build (`673ms`), offline `@fontsource` WOFF2/WOFF assets bundled locally, `Dashboard` async chunk **`9.06 kB` (`2.86 kB` gzip)**.

---

## 4. Live Headless Browser E2E Verification (`14 / 14 PASSED`)

Command executed: `$env:PLAYWRIGHT_CHANNEL='msedge'; npm.cmd --prefix tests\e2e test`

- Baseline (`9 / 9`): `analyze.spec.js` (2), `history.spec.js` (1), `language.spec.js` (2 — global `bn`/`en` across all 9 routes, About/Footer parity, and independent 3-mode News Content Translation), `relation.spec.js` (2), `theme.spec.js` (2).
- Upgrades (`5 / 5` in `upgrades.spec.js`):
  1. Full analysis submission -> inline Bangla Unicode `<mark>` XAI highlights + Legend visible on `/result/:id` (`0` console errors).
  2. Standalone Relation mode (`/analyze`) -> experimental caveat, `Possibly Unrelated` triage displayed cleanly without creating History DB rows.
  3. History server search/sort + CSV export (`include_content=false` default, HTTP `200`, BOM & query match).
  4. Methodology visuals (corpus overview, generalization bars, SVG reliability curve, candidate comparison, confusion matrices), Dashboard SVG Donut, `390×844` mobile & Dark theme overflow check (`scrollWidth <= innerWidth + 1`, `0` console/page errors across all 8 routes).
  5. Direct `http://127.0.0.1:8000/` UI check -> loads React app (`<nav aria-label="Main">`), switches to `/dashboard`, reloads SPA route without 404, submits analysis through `/analyze` → `/result/:id`, and confirms `/api/health` & `/api/status` JSON responses with `0` failed requests (`status >= 400`).
