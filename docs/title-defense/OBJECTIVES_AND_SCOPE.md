# Objectives and Scope

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Supervisor | Nazia Nuzhat, Lecturer, Dept. of CSE, DIU |
| Date | December 2026 |

---

## 1. Aim

To design and develop **BanglaNewsGuard**, a local-first web system that
analyses a Bangla news headline and article, returns a fake/real
classification and a headline–content consistency judgement, explains
each prediction with the words that influenced it, and warns the user
when confidence is low — with every result evaluated reproducibly on the
BanglaFakeNews2025 v3 dataset.

## 2. Specific objectives

| # | Objective | How it is demonstrated |
|---|---|---|
| O1 | Audit the BanglaFakeNews2025 v3 dataset and publish verified numbers (hashes, counts, duplicates, Relation/F-Type coverage, dates, lengths). | `docs/DATASET_AUDIT.md`, `backend/ml/reports/dataset_audit.json` |
| O2 | Train and compare a **content-only baseline** and a **headline + content production candidate** for fake/real classification (TF-IDF + Logistic Regression; Linear SVM as comparison). | Milestone 2 experiment report with metrics tables |
| O3 | Train a separate **headline–content consistency model** (Related / Unrelated) using only records with valid Relation labels. | Milestone 2 report; confusion matrix; class-wise metrics |
| O4 | Implement **explainability** via Logistic Regression coefficient contributions (top influential words per prediction). | Result page "Explanation" section; API field |
| O5 | Implement **uncertainty warnings** for low-confidence and out-of-distribution inputs. | Result page warning banner; API field |
| O6 | Build a **FastAPI + SQLite backend** (health, model metrics, analyse, history endpoints) with validation, error handling and rate limiting. | Running backend; OpenAPI docs; pytest suite |
| O7 | Build a **React + Vite + Tailwind CSS frontend** (Home/Dashboard, Analysis, Result, History, About, Methodology pages), Bangla-first with an English option, responsive and accessible. | Running frontend; production build; lint |
| O8 | Verify the whole system with automated tests and a written test plan; fix genuine problems before delivery. | `TEST_PLAN.md`; test reports |
| O9 | Produce complete academic documentation and title-defense materials. | `docs/title-defense/` (this folder) |

## 3. Scope — what is included

- **Language:** Bangla text only. Translated English datasets are
  excluded from the Bangla-only production models.
- **Inputs:** one headline (max 500 characters) + one article (max
  20,000 characters), submitted through the web form or the API.
- **Module A — Fake/Real classification:** binary, labels Fake (0) /
  Real (1). Production candidate uses headline + content; content-only
  model is the baseline for comparison.
- **Module B — Headline–Content consistency:** binary, labels Related /
  Unrelated, trained only on records with explicit Relation labels.
- **Module C — Explainability:** per-prediction influential words from
  the trained Logistic Regression coefficients; shown with the explicit
  caveat that influential words are not factual evidence.
- **Module D — Uncertainty:** low-confidence warning and
  out-of-distribution notice; confidence is displayed as a model score,
  never as a guarantee of truth.
- **System:** monolithic full-stack web app (React frontend, FastAPI
  backend, SQLite history the user can clear). Local execution on
  Windows 11 / Ubuntu; no GPU, no paid APIs, no external LLM.
- **Evaluation:** stratified holdout (seed 42), duplicate-group
  separation, source-grouped and time-based splits where feasible;
  accuracy, precision, recall, macro-F1, per-class F1, confusion
  matrices.
- **Documentation:** proposal, literature review, methodology,
  architecture, requirements, diagrams, test plan, references,
  presentation outline, speaker notes, defense Q&A, final completion
  report.

## 4. Scope — what is explicitly excluded

| Excluded | Reason |
|---|---|
| Factual verification of claims | Requires external knowledge / fact-checking; out of scope for a text-classification project. |
| BanglaBERT / transformer models as production models | GPU and memory cost on an 8 GB laptop; optional experiment only if time and memory permit. |
| English or translated data in production models | Would mix languages and weaken the Bangla-only claim. |
| User accounts / authentication | Unnecessary for a local, single-user screening tool. |
| Paid hosting / cloud deployment | Local execution is the required baseline; optional free-tier deployment only after local validation. |
| Social-media / image / video analysis | Text-only scope; multimodal detection is a different project. |
| Real-time crawling of news sites | The system analyses text the user submits; it does not scrape the web. |
| Docker / Kubernetes / microservices | Unnecessary infrastructure for a monolithic student project. |

## 5. Deliverables

1. Running BanglaNewsGuard web application (local).
2. Trained model artifacts (`ml/artifacts/`) with metadata.
3. Dataset audit (`docs/DATASET_AUDIT.md`,
   `backend/ml/reports/dataset_audit.json`).
4. Milestone 2 evaluation report (metrics, confusion matrices).
5. Backend test suite (pytest), frontend lint + production build,
   API integration tests.
6. User-facing docs: README, installation guide, user manual, API
   documentation, deployment guide, troubleshooting guide.
7. Academic docs: this `docs/title-defense/` set (16 files).
8. Final completion report (`docs/FINAL_PROJECT_COMPLETION_REPORT.md`).

## 6. Success criteria

The project succeeds if, at handover:

- the application runs locally and an analysis completes end-to-end;
- both models are trained and evaluated with reproducible, reported
  metrics (not placeholders);
- explanations are derived from the trained model, not fabricated;
- every test that is claimed to pass has actually run and passed;
- the limitations (dataset size, Relation/Label correlation, length
  signal, no transformer baseline, local-only) are stated in the
  documentation and in the defense;
- no result screen claims "VERIFIED TRUE", "PROVEN FAKE", 100%
  accuracy, or world-first novelty.

## 7. Known limitations (carried from the dataset audit)

These are constraints on what the project can claim, not defects to hide:

1. **Small dataset** — 4,000 articles. Results generalise cautiously.
2. **Relation/Label correlation** — all 536 Unrelated headlines are in
   the fake file; the real file is 100% Related. Module B may partly
   learn fake-vs-real style rather than pure mismatch.
3. **Length signal** — median content 250 words (real) vs 53 words
   (fake). Length alone separates the classes well; the evaluation must
   check how far the models rely on it.
4. **Noisy Category labels** — 24 distinct raw values vs 12 claimed
   (trailing whitespace/tabs, truncated strings). Category is never a
   model feature; it is used only for audit grouping.
5. **Date anomaly** — one row is dated 2026-12-18, outside the claimed
   2021–2025 range.
6. **Duplicate rows** — 3 exact + 6 normalised duplicates in the real
   file; 0 exact + 6 normalised in the fake file; 0 cross-label overlap.
   Duplicates are removed before splitting and groups are kept apart.
7. **Article IDs restart per file** — IDs are not globally unique and
   are never used as features.
8. **Single language, single dataset, single split family** — no
   external test set exists yet; generalisation to unseen publishers is
   assessed with grouped splits, not assumed.

---

*Metric values (measured 2026-12-02, seed 42): Module A random split — production LogReg headline+content 94.74% accuracy / 94.73 macro-F1 vs content-only baseline 94.99% / 94.98; source-grouped split 24.51% (limitation, see PROPOSED_METHODOLOGY §5); time-based split 83.17%. Module B random split — 98.12% accuracy / 96.06 macro-F1. Full tables: `ml/reports/EXPERIMENTS.md`.*
