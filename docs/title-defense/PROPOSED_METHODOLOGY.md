# Proposed Methodology

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Date | December 2026 |

---

## 1. Overview

The project follows eight ordered milestones (M0–M8). Each milestone
ends with its checks run, its results saved, and its genuine problems
fixed before the next begins. The methodology has four parts: data
governance (M0), ML experiments (M2), software construction (M3–M5),
and verification + documentation (M6–M8). Milestone 1 (proposal and
literature comparison) is this document set.

## 2. Milestones

| Milestone | Work | Exit evidence |
|---|---|---|
| M0 — Repository and dataset audit | Inspect repo; verify dataset files (hash, size); reconcile rows/labels; duplicates; Relation/F-Type coverage; source/domain/date analysis | `docs/DATASET_AUDIT.md`; `backend/ml/reports/dataset_audit.json` |
| M1 — Proposal and literature comparison | This document set; verify every citation by search | `docs/title-defense/` (16 files) |
| M2 — ML experiments and evaluation | Train/compare models A and B; grouped evaluation; calibration check | Experiment report with metrics tables |
| M3 — Backend implementation | FastAPI endpoints, validation, rate limiting, OpenAPI, SQLite history | Running backend; pytest suite |
| M4 — Frontend implementation | React pages, Bangla-first + English option, responsive, accessible | Production build; lint |
| M5 — Full integration | End-to-end analysis flow; error states | Integration test report |
| M6 — Testing, bug fixing, security review | Test plan execution; input limits; no leaked paths/traces | `TEST_PLAN.md` results |
| M7 — Documentation and defense preparation | User docs; defense materials | `docs/` complete |
| M8 — Final local release and handover | Final report; zip; handover | `docs/FINAL_PROJECT_COMPLETION_REPORT.md` |

## 3. Data governance (M0 — completed)

- **Source.** BanglaFakeNews2025 v3, Mendeley Data,
  DOI 10.17632/c6hf7g5f3t.3, CC BY 4.0.
  Original files: `Bangla_Real_News_Dataset.xlsx`,
  `Bangla_Fake_News_Dataset.xlsx` (in `data/raw/`).
  Translated English datasets are **excluded** from the Bangla-only
  production models.
- **Verification.** File hash and size; row and label reconciliation;
  missing-value inspection; exact-duplicate and normalised-text
  duplicate analysis; cross-label duplicate analysis; Relation-label
  coverage; F-Type coverage; source/domain distribution; publication
  date analysis.
- **Audit results (verified numbers).** 4,000 articles: 2,000 Real
  (Label 1) + 2,000 Fake (Label 0), 2021–2025. Relation: Related 3,464
  / Unrelated 536; all Unrelated are in the fake file; the real file is
  100% Related. F-Type: real all "Not Applicable"; fake Fabricated
  1,418 / Satire 524 / Altered 30 / Clickbaits 28. Duplicates: real
  3 exact + 6 normalised; fake 0 exact + 6 normalised; 0 cross-label
  overlap. One row dated 2026-12-18 (outside the claimed range). Raw
  Category has 24 distinct values (trailing whitespace/tabs, truncated
  strings) vs 12 claimed. Median content length: 250 words (real) vs
  53 words (fake). Article IDs restart per file (not globally unique).
- **Preservation.** Original files are never modified. No record is
  silently discarded: duplicates are removed *before* splitting and
  the removal is counted and reported; the 2026-12-18 row is flagged
  in the audit and excluded from time-based splits, not deleted from
  the archive.

## 4. Text preparation (identical for training and inference)

One combined-text function is used for both training and inference, so
the model can never see differently-prepared text at serving time:

```
combined = headline + "\n" + content        # production candidate (A)
combined = content                          # content-only baseline (A)
```

- **Preprocessing** (`ml/preprocess.py`): Unicode NFC normalisation;
  URL and HTML removal; Bangla characters (U+0980–U+09FF), digits,
  dates and negations preserved; no stopword removal (negation words
  carry signal).
- **Missing values:** a missing headline is treated as an empty string;
  a missing content is treated as an empty string; a record with both
  empty is dropped from training and rejected (422) by the API.
- **Features:** TF-IDF over the combined text (word n-grams 1–2 and
  character n-grams, as selected in M2). **Never used as features:**
  Domain, Source, F-Type, Relation, Article ID. These fields may be
  used for audit grouping only.

## 5. Module A — Fake/Real classification

- **Models.** (A1) Content-only baseline; (A2) headline+content
  production candidate; both TF-IDF + Logistic Regression. **Comparison
  model:** Linear SVM on the same features and splits.
- **Splits.** Stratified random holdout with fixed seed **42**;
  duplicate-group separation (all copies of a normalised duplicate go
  to the same split); source-grouped evaluation where feasible;
  time-based evaluation where feasible (train on earlier years, test
  on later years). Random-split and group-split results are reported
  **separately** — a random split is never presented as proof of
  generalisation to unseen publishers.
- **Metrics.** Accuracy, precision, recall, macro-F1, per-class F1,
  confusion matrix. Primary metric: **macro-F1** (the dataset is
  balanced, but macro-F1 keeps the comparison honest against the
  imbalanced literature).
