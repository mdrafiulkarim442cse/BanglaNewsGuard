# Final Defense Presentation Outline — Bangla NewsGuard

**Project Title:** Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection  
**Student:** Md. Rafiul Karim (ID: 241-15-442)  
**Supervisor:** Nazia Nuzhat, Lecturer, Dept. of CSE, DIU  
**Co-Supervisor:** Chayti Saha, Lecturer, Dept. of CSE, DIU  
**University:** Daffodil International University (DIU), Department of CSE  
**Reporting Period:** Fall 2026  

> **Deck File:** `docs/final-defense/presentation/BanglaNewsGuard_Final_Defense_Presentation.pptx` (and `.pdf`)  
> **Target Timing:** 12–15 minutes presentation + Q&A  

---

## Slide Plan (24 Slides — Complete DIU Final Defense Structure)

| # | Slide Title | Key Visual / Content | Time |
|---|---|---|---|
| 1 | **Title Slide** | Full title, Bangla NewsGuard, Student & Supervisors, DIU CSE | 0:20 |
| 2 | **Project Background & Motivation** | Bangla online news scale + 2 harms + 13.4% Unrelated evidence | 0:45 |
| 3 | **Problem Statement & Research Question** | Formal 4-module task definition + ethical boundary + single RQ | 0:45 |
| 4 | **Aim & Specific Objectives (O1–O6)** | Aim banner + O1–O6 alignment with Title Phase commitments | 0:45 |
| 5 | **Literature Review (Verified Research)** | Synthesis table: BanFakeNews 2020, 2.0 2025, Akther 2025, Rinky 2025, LIME 2016 | 1:00 |
| 6 | **Research Gap & Contribution** | 5-row Gap-to-Solution matrix + honest undergraduate positioning | 0:45 |
| 7 | **Proposed System Overview (Modules A–D)** | Dual classification + linear coefficient XAI + calibrated uncertainty | 0:45 |
| 8 | **System Architecture (Manageable Monolith)** | React 19 + Vite UI <-> FastAPI REST API <-> ML Pipelines & SQLite | 0:45 |
| 9 | **Primary Dataset: BanglaFakeNews2025 v3** | DOI `10.17632/c6hf7g5f3t.3`, CC BY 4.0, schema, English excluded | 0:40 |
| 10 | **Dataset Audit Findings & Overview Chart** | Embedded `docs/figures/dataset_overview.png` + SHA-256 & anomalies | 1:00 |
| 11 | **Data Preprocessing & Leakage Prevention** | Shared `clean_bangla_text` & `combine_text`, 13 dups removed, metadata excluded | 0:45 |
| 12 | **Machine Learning Methodology & Calibration** | Whole-word tokenizer, val `C=3.0` / `conf=0.55` / `overlap=0.42`, Platt/Isotonic calibration, Near-Dup, `StratifiedGroupKFold`, `GroupKFold`, `LOGO`, Time excl. `1417` | 0:50 |
| 13 | **Module A — Fake/Real, Calibration & Length Diagnostics** | Content-Only, H+C, `C=3.0`, Platt/Isotonic, Word+Char, SVM, `StratifiedGroupKFold(5)`, Long-Fake error rates | 0:50 |
| 14 | **Module B — Paired Consistency, Within-Fake & Swap Stress** | Paired `relation-paired-v2` (`98.62%`), Within-Fake (`94.99%` / BalAcc `96.28%`), `Earki.com` `98.3%` bias, `100.0%` non-overwriting warning | 0:45 |
| 15 | **Explainable AI & 6 Statuses (Modules C & D)** | Embedded `docs/figures/top_tfidf_features.png` + SVM/calibrated XAI + `< 0.55` / `OOV > 0.50` / `<25w` + 6 statuses | 0:50 |
| 16 | **Actual Experimental Results (Charts & Matrices)** | `model_comparison_splits.png`, `publisher_confounding.png`, `relation_distribution.png` | 1:00 |
| 17 | **Calibration & Generalization Analysis** | Embedded `calibration_reliability.png` + Platt random ECE `0.0181` (vs `0.1065`) + LOGO `2.31%` / `0.19%` collapse | 0:50 |
| 18 | **Live Web Application Showcase (UI Screenshots)** | Real screenshots: Home (BN), Analyzer, Result with Paired Card, Overlap Score & Status Warnings | 0:50 |
| 19 | **Full App Pages: Methodology, Limitations, References & History** | Real screenshots: `/methodology`, `/limitations` (§15 statuses), `/references`, `/dashboard` | 0:40 |
| 20 | **Testing, QA & Security Verification** | Real test summary: 49 pytest + 7 frontend unit + 45 integration + oxlint/vite build (**101 post-finalization** + 44 v1.0 E2E) | 0:45 |
| 21 | **Live Demonstration Plan** | Exact live workflow + safe fallback plan | 0:30 |
| 22 | **Honest §15 Limitations & Ethical Disclaimers** | Strict classification: Fixed/Mitigated vs Dataset-Intrinsic (`29.17%` grouped, Earki `98.3%`), Needs New Data, Outside Scope | 0:50 |
| 23 | **Conclusion, Future Work & References** | Key takeaways, BanglaBERT/LIME/external test future roadmap, [1]–[7] citations | 0:45 |
| 24 | **Thank You / Questions** | Md. Rafiul Karim (241-15-442) — ready for committee viva | 0:15 |
