# BanglaNewsGuard — Objectives (`docs/OBJECTIVES.md`)

**Baseline:** v0.2.0-upgrade (commit `2d28c2c`, tag `v0.2.0-upgrade`), 2026-12-03.
**Sources:** the master-prompt objectives as recorded in
`docs/title-defense/OBJECTIVES_AND_SCOPE.md` (§§1–2) and
`docs/final-defense/FINAL_PROJECT_REPORT.md` (Ch. 1, §§1.4–1.5), and the
actual implementation they map to. No supervisor, batch, or institutional
information has been added beyond what those documents state; where the
two sources word an objective differently, both wordings are shown and
the difference is noted.

---

## 1. Aim

> To design, implement, evaluate, and validate **BanglaNewsGuard** — a
> local-first, explainable Bangla news analysis web application that
> independently classifies Fake/Real patterns and Headline–Content
> consistency on an audited dataset while communicating model reasoning,
> calibrated uncertainty, and honest limitations.
> — `docs/final-defense/FINAL_PROJECT_REPORT.md`, Ch. 1 §1.4

The title-phase wording (`docs/title-defense/OBJECTIVES_AND_SCOPE.md` §1)
says the same thing in shorter form: a local-first web system that
analyses a Bangla headline and article, returns a fake/real classification
and a headline–content consistency judgement, explains each prediction
with the words that influenced it, and warns the user when confidence is
low — with every result evaluated reproducibly on the BanglaFakeNews2025
v3 dataset.

## 2. Specific objectives

The final report (Ch. 1 §1.5) states six objectives, O1–O6. The
title-phase document states nine (O1–O9); the table below aligns them.
"Demonstrated by" cites the implementation as it exists at the baseline,
not as planned.

