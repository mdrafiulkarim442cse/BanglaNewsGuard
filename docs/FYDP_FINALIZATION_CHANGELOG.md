# BanglaNewsGuard v1.0 — FYDP Finalization Changelog (`docs/FYDP_FINALIZATION_CHANGELOG.md`)

**Project:** BanglaNewsGuard **v1.0** — A Machine Learning-Based Bangla Fake News Detection System  
**Developer / Author:** Md. Rafiul Karim (ID: 241-15-442, Batch 66, Dept. of CSE, Daffodil International University)  
**Date:** 2026-12-03  
**Scope:** Academic FYDP & Thesis Finalization (Section 1A Audit Reliability Fixes, Local Demo Stability, Data Integrity, Consistent Presentation, Documentation Consistency)  
**Preserved Models & Datasets:** `fake-real-v3-sigmoid` (`fake_real_production.joblib`), `relation-paired-v2` (`relation.joblib` / `headline_consistency.joblib`), and original `data/raw/*.xlsx` files preserved bit-for-bit unmodified.

---

## Summary of Implemented Improvements

### Task A — Reproducible SciPy Pinning (`ml/requirements.txt`)
- **Change:** Pinned `scipy==1.17.1` explicitly in [`ml/requirements.txt`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/ml/requirements.txt#L1-L9) immediately below `scikit-learn==1.5.2` (matching the verified working `.venv` runtime) without modifying the active `.venv` or retraining any `.joblib` artifact.
- **Verification:** Installed both [`ml/requirements.txt`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/ml/requirements.txt#L1-L9) and [`backend/requirements.txt`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/backend/requirements.txt) into an isolated clean virtual environment (`%TEMP%\bng-repro-venv`), verified `pip check` (`No broken requirements found.`), verified `sklearn`, `scipy`, `numpy`, `pandas`, `fastapi` imports, and cleaned up the temporary directory.

### Task B — Vite `--bypass-lock` Lock Conflict Fix (`scripts/run_integration_tests.py`)
- **Change:** Added `_vite_supports_bypass_lock(frontend_dir)` in [`scripts/run_integration_tests.py`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/scripts/run_integration_tests.py#L60-L68) to probe whether the installed Vite CLI supports `--bypass-lock` (true on Vite `8.4.0`), appending `--bypass-lock` cleanly when spawning the isolated `:15173` test frontend server in [`run_mode()`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/scripts/run_integration_tests.py#L107-L110).
- **Benefit:** `scripts/run_integration_tests.py` now runs reliably in both `no-model` and `real-model` modes even while the local `:5173` Vite dev server remains running, without disturbing the user's live development process.

### Task C — Single-Source-of-Truth Percentage Formatting (`99.9%` Display Cap)
- **Added Utility:** Created [`frontend/src/utils/formatConfidence.js`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/frontend/src/utils/formatConfidence.js#L1-L28) exporting `formatConfidencePct(value)` (capping values `>= 99.9%` at `'99.9%'`, flooring `<= 0.1%` at `'0.1%'`, returning `'—'` on `null`/`undefined`/`NaN`/booleans/empty strings) and `clampBarWidth(value)`.
- **Unified Components:** Refactored [`frontend/src/components/ui.jsx`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/frontend/src/components/ui.jsx#L106-L138), [`frontend/src/components/HistoryTable.jsx`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/frontend/src/components/HistoryTable.jsx#L34-L36), and [`frontend/src/pages/Dashboard.jsx`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/frontend/src/pages/Dashboard.jsx#L76-L80) to consume `formatConfidencePct` identically, removing the inconsistent `Math.round(score * 100)` display bug that rendered `100%` in History/Dashboard. Raw API/DB probabilities remain untouched.
- **Unit Tests:** Added [`frontend/tests/formatConfidence.test.mjs`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/frontend/tests/formatConfidence.test.mjs) and wired `"test": "node --test tests/*.test.mjs"` in [`frontend/package.json`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/frontend/package.json).

### Task D — Separate Headline/Content Persistence & Lossless SQLite History Reload
- **Schema & Safe Migration:** Added nullable `details_json: Mapped[str | None] = mapped_column(Text, nullable=True)` to `AnalysisRecord` in [`backend/app/models.py`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/backend/app/models.py#L14-L33) and added `("details_json", "TEXT")` idempotent `ALTER TABLE` migration in [`backend/app/db.py`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/backend/app/db.py#L18-L34). Backed up `backend/data/app.db` (`7` existing legacy rows preserved intact).
- **Separate Field Persistence & Details Serialization:** Updated [`backend/app/services/history.py`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/backend/app/services/history.py#L10-L58) with `_serialize_details()` and `parse_details()`, and updated [`backend/app/api/routes.py`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/backend/app/api/routes.py#L143-L244) so `/api/analyze` persists `headline=payload.headline` and `content=payload.content or ""` separately (stopping `headline + " " + content` concatenation into SQLite `content`) and `GET /api/history/{record_id}` restores `model_calibration_method`, `prediction_status`/`prediction_statuses`, full `relation` triage fields (`relation_assessment`, `matched_terms`, `missing_terms`), `explanation_fake_real`, `explanation_relation`, bilingual `explanation_summary_en`/`bn`, `uncertainty`, and `possible_mismatch_warning` (while falling back cleanly for legacy `details_json = NULL` records).
- **Frontend Result Hydration:** Updated [`frontend/src/pages/Result.jsx`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/frontend/src/pages/Result.jsx#L19-L57) to hydrate all persisted analysis details on `/result/:id` reload or refresh, plus updated the legacy fallback message ([`Result.jsx`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/frontend/src/pages/Result.jsx#L149-L157)).
- **Tests:** Added `test_history_stores_headline_and_content_separately_and_migrates_legacy_db` in [`backend/tests/test_api.py`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/backend/tests/test_api.py#L294-L386) and aligned [`tests/integration_live.py`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/tests/integration_live.py#L163-L168) to verify separate empty/body `content` and restored explanations.

### Task E — React SPA Navigation Fix (`frontend/src/pages/Home.jsx`)
- **Change:** Replaced `<a href="/dashboard">` with `<Link to="/dashboard">` in [`frontend/src/pages/Home.jsx`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/frontend/src/pages/Home.jsx#L64-L66) to avoid full browser page reloads when navigating to `/dashboard`.
- **Unit Test:** Added [`frontend/tests/navigation.test.mjs`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/frontend/tests/navigation.test.mjs).

### Task F — Thesis & Defense Documentation Consistency
- Synchronized current-system Markdown documentation, editable `.docx` report tables/paragraphs, and editable `.pptx` slide deck text against `ml/reports/*.json` (`fake-real-v3-sigmoid`, `relation-paired-v2`, disjoint 3-way `1,913 / 638 / 638`, `SGKF(5)` Pooled OOF `50.51%`, `22`-domain `LOGO` `50.01%`, `200`-pair swapped Real `96.5%`, `scipy==1.17.1`, `101` post-finalization checks). See [`docs/FYDP_DOCUMENTATION_CONSISTENCY_REPORT.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/FYDP_DOCUMENTATION_CONSISTENCY_REPORT.md).
