# Research Gap and Contribution

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Date | December 2026 |

---

## 1. Honest framing

This is an **undergraduate development project**, not a claim of a
breakthrough. It does not claim to be the world's first Bangla
fake-news system, and it does not claim 100% novelty. Bangla fake-news
detection has an established literature (BanFakeNews 2020,
BanFakeNews-2.0 2025, manipulated-news detection 2025, LSTM ensembles
2025). The contribution of this project is specific, bounded and
checkable: it is the **combination** of four capabilities in one
working, explainable, locally runnable system, evaluated honestly on a
newly available, fully audited dataset. Each gap below is stated so that
an examiner can verify whether the project actually closes it.

## 2. Identified gaps

### Gap 1 — No explainable, end-user Bangla system

Prior work publishes datasets and benchmark numbers. BanFakeNews (2020)
and BanFakeNews-2.0 (2025) are dataset-and-benchmark papers; Rinky et
al. (2025) is a model paper. None ships a web application an ordinary
reader can use, and none explains an individual prediction to the user.
A reader who is told only "fake" has no reason to believe the system
and no way to learn what to look for.

**How this project addresses it:** BanglaNewsGuard is a complete web
application (React frontend, FastAPI backend) whose result page shows,
for every prediction, the words that most influenced it, derived from
the trained model's own coefficients.

### Gap 2 — Headline–content mismatch is labelled but unused

BanglaFakeNews2025 v3 is the first Bangla dataset (in this project's
review) to carry an explicit headline–content **Relation** label
(Related / Unrelated) for every article — 3,464 Related, 536 Unrelated
— yet no published work found in the review builds a consistency
checker on it. Clickbait and manipulated headlines are a distinct harm
from fabricated bodies, and a fake/real classifier alone cannot catch a
misleading headline on a mostly true article.

**How this project addresses it:** Module B is a separate
Related/Unrelated classifier trained only on records with valid
Relation labels, reported with its own metrics and confusion matrix.

### Gap 3 — No honest evaluation of the small-data, CPU-friendly regime

Published results use 50,000–60,000 articles and GPU models (BERT
F1 87%, LLM F1 89% in Shibu et al., 2025). A student, a teacher or a
small newsroom has neither the data nor the GPU. What a TF-IDF +
Logistic Regression model achieves on 4,000 balanced articles — and how
much of that comes from the article-length signal (median 250 vs 53
words) rather than content — is not established in the literature.

**How this project addresses it:** Milestone 2 compares a content-only
baseline against a headline+content candidate and a Linear SVM, and
reports random-split, duplicate-group-separated, source-grouped and
time-based results separately, so the reader can see what generalises
and what does not.

### Gap 4 — Dataset quality is assumed, not audited

Prior papers report headline dataset sizes; they rarely publish a
full audit (duplicates, label coverage, date anomalies, category noise,
length distributions). This project found real problems by auditing:
24 raw Category values vs 12 claimed, a row dated 2026-12-18, duplicate
rows, and Article IDs that restart per file.

**How this project addresses it:** a published dataset audit
(`docs/DATASET_AUDIT.md`, `backend/ml/reports/dataset_audit.json`)
with verified numbers, and a training pipeline that removes duplicates
before splitting and keeps duplicate groups apart.

### Gap 5 — Uncertainty is never communicated

Classifiers output a probability, and interfaces display it as a fact.
No Bangla system in the review warns the user when confidence is low
or the input is unlike the training data.

**How this project addresses it:** Module D — explicit low-confidence
and out-of-distribution warnings on the result page, and a standing
notice that the output is a model estimate, not verification.

## 3. Actual contribution (what this project adds)

| # | Contribution | Evidence |
|---|---|---|
| C1 | A working, local-first, explainable Bangla news analysis web system (Modules A–D) | Running app; `docs/`; test reports |
| C2 | Headline–content consistency classification on Relation labels, with its own evaluation | Milestone 2 report |
| C3 | Headline+content vs content-only comparison, isolating the value of the headline | Milestone 2 report |
| C4 | A published, reproducible audit of BanglaFakeNews2025 v3 | `docs/DATASET_AUDIT.md` |
| C5 | Coefficient-based explanations that are deterministic and faithful to the production model, with a documented reason for preferring them over LIME perturbation for Bangla | Methodology + result page |
| C6 | Grouped evaluation (duplicate-group, source-grouped, time-based) instead of a single random split | Milestone 2 report |

## 4. What this project does NOT claim

- **Not the first** Bangla fake-news detector (BanFakeNews, 2020, predates
  it by years).
- **Not the most accurate** system (transformer/LLM benchmarks on 60k
  articles report higher F1; this project trades accuracy for
  explainability, CPU cost and local deployment).
- **Not a fact-checker.** The system estimates whether an article
  *looks like* the fake or real articles it was trained on. It cannot
  verify a claim.
- **Not a proof of generalisation.** With 4,000 articles and a
  Relation/Label correlation (all Unrelated headlines are fake), the
  results are a measured, bounded claim — and the bounds are reported
  alongside the numbers.

## 5. Comparison with the closest prior work

| Aspect | BanFakeNews-2.0 (Shibu et al., 2025) | Rinky et al. (2025) | **BanglaNewsGuard (this project)** |
|---|---|---|---|
| Dataset | 60,000 articles | 11,839 articles | 4,000 articles (BanglaFakeNews2025 v3) |
| Model | BERT / LLM (QLoRA) | Multi-layer LSTM ensemble | TF-IDF + Logistic Regression; Linear SVM comparison |
| Headline–content check | No | No | Yes (Module B) |
| Explanation | No | No | Yes — coefficient contributions (Module C) |
| Uncertainty warning | No | No | Yes (Module D) |
| Deliverable | Dataset + benchmark | Model paper | Working local web system + audit + docs |
| Compute | GPU-scale | GPU/deep learning | CPU, 8 GB RAM laptop |

## 6. How the contribution will be judged

An examiner can verify the contribution without trusting the author's
word: run the app, submit a headline and article, read the explanation,
check the warning behaviour on a short or odd input, read the audit
numbers, and reproduce the Milestone 2 metrics from the saved
predictions. If any of those fail, the contribution fails with them —
which is the point of making the claim this concrete.

---

*Metrics (measured 2026-12-02, seed 42): Module A random split — production LogReg 94.74% accuracy / 94.73 macro-F1; source-grouped split 24.51% (the generalisation gap is itself a finding); time-based split 83.17%. Module B random split — 98.12% accuracy / 96.06 macro-F1. Full tables: `ml/reports/EXPERIMENTS.md`.*