| # (final report) | Objective | Demonstrated by (baseline implementation) | Title-phase # |
|---|---|---|---|
| **O1** | Audit `BanglaFakeNews2025 v3` (SHA-256 hashes, record counts, missing values, duplicates, `Relation`/`F-Type` coverage, length/date/category anomalies) without altering raw files. | `docs/DATASET_AUDIT.md`; `ml/reports/dataset_audit.json`; `ml/reports/dataset_statistics.csv`. Raw files in `data/raw/` preserved untouched; audit counts verified (4,000 rows, 0 missing per column, 13 normalised duplicates removed → 3,987). | O1 |
| **O2** | Build a unified Bangla Unicode-preserving preprocessing and text-combination pipeline shared identically across training and inference, keeping metadata outside model features. | `ml/preprocess.py` (`clean_bangla_text`, `combine_text`); `ml/features.py` token pattern `(?u)[\w\u0980-\u09FF]+` preserving Bangla vowel signs/hasanta; `ml/predict_v2.py` uses the same functions at inference. Leakage fields (Domain, Source, Relation, F-Type) excluded from features. | (part of O2/O3) |
| **O3** | Train and compare Module A (Content-Only LogReg baseline, Headline+Content LogReg candidate, Linear SVM) and Module B (Headline–Content `Related`/`Unrelated`) across random stratified, source-grouped, and time-based splits. | `ml/experiments.py`; `ml/reports/fake_real_evaluation.json` (8 Module A variants × 4 splits); `ml/reports/relation_evaluation.json`; `ml/artifacts/` (8 artifacts + metadata). Production: Module A `fake-real-v3-sigmoid` (95.24% random, 29.17% grouped, 87.41% time uncalibrated); Module B `relation-paired-v2` (98.62% random). | O2, O3 |
| **O4** | Implement Module C deterministic linear coefficient / SVM margin / calibrated explanations and Module D validation-calibrated uncertainty warnings (`conf < 0.55`, `OOV > 0.50`, `< 25` words) behind explicit `prediction_status` badges. | `ml/explain.py` (`explain_prediction`, `assess_uncertainty`, `assess_relation_triage`, `build_bilingual_explanation_summary`); `ml/reports/calibration_thresholds.json` (`confidence_threshold` 0.55, `oov_threshold` 0.5, `short_input_words` 25, `overlap_threshold` 0.42); API fields `explanation_fake_real`, `explanation_relation`, `explanation_summary_en/bn`, `uncertainty`. | O4, O5 |
| **O5** | Build a responsive, Bangla-first (with English toggle) React + FastAPI + SQLite web application covering analysis, results, history, dashboard, methodology, limitations, references, and about views. | `frontend/src/App.jsx` (9 routes + 404); `backend/app/` (FastAPI, SQLAlchemy, SQLite); `frontend/src/i18n.jsx` (Bangla default, `localStorage` key `bng-lang`). **Partial:** Bangla dictionary covers nav/Home/Analyzer/Result/footer only — Methodology, Limitations, References, Dashboard, History, About are mostly hardcoded English; **no dark mode**; **no Settings page**. See `docs/V1_GAP_ANALYSIS.md` §§14–15. | O6, O7 |
| **O6** | Validate system reliability and security via automated `pytest`, cross-platform live integration tests, lint/production builds, browser verification, and reproducible figures. | 47 pytest functions across 7 files; `tests/integration_live.py` + `scripts/run_integration_tests.py` (44 claimed); `vite build`; `oxlint`; `docs/figures/`. **Gaps:** no frontend tests at all; the 27 Playwright E2E tests claimed in `docs/TEST-REPORT.md` are **UNVERIFIED — no Playwright files exist in the tree**. See `docs/V1_GAP_ANALYSIS.md` §21. | O8 |
| — | Produce complete academic documentation and title-defense materials. | Title-phase objective O9 (not numbered in the final report's O1–O6): `docs/title-defense/` (17 files), `docs/final-defense/` (report, Q&A, presentation, demo script), plus the root `docs/` set. This document set is part of closing that objective. | O9 |

### Notes on the two objective lists

- The final report's O1–O6 are a consolidation of the title-phase O1–O9:
  title-phase O6 (backend) + O7 (frontend) became final-report O5;
  title-phase O8 (testing) became final-report O6; title-phase O9
  (documentation) is stated in the final report's Chapter 9 summary rather
  than as a numbered objective.
- The final report's O4 mentions "`< 20` chars" as an additional short-input
  condition and "6 explicit `prediction_status` badges". The 0.55 / 0.50 /
  25-word thresholds are verified in `ml/reports/calibration_thresholds.json`
  and `ml/explain.py` (per the audit); the `< 20` chars condition and the
  exact badge list were **not independently verified against `ml/explain.py`
  in this docs track** — see `docs/V1_GAP_ANALYSIS.md` §8 for the verified
  status list (Normal / Low Confidence / Insufficient Text / High OOV /
  Language Mismatch).
- The final report's O4 wording ("SVM margin … explanations") reflects
  comparison models; the production explanation path is Logistic
  Regression coefficient attribution (`ml/explain.py`).

## 3. Success criteria (title-phase, §6)

The project succeeds at handover if:

1. The application runs locally and an analysis completes end-to-end.
2. Both models are trained and evaluated with reproducible, reported
   metrics (not placeholders).
3. Explanations are derived from the trained model, not fabricated.
4. Every test that is claimed to pass has actually run and passed.
5. The limitations (dataset size, Relation/Label correlation, length
   signal, no transformer baseline, local-only) are stated in the
   documentation and in the defense.
6. No result screen claims "VERIFIED TRUE", "PROVEN FAKE", 100%
   accuracy, or world-first novelty.

**Status against the criteria at the baseline** (assessed from the audit,
not re-executed here): criteria 1, 2, 3, 5, 6 are met in the shipped tree.
Criterion 4 is **partially unverified**: the 47 pytest functions and 44
integration tests are present in the tree and reported passing, but the 27
Playwright E2E tests claimed in `docs/TEST-REPORT.md` have no files in the
tree and cannot be reproduced as-is. That gap is recorded in
`docs/V1_GAP_ANALYSIS.md` §21 and must be closed by the testing track
(create the suite or correct the report) — this docs track does not edit
`TEST-REPORT.md`.

## 4. What the objectives deliberately exclude

(From `docs/title-defense/OBJECTIVES_AND_SCOPE.md` §4 and final-report
Ch. 1 §1.6; see also `docs/SCOPE_AND_LIMITATIONS.md`.)

- Factual verification of claims / live web crawling / "VERIFIED TRUE"
  or "PROVEN FAKE" labels.
- BanglaBERT / transformer models as production models (optional
  experiment only; CPU-only production).
- English or translated data in production models.
- User accounts / authentication; paid hosting / cloud multi-user
  deployment; Docker / Kubernetes / microservices.
- Social-media / image / video analysis (text-only scope).

## 5. Attribution as stated in the tree

- Student: **Md. Rafiul Karim, Student ID 241-15-442, Batch 66** —
  as stated on the cover of `docs/final-defense/FINAL_PROJECT_REPORT.md`
  and in `docs/title-defense/OBJECTIVES_AND_SCOPE.md`.
- Supervisor / co-supervisor: **Nazia Nuzhat** (Lecturer, Dept. of CSE,
  DIU) and **Chayti Saha** — as stated in
  `docs/final-defense/FINAL_PROJECT_REPORT.md`. These names are the user's
  own, recorded in the final report; this docs track did not invent or
  verify them against any external source.
- No DIU thesis template was supplied in the tree, so template compliance
  of any objective statement against an official template is
  **UNVERIFIED** (see `docs/THESIS_CHAPTER_MAPPING.md`).
