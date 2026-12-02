# Project Proposal

## BanglaNewsGuard — Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection

| Field | Detail |
|---|---|
| Project title | Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection |
| Project name (system) | BanglaNewsGuard |
| University | Daffodil International University (DIU) |
| Department | Department of Computer Science and Engineering (CSE) |
| Project type | Individual Development Project (Final Year Project) |
| Student | Md. Rafiul Karim |
| Student ID | 241-15-442 |
| Supervisor | Nazia Nuzhat, Lecturer, Dept. of CSE, DIU |
| Co-supervisor | Chayti Saha, Lecturer, Dept. of CSE, DIU |
| Date | December 2026 |
| Approval status | Title Phase Evaluation submitted 08-12-2026 (Fall 2026) — supervisor signature pending evaluation |

> **Official template note (updated 2026-12-02).** An earlier draft of this
> proposal predated access to the current official DIU CSE Title Phase
> templates. Those official templates have since been obtained and filled in
> `BanglaNewsGuard_Title_Phase_Evaluation_Report.docx` (and `.pdf`) and
> `BanglaNewsGuard_Title_Phase_Presentation.pptx`, using the verified details
> supplied by the student (Md. Rafiul Karim, ID 241-15-442, Fall 2026).

---

## 1. Background

Bangla is spoken by more than 200 million people, and Bangladesh has one of
the fastest-growing online news and social-media audiences in South Asia.
News now reaches readers mainly through Facebook pages, online portals and
messaging apps, where a sensational headline can travel far before the
article behind it is ever read. When a headline misrepresents its article —
or when an article is fabricated, satirical or altered — readers can be
misled about health, politics, religion and public safety, and the harm is
done before any correction arrives.

Automated fake-news detection for English is a mature research area, but
Bangla remains a low-resource language for this task. The first large
public resource, BanFakeNews (Hossain et al., 2020), contained roughly
50,000 articles and was heavily imbalanced; its successor BanFakeNews-2.0
(Shibu et al., 2025) grew to 60,000 articles (47,000 authentic, 13,000
fake). More recently, a small, balanced, fully labelled dataset —
BanglaFakeNews2025, version 3 — was published on Mendeley Data (DOI:
10.17632/c6hf7g5f3t.3, CC BY 4.0): 4,000 articles, 2,000 real and 2,000
fake, covering 2021–2025, with extra labels that earlier datasets do not
provide — a headline–content **Relation** label (Related / Unrelated) and
a fake-news **F-Type** label (Fabricated / Satire / Altered / Clickbait).

Most published Bangla systems stop at a single binary verdict and give the
user no reason for it. This project builds a complete, usable web system
that (A) classifies an article as fake-like or real-like, (B) separately
judges whether the headline matches the article, (C) explains *which words*
pushed the model toward its decision, and (D) warns the user when the
model is uncertain. It is an undergraduate development project: the goal
is a working, honestly evaluated system, not a new foundation model.

## 2. Problem Statement

See `PROBLEM_STATEMENT.md` for the full statement. In short: Bangla
readers have no lightweight, local, explainable tool that checks both the
truthfulness signals of an article *and* whether its headline matches its
content, and existing research systems are rarely delivered as usable
software with honest evaluation on a verified dataset. BanglaNewsGuard
addresses that gap.

## 3. Motivation

1. **Reader harm is real and local.** Misleading Bangla headlines and
   fabricated articles circulate widely on social media in Bangladesh;
   ordinary readers need a first-pass screening aid, not another
   fact-checking article they will never read.
2. **Headline mismatch is a distinct problem.** Clickbait and manipulated
   headlines can mislead even when the article body is largely true.
   Detecting mismatch is a separate, under-studied task that the
   BanglaFakeNews2025 Relation labels make possible.
3. **Black-box verdicts are not trustworthy.** A system that says "fake"
   without reasons cannot be questioned, corrected or defended. Showing
   the influential words makes the system auditable and teaches the user
   what to look for.
4. **Low-resource, honest engineering.** A student laptop (8 GB RAM, no
   GPU) can run TF-IDF + Logistic Regression. Choosing lightweight,
   reproducible methods — and reporting their limits — is the defensible
   engineering decision for this context.

## 4. Aim

To design and develop **BanglaNewsGuard**, a local-first web system that
analyses a Bangla news headline and article, returns a fake/real
classification and a headline–content consistency judgement, explains
each prediction with the words that influenced it, and warns the user
when confidence is low — with every result evaluated reproducibly on the
BanglaFakeNews2025 v3 dataset.

## 5. Specific Objectives

1. Audit the BanglaFakeNews2025 v3 dataset (hashes, row/label
   reconciliation, duplicates, Relation and F-Type coverage, date and
   length analysis) and publish the findings in `docs/DATASET_AUDIT.md`.
2. Train and compare a **content-only baseline** and a **headline +
   content production candidate** for fake/real classification
   (TF-IDF + Logistic Regression, with Linear SVM as comparison).
3. Train a separate **headline–content consistency model**
   (Related / Unrelated) using only records with valid Relation labels.
4. Implement **explainability** via Logistic Regression coefficient
   contributions, showing the most influential words for each prediction.
5. Implement **uncertainty warnings** for low-confidence and
   out-of-distribution inputs.
6. Build a **FastAPI + SQLite backend** and a **React + Vite + Tailwind
   CSS frontend** delivering the full workflow (analyse, result, history,
   methodology pages).
7. Verify the system with automated tests (backend pytest, frontend lint
   and production build, API integration tests) and a written test plan.
8. Document the system and prepare the DIU title-defense materials in
   `docs/title-defense/`.

## 6. Proposed Methodology

A summary; the full methodology is in `PROPOSED_METHODOLOGY.md`.

