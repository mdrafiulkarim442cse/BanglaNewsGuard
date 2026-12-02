# Repository Audit — BanglaNewsGuard

**Audit Date:** 2026-12-02  
**Repository Path:** `C:\Users\RaFi\Downloads\banglanewsguard (1)`  
**Project Title:** Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection  
**Student:** Md. Rafiul Karim (ID: 241-15-442)  
**Supervisor:** Nazia Nuzhat, Lecturer, Dept. of CSE, DIU  
**Co-Supervisor:** Chayti Saha, Lecturer, Dept. of CSE, DIU  

---

## 1. Executive Summary

Before extending and finalizing **BanglaNewsGuard** for the DIU CSE Title Phase and Final Project Defense, the existing repository was audited end-to-end. The repository already contains a solid working core: the verified primary dataset (`BanglaFakeNews2025 v3`), dataset audit and ML experiment scripts, four trained `.joblib` artifacts, a FastAPI backend (`backend/app/`), a React 19 + Vite + Tailwind v4 frontend (`frontend/`), unit and browser tests, and 16 preliminary title-defense Markdown files.

This audit preserves all working assets—never deleting original datasets or overwriting functional baselines unnecessarily—while identifying concrete technical, UI, cross-platform, and academic gaps that must be completed for full Master Execution Prompt compliance.

---

## 2. Existing Components (Preserved & Verified)

| Area | Existing Files | Observed Status |
|---|---|---|
| **Raw Dataset** | `data/raw/Bangla_Real_News_Dataset.xlsx`, `Bangla_Fake_News_Dataset.xlsx` | Present, 2,000 Real + 2,000 Fake rows; English translations kept separate in `data/raw/english/`. |
| **ML Pipeline** | `ml/preprocess.py`, `ml/audit_dataset.py`, `ml/experiments.py`, `ml/explain.py`, `ml/predict_v2.py`, `ml/train.py` | Whole-word Bangla tokenizer fix applied (`[\w\u0980-\u09FF]+`); 4 artifacts trained (`fake_real_production.joblib`, `fake_real_content_only.joblib`, `fake_real_svc.joblib`, `relation.joblib`). |
| **ML Reports** | `ml/reports/dataset_audit.json`, `fake_real_evaluation.json`, `relation_evaluation.json`, `EXPERIMENTS.md` | Real holdout metrics across random stratified, source-grouped (Domain), and time-based splits. |
| **Backend API** | `backend/app/main.py`, `api/routes.py`, `services/predictor.py`, `services/history.py`, `schemas.py`, `config.py`, `db.py` | FastAPI monolith with `/api/health`, `/api/model/metrics`, `/api/analyze`, `/api/history`, `/api/history/{id}`, `/api/statistics`, rate limiting, and fail-closed 503 behavior. |
| **Frontend UI** | `frontend/src/pages/Home.jsx`, `Analyzer.jsx`, `Result.jsx`, `History.jsx`, `Dashboard.jsx`, `Methodology.jsx`, `About.jsx` | Working React 19 + Vite + Tailwind v4 app (deliberately retained instead of rewriting in Next.js to preserve working tested code). |
| **Tests & Scripts** | `backend/tests/test_api.py`, `tests/test_ml_pipeline.py`, `tests/test_explainability.py`, `tests/integration_live.py`, `start.bat`, `scripts/*.ps1/.bat` | Unit test suite + live integration suite + Windows startup helpers. |
| **Title Defense Docs** | `docs/title-defense/` (16 Markdown files + newly added official DIU DOCX/PDF/PPTX) | Comprehensive drafts covering proposal, lit review, architecture, diagrams, and Q&A. |

---

## 3. Gaps & Defects Identified in Audit

1. **Missing Dataset Audit Outputs Requested by Brief:**
   - `backend/ml/reports/dataset_audit.json` and `backend/ml/reports/dataset_statistics.csv` were missing (audit outputs only existed at `ml/reports/dataset_audit.json` and `docs/DATASET_AUDIT.md`).
2. **Missing Evaluation Visualizations (`docs/figures/` & `docs/results/`):**
   - No Matplotlib/Seaborn figures existed for dataset distributions, cross-split model comparisons, confusion matrices, calibration reliability curves, or top TF-IDF feature weights.
3. **Windows Integration Script Incompatibility (`scripts/run_integration_tests.py`):**
   - `scripts/run_integration_tests.py` hardcoded Linux paths (`.venv/bin/python`, `/tmp/bng-int-*.db`, and `["npm", ...]`), causing live integration tests to fail on Windows 11.
4. **Frontend Page & Localization Gaps:**
   - Dedicated **Project Limitations** (`/limitations`) and **References** (`/references`) routes listed in Section 6 of the specification were absent as standalone pages.
   - `Dashboard.jsx` referenced an outdated report path (`ml/reports/evaluation_report.txt` instead of `ml/reports/EXPERIMENTS.md`).
   - `History.jsx` lacked a UI button to invoke the existing `DELETE /api/history` (clear all history) API endpoint.
   - Secondary pages (`Methodology`, `Dashboard`, `History`, `About`) lacked full Bangla-first localization when switching the UI to Bangla, and the Result disclaimer text did not display the exact Bangla warning wording alongside the English notice.
5. **Unfilled Personal Details in Title-Defense Markdown Files:**
   - All 16 files under `docs/title-defense/` still contained `[STUDENT NAME]`, `[STUDENT ID]`, and `[SUPERVISOR NAME]` placeholders.
6. **Missing Final Defense Package (`docs/final-defense/`):**
   - No Chapter 1–9 Final Project Report (`.md`/`.docx`/`.pdf`), Final Defense PowerPoint (`.pptx`) + speaker notes + viva Q&A + demo script + checklist, or `PROJECT_EXPLANATION_IN_BANGLA.md` existed yet.
7. **Missing Environment & Fresh Test Execution on Current Machine:**
   - No `.venv` existed on the local machine yet, so all suites (`pytest`, `run_integration_tests.py`, `npm run lint`, `npm run build`, and live UI checks) must be re-executed and freshly recorded after fixes.

---

## 4. Remediation Plan

1. **ML & Audit Upgrade:** Update `ml/audit_dataset.py` to write `backend/ml/reports/dataset_audit.json` and `backend/ml/reports/dataset_statistics.csv`, add `ml/generate_charts.py` for reproducible figures in `docs/figures/` and tabular summaries in `docs/results/`, and re-run both audit and experiment scripts.
2. **Cross-Platform Backend & Frontend Fixes:** Fix `scripts/run_integration_tests.py` for Windows + Linux; add `/limitations` and `/references` pages, Clear All History action, updated `Dashboard` note, and comprehensive Bangla/English localization in `frontend/`; verify `pytest`, `oxlint`, `vite build`, and live integration tests.
3. **Final Defense Package & Handover:** Populate student/supervisor metadata in `docs/title-defense/`, capture live app screenshots, build the full `docs/final-defense/` report (Ch. 1–9), Final Defense `.pptx` + speaker notes + Q&A + demo script, `PROJECT_EXPLANATION_IN_BANGLA.md`, and update `docs/FINAL_PROJECT_COMPLETION_REPORT.md` and `TEST-REPORT.md` strictly with verified post-edit evidence.
