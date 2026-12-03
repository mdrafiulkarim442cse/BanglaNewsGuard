# BanglaNewsGuard — Thesis Chapter Mapping (`docs/THESIS_CHAPTER_MAPPING.md`)

**Baseline:** v0.2.0-upgrade (commit `2d28c2c`, tag `v0.2.0-upgrade`), 2026-12-03.
**Purpose:** map the master prompt's 7-chapter thesis outline to the
actual final report, `docs/final-defense/FINAL_PROJECT_REPORT.md`, so a
supervisor can see what exists, what moved, and what still needs a
decision. This document does **not** restructure the report — it maps it.

**Sources:** `docs/final-defense/FINAL_PROJECT_REPORT.md` (table of
contents, §§1.4–1.8, Ch. 9), `docs/V1_GAP_ANALYSIS.md` (§24),
`docs/REFERENCE_PROJECT_AUDIT.md` (§8).

---

## 1. The two outlines side by side

### 1.1 The master prompt's 7-chapter outline

1. Introduction
2. Literature Review
3. Dataset & Methodology
4. System Design
5. Results
6. Limitations / Future Work
7. Conclusion

### 1.2 The actual final report — 9 chapters, different order

`docs/final-defense/FINAL_PROJECT_REPORT.md` (verified from its table of
contents and headings):

| Chapter | Actual title | Location |
|---|---|---|
| Ch. 1 | Introduction | line 167 |
| Ch. 2 | Literature Review | line 207 |
| Ch. 3 | Requirements Analysis | line 241 |
| Ch. 4 | System Design and Architecture | line 267 |
| Ch. 5 | Dataset and Methodology | line 394 |
| Ch. 6 | Implementation | line 445 |
| Ch. 7 | Experimental Results and Discussion | line 471 |
| Ch. 8 | Testing and Validation | line 538 |
| Ch. 9 | Conclusion and Future Work | line 552 |
| — | References and Appendices | line 571 |
| — | Preliminary Pages (cover, declaration, etc.) | line 5 |

Cover page (per the report): **Md. Rafiul Karim, Student ID 241-15-442,
Batch 66**; supervisor **Nazia Nuzhat**; co-supervisor **Chayti Saha**
(as stated in the report; see `docs/OBJECTIVES.md` §5).

## 2. Chapter-by-chapter mapping

| Prompt chapter | Maps to (actual report) | Fit | Notes |
|---|---|---|---|
| **1. Introduction** | **Ch. 1 Introduction** (§1.1 Background, §1.2 Problem Statement, §1.3 Motivation, §1.4 Aim, §1.5 Specific Objectives O1–O6, §1.6 Project Scope, §1.7 Expected Contributions, §1.8 Report Organization) | **Direct match** | Content is present and complete as written. Note the problem statement cites 536/4,000 (13.4%) Unrelated headlines. |
| **2. Literature Review** | **Ch. 2 Literature Review** (§2.1 onwards; BanFakeNews (Hossain et al. 2020, ~50,000 articles) etc.) | **Direct match** | References are listed under "References and Appendices" (7 verified references, incl. the dataset DOI 10.17632/c6hf7g5f3t.3). Whether the review satisfies the supervisor's depth expectation is a supervisor judgement, not verifiable from the tree. |
| **3. Dataset & Methodology** | **Ch. 5 Dataset and Methodology** | **Match, but moved later** | In the prompt outline this is chapter 3; in the actual report it is chapter 5, after Requirements (Ch. 3) and System Design (Ch. 4). Content: dataset governance (audit, hashes, dedup) and ML methodology. The standalone docs `docs/DATASET_AUDIT.md`, `docs/DATA_DICTIONARY.md`, `docs/ML_METHODOLOGY.md`, `docs/MODEL_EVALUATION.md` support this chapter. |
| **4. System Design** | **Ch. 4 System Design and Architecture** (+ **Ch. 6 Implementation**) | **Match, split across two chapters** | Design (Ch. 4: architecture, UML/DFD/ERD) is separated from Implementation (Ch. 6: software implementation with live UI screenshots). The prompt's single "System Design" chapter would need to absorb both, or the supervisor must accept the split. Supporting docs: `docs/SYSTEM_ARCHITECTURE.md`, `docs/DATABASE_DESIGN.md`, `docs/API_DOCUMENTATION.md`. |
| **5. Results** | **Ch. 7 Experimental Results and Discussion** | **Direct match (renamed)** | Presents experimental results, figures, and error analysis. Supporting docs: `docs/MODEL_EVALUATION.md`, `docs/ERROR_ANALYSIS.md`, `ml/reports/*.json`, `docs/figures/`. Note: the honest (grouped) results are in Ch. 7 as well — confirm they stay prominent in any restructure. |
| **6. Limitations / Future Work** | **Ch. 9 Conclusion and Future Work** (§9.2 Honest Limitations & Strict §15 Classification; §9.3 Future Work — 3 items) | **Partial match — merged with Conclusion** | The prompt wants Limitations/Future Work as its own chapter (6) before the Conclusion (7). The actual report folds limitations + future work into Ch. 9 *with* the conclusion. The full limitation matrix lives in `docs/PROJECT_LIMITATIONS.md` and `docs/DATASET_LIMITATIONS.md`; the summary docs are `docs/SCOPE_AND_LIMITATIONS.md` and `docs/FUTURE_WORK.md`. |
| **7. Conclusion** | **Ch. 9 Conclusion and Future Work** (§9.1 Project Summary and Achieved Objectives) | **Partial match — merged with Ch. 6** | The conclusion (§9.1) shares a chapter with limitations and future work. A standalone conclusion chapter does not exist. |