1. **Milestone 0 — Audit.** Verify dataset files, reconcile counts,
   analyse duplicates, Relation/F-Type coverage, sources, domains and
   dates. (Already completed; see `docs/DATASET_AUDIT.md` and
   `backend/ml/reports/dataset_audit.json`.)
2. **Milestone 1 — Proposal and literature comparison.** This document
   set; compare BanFakeNews, BanFakeNews-2.0, manipulated-news detection
   (Akther et al., 2025), LSTM-ensemble work (Rinky et al., 2025) and
   LIME (Ribeiro et al., 2016) with the proposed system.
3. **Milestone 2 — ML experiments.** Stratified holdout (seed 42),
   duplicate-group separation, source-grouped and time-based splits
   where feasible; report accuracy, precision, recall, macro-F1,
   per-class F1 and confusion matrices. *Measured 2026-12-02 (seed 42,
   3,987 rows after de-duplication; full tables in
   `ml/reports/EXPERIMENTS.md`): Module A random split — production
   LogReg headline+content 94.74% accuracy / 94.73 macro-F1, content-only
   baseline 94.99% / 94.98, Linear SVC 95.99% / 95.99. Source-grouped
   split — LogReg collapses to 24.51% accuracy (fake recall 0.35%), which
   is reported as a limitation, not hidden. Time-based split — LogReg
   83.17% / SVC 89.99%. Module B random split — LogReg 98.12% accuracy /
   96.06 macro-F1 (Unrelated F1 93.21).* 
4. **Milestones 3–5 — Backend, frontend, integration.** FastAPI
   endpoints (`GET /api/health`, `GET /api/model/metrics`,
   `POST /api/analyze`, history endpoints); React frontend; end-to-end
   verification.
5. **Milestone 6 — Testing and security review.** Test plan execution,
   input validation, rate limiting, no path/traces leaked.
6. **Milestone 7 — Documentation and defense preparation.**
7. **Milestone 8 — Final local release and handover.**

## 7. Scope and Limitations

**In scope:** Bangla text only; fake/real classification; headline–content
consistency; coefficient-based explanations; uncertainty warnings; local
deployment on a student laptop; SQLite history the user can clear.

**Out of scope / limitations:**

- The dataset is small (4,000 articles) and balanced by construction; it
  does not represent the real-world prevalence of fake news.
- All 536 Unrelated headlines occur in the fake file, and the real file is
  100% Related — so the consistency model may partly learn fake-vs-real
  style rather than pure mismatch. This confound is reported, not hidden.
- Real articles are much longer than fake ones (median content 250 vs 53
  words), so article length is a strong signal the models may exploit.
- Category labels are noisy (24 distinct raw values vs 12 claimed);
  one row is dated 2026-12-18, outside the claimed 2021–2025 range.
- No BanglaBERT or other transformer baseline is required; it is an
  optional experiment only if memory and time permit.
- The system is a screening aid. It never proves factual truth and must
  never display labels such as "VERIFIED TRUE" or "PROVEN FAKE".
- Local-only deployment; no user accounts, no paid APIs, no external LLM.

## 8. Expected Outcomes

1. A running BanglaNewsGuard web application (local URL + API docs URL).
2. Two evaluated models (fake/real; headline–content consistency) with
   reproducible metrics and confusion matrices.
3. A dataset audit report with verified numbers.
4. Automated test suites that actually run and pass.
5. Complete academic documentation, including this proposal, a test plan,
   and title-defense presentation materials.
6. A final completion report (`docs/FINAL_PROJECT_COMPLETION_REPORT.md`).

## 9. Technical Feasibility

- **Data:** available and audited (4,000 labelled articles, CC BY 4.0).
- **Compute:** TF-IDF + Logistic Regression trains in minutes on an
  8 GB RAM CPU laptop; no GPU needed.
- **Software:** all open-source (Python 3.12, scikit-learn, FastAPI,
  React, SQLite). No paid API keys or external LLM services.
- **Existing code:** a working frontend (React 19 + Vite + Tailwind v4),
  backend (FastAPI + SQLite) and ML pipeline (preprocessing, training,
  prediction, dataset audit) already exist in the repository and are
  preserved and extended — not rewritten from scratch.
- **Risk:** the main risks are dataset-size limits and the
  Relation/Label correlation above; both are handled by honest reporting
  and by evaluating with grouped splits rather than by claiming more
  than the data supports.

## 10. Preliminary References

Full, verified references are in `REFERENCES.md`. Key works:

- Hossain, Rahman, Islam & Kar (2020), *BanFakeNews*, LREC 2020.
- Shibu et al. (2025), *From Scarcity to Capability* (BanFakeNews-2.0),
  IndoNLP 2025.
- Akther, Alam & Debnath (2025), *Automatic detection of manipulated
  Bangla news*, Natural Language Processing Journal, 100155.
- Rinky et al. (2025), *Bengali Fake News Detection: A Multi-Layered
  LSTM Ensemble Approach*, QPAIN 2025.
- Ribeiro, Singh & Guestrin (2016), *"Why Should I Trust You?"* (LIME),
  KDD 2016.
- Pedregosa et al. (2011), *Scikit-learn: Machine Learning in Python*,
  JMLR 12.
- BanglaFakeNews2025 v3, Mendeley Data, DOI 10.17632/c6hf7g5f3t.3.

---

*Metadata note: Student and supervisor identification fields above were supplied
by the student (Md. Rafiul Karim, ID 241-15-442; Supervisor Nazia Nuzhat,
Lecturer; Co-Supervisor Chayti Saha, Lecturer; Submission Date 08-12-2026;
Fall 2026). Supervisor signature and formal departmental approval remain
pending the Title Phase evaluation.*