- **Results (measured 2026-12-02, seed 42, n_test = 798 random / 1,897 grouped / 2,448 time-based).**
  Random split: production LogReg headline+content 94.74% accuracy / 94.73 macro-F1
  (Fake F1 94.59, Real F1 94.88; Brier 0.0604); content-only baseline 94.99% / 94.98;
  Linear SVC 95.99% / 95.99. Source-grouped split: LogReg 24.51% accuracy / 19.90 macro-F1
  (fake recall 0.35% — 1,426 of 1,431 held-out fake articles called Real; Brier 0.5076),
  SVC 25.36%: the model does not generalise to unseen publishers and this is reported as a
  limitation. Time-based split: LogReg 83.17% / 83.10, SVC 89.99% / 89.99.

## 6. Module B — Headline–Content consistency

- **Data.** Only records with a valid, explicit Relation label are
  used. Available: 4,000 labelled rows (Related 3,464 / Unrelated
  536); missing labels: 0. No label is ever filled by assumption and
  no synthetic example is generated.
- **Model.** Separate TF-IDF + Logistic Regression classifier on
  headline + content (the mismatch signal lives in the *relationship*
  between the two texts).
- **Reporting.** Available labelled rows, class distribution, missing
  labels, train/test counts, class-wise precision/recall/F1, macro-F1,
  confusion matrix.
- **Known limitation (stated before any claim).** All Unrelated
  headlines occur in the fake file and the real file is 100% Related,
  so the consistency model may partly learn fake-vs-real style rather
  than pure mismatch. The evaluation reports per-class performance and
  the grouped splits; if the model is unreliable, that is reported
  before it is presented as a working classifier.
- **Results (measured 2026-12-02, seed 42, class_weight='balanced').**
  Random split (n_test = 798): 98.12% accuracy / 96.06 macro-F1
  (Unrelated F1 93.21, Related F1 98.91). Source-grouped split: 97.47% accuracy but
  macro-F1 49.36 — the test set contained only 5 Unrelated rows, so this split is
  uninformative for the minority class and is reported as unreliable. Time-based split:
  96.98% accuracy / 94.08 macro-F1.

## 7. Module C — Explainability

- **Method.** Logistic Regression coefficient contributions. For a
  prediction, each word present in the input receives a contribution
  `tfidf(word) × coefficient(word)`; the top positive and top negative
  contributors are shown, grouped by direction (words pushing toward
  Fake-like / toward Real-like, and the equivalent for Module B).
- **Why this method.** The production model is linear, so its
  coefficients are a faithful explanation — no surrogate approximation.
  It is deterministic and reproducible. LIME (Ribeiro et al., 2016)
  was considered and not adopted: Bangla word-perturbation is
  unreliable (removing a word can break neighbouring morphology) and
  LIME explanations vary with sampling. LIME remains a documented
  future-work option if a non-linear model is adopted.
- **Honesty rule.** The explanation section always states that
  influential words are *model* evidence, not factual evidence: a word
  that pushes the model toward "fake-like" does not prove the article
  is false.

## 8. Module D — Uncertainty and caution

- **Low confidence:** when the top-class probability is below a
  documented threshold, the result page shows an uncertainty warning
  and the confidence is labelled a *model score*.
- **Out-of-distribution:** very short inputs, inputs with almost no
  Bangla characters, or inputs far outside the training length range
  trigger a notice that the model was not trained on this kind of
  input.
- **Wording rule:** confidence is never displayed as a guarantee of
  truth; labels "VERIFIED TRUE" / "PROVEN FAKE" are never used. Every
  result carries the notice: *"This result is an automated model
  prediction, not independent verification of the news claim. Verify
  important information through reliable sources."*

## 9. Software methodology

- **Architecture:** manageable monolith — React frontend, FastAPI
  backend, SQLite. No Docker, Kubernetes or microservices.
- **Stack decision (documented):** the existing verified frontend is
  **React 19 + Vite + Tailwind CSS v4** (not Next.js/TypeScript).
  Rebuilding it in Next.js would discard working, tested code for no
  academic benefit; the choice is recorded here as a deliberate
  preservation decision, and Next.js is not claimed anywhere.
- **Backend:** Python 3.12, FastAPI + Pydantic, SQLAlchemy + SQLite,
  scikit-learn 1.5.2, joblib. Endpoints: `GET /api/health`,
  `GET /api/model/metrics` (added in M3), `POST /api/analyze`,
  history endpoints, `GET /api/statistics`. OpenAPI docs at `/docs`.
- **Configuration:** environment variables (`BNG_MODEL_PATH`,
  `BNG_DB_PATH`, `BNG_FRONTEND_ORIGIN`, `BNG_HISTORY_ENABLED`);
  CORS restricted to the configured frontend origin.
- **Testing:** backend pytest (health, model loading, predictions,
  both-models integration, empty/invalid input, missing model, error
  handling); frontend lint + production build; API integration tests;
  a test proving both headline and content reach the production
  pipeline. No test is reported as passed unless it ran and passed.

## 10. Reproducibility

- Fixed seed (42) for all splits; duplicate-group separation;
  `ml/artifacts/model.joblib` + `model_metadata.json` saved per model;
  evaluation reports and confusion-matrix figures saved under
  `ml/reports/`; dataset audit saved as
  `backend/ml/reports/dataset_audit.json`; every metric traceable to
  actual predictions.

---

*All metric slots in this document were filled from Milestone 2 results measured 2026-12-01
(see `ml/reports/EXPERIMENTS.md`, `ml/reports/fake_real_evaluation.json`,
`ml/reports/relation_evaluation.json`). No number is reported before it is measured.*