### 2.1 Chapters in the actual report with no prompt equivalent

| Actual chapter | Content | What to do with it under the 7-chapter outline |
|---|---|---|
| **Ch. 3 Requirements Analysis** | System requirements specification | Fold into Ch. 1 (Introduction/Scope) or Ch. 4 (System Design) as a requirements section. The title-phase `docs/title-defense/REQUIREMENTS_SPECIFICATION.md` is its source. |
| **Ch. 8 Testing and Validation** | Testing and QA validation summary | Fold into Ch. 5 (Results) as a validation section, or keep as an appendix. Supporting docs: `docs/TEST-REPORT.md` (note the unverified Playwright claim — see §4), `docs/INSTALLATION_GUIDE.md`, `docs/USER_MANUAL.md`. |

### 2.2 Coverage check (is anything missing?)

- **All seven prompt topics are covered** in the actual report — nothing
  is absent as a topic. The gap is **structure, not content**: 9 chapters
  in a different order, with two extra chapters (Requirements, Testing)
  and one merged chapter (Limitations + Future Work + Conclusion).
- The report's own §1.8 (Report Organization) describes the 9-chapter
  structure; it does not mention the 7-chapter outline.
- Accompanying `.docx` / `.pdf` versions exist alongside the Markdown
  (`docs/final-defense/BanglaNewsGuard_Final_Project_Report.docx/.pdf`).
  If the report is restructured, those generated files must be regenerated
  too — they were **not** regenerated by this docs track.

## 3. DIU template compliance — UNVERIFIED

**No DIU thesis template file was supplied in the tree.** There is no
`.docx` template, no template PDF, no formatting specification, and no
departmental guideline document anywhere in the repository (checked by
the audit: `docs/REFERENCE_PROJECT_AUDIT.md` §10.6; `docs/V1_GAP_ANALYSIS.md`
§24).

Therefore **template compliance is unverified**. Specifically, this
document cannot confirm:

- Required chapter order, numbering, or titles per the DIU CSE FYDP
  template (if the template mandates the 7-chapter outline, the current
  9-chapter report does not comply; if it does not mandate it, the
  9-chapter report may be fine).
- Cover page / declaration / approval page / acknowledgement formats.
- Heading styles, fonts, margins, line spacing, page numbering.
- Citation style and reference formatting requirements.
- Figure/table numbering and caption conventions.
- Appendix requirements.

The final report *is structured as* a DIU report (cover page, chapters,
references), but "looks like a DIU report" is not evidence of template
compliance.

## 4. What a supervisor would need to check

1. **Chapter structure:** does the department require the 7-chapter
   outline (Intro, Lit Review, Dataset & Methodology, System Design,
   Results, Limitations/Future Work, Conclusion), or is the 9-chapter
   structure (with Requirements Analysis and Testing and Validation as
   separate chapters) acceptable? This is the single biggest decision.
   If the 7-chapter outline is required, Ch. 3 and Ch. 8 need folding
   (§2.1) and Ch. 9 needs splitting into Limitations/Future Work and
   Conclusion.
2. **Template:** provide the official DIU FYDP thesis template (or
   confirm there is none and the current formatting is acceptable), then
   check the report against it — cover page, declarations, headings,
   citations, figure/table numbering.
3. **Numbers to verify in the report:** the headline metrics (Module A
   95.24% random / 29.17% grouped / 50.01% LOGO; Module B 98.62% random;
   calibration ECE 0.0181) trace to `ml/reports/*.json` — spot-check at
   least the grouped numbers, since they are the ones most often dropped
   in summaries. Note the report's Ch. 9 §9.1 claims "**94/94** passing
   automated QA checks" — that figure differs from the 47 + 44 + 27 = 118
   claimed in `docs/TEST-REPORT.md` and from the 103 in the README's stale
   Tests section; the testing track owns reconciling these counts, and a
   supervisor should ask which count is current. The 27 Playwright tests
   are unverified (no suite in the tree).
4. **Two small number notes in the report:** Ch. 1 §1.7 cites LOGO
   Facebook Page 2.59% / Earki.com 0.38%, while the evaluation report
   gives 2.31% / 0.19% for the same folds (`docs/MODEL_EVALUATION.md`
   §2B; `ml/reports/fake_real_evaluation.json`). The discrepancy is
   **unresolved** in the tree — flag it for the author to reconcile
   (possibly different model variants or rounding/reporting stages).
   Also, Ch. 1 §1.7 says Module B within-Fake is "94.99% / 96.28%
   Balanced Acc" — that matches the reports (accuracy 94.99%, balanced
   accuracy 96.28%).
5. **Attribution:** confirm the supervisor/co-supervisor names and the
   student's ID/batch on the cover page are correct (they are as stated
   in the report; this mapping did not verify them externally).
6. **Generated files:** if any restructuring is agreed, regenerate the
   `.docx` and `.pdf` in `docs/final-defense/` and the defense
   presentation (`docs/final-defense/presentation/`) so they match the
   Markdown.

## 5. Recommendation (for the parent agent / coordinator)

Do **not** silently restructure the final report to 7 chapters without a
supervisor decision: the 9-chapter structure is coherent, complete, and
already defended in the report's own §1.8, and restructuring risks
introducing inconsistencies between the Markdown, the `.docx`/`.pdf`, and
the presentation. The cheapest compliant path is to (a) ask the supervisor
whether 9 chapters are acceptable, and (b) if not, fold Ch. 3 and Ch. 8
and split Ch. 9 as mapped in §2.1, then regenerate all derived files.
