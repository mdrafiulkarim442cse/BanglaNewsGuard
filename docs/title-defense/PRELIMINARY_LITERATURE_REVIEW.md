# Preliminary Literature Review

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Date | December 2026 |

> **Method note.** Every work cited below was verified by web search on
> 1 December 2026 (title, authors, venue, year, DOI/URL). Full citations
> are in `REFERENCES.md`. No work is cited from memory, and no finding is
> reported that the search results did not confirm. Where a result could
> not be confirmed from an authoritative source, it is not reported.

---

## 1. Introduction

This review covers four strands: (1) Bangla fake-news datasets and
benchmarks; (2) manipulated-news detection; (3) deep-learning approaches
to Bangla fake-news classification; (4) explainable AI for text
classification. The review ends with a synthesis table and the gap that
BanglaNewsGuard addresses (developed fully in
`RESEARCH_GAP_AND_CONTRIBUTION.md`).

## 2. Bangla fake-news datasets and benchmarks

### 2.1 BanFakeNews — the first large resource (Hossain et al., 2020)

Hossain, Rahman, Islam and Kar introduced **BanFakeNews**, an annotated
dataset of approximately 50,000 Bangla news articles, published at LREC
2020 (pp. 2862–2871; arXiv:2004.08789). Authentic news was collected from
22 popular mainstream news portals; fake news was gathered from
fact-checking sources. The paper also built a benchmark classifier using
linguistic features. Its contribution was foundational: it made Bangla
fake-news detection a tractable supervised problem at all.

**Limits relevant to this project.** The dataset is heavily imbalanced
(about 97% authentic in the original release), it has no headline–content
consistency labels, no fake-type labels, and no explanation mechanism.
A classifier trained on it can look accurate by favouring the majority
class, which is why later work — including this project — reports
macro-F1 and per-class metrics rather than accuracy alone.

### 2.2 BanFakeNews-2.0 — scale and transformer benchmarks (Shibu et al., 2025)

Shibu and colleagues extended the resource as **BanFakeNews-2.0**,
presented at the First Workshop on Natural Language Processing for
Indo-Aryan and Dravidian Languages (IndoNLP 2025, pp. 100–107; ACL
Anthology ID 2025.indonlp-1.12). The dataset contains 60,000 articles —
47,000 authentic and 13,000 fake — across 13 categories, with 11,700
additional fake articles curated and validated from credible sources, and
a manually curated independent test set of 1,000 articles (460 fake,
540 authentic). Their benchmarks used fine-tuned BERT variants (F1 87%)
and large language models with QLoRA (F1 89%).

**Limits relevant to this project.** BanFakeNews-2.0 is a dataset-and-
benchmark paper: it does not deliver an end-user system, it does not
explain individual predictions, and it does not check headline–content
consistency. Its transformer/LLM benchmarks also assume GPU-scale
compute, which is out of scope for a student laptop. It does, however,
set the methodological bar this project is measured against: a curated
independent test set, and F1 (not accuracy) as the headline metric.

## 3. Manipulated-news detection — a knowledge-driven approach (Akther, Alam & Debnath, 2025)

Akther, Alam and Debnath published "Automatic detection of manipulated
Bangla news: A new knowledge-driven approach" in the *Natural Language
Processing Journal* (2025, article 100155). The work studies
**manipulated** Bangla news — authentic articles that have been altered —
using a knowledge-driven approach, and releases a balanced dataset of
authentic and manipulated news (5,000 authentic articles, with a matching
manipulated set; public Kaggle distribution).

**Relevance.** Manipulation (altered content) is one of the F-Type
categories in BanglaFakeNews2025 (Altered: 30 fake articles), and the
paper's central insight — that manipulation can be detected by checking
content against knowledge rather than by surface style alone — supports
this project's Module B: a headline that does not match its article is
itself a form of manipulation signal. The paper does not, however, build
a fake/real + consistency web system, and its specific performance
figures are not reproduced here because they were not confirmed from an
authoritative source during verification.

## 4. Deep-learning classification — LSTM ensemble (Rinky et al., 2025)

Rinky, Tusher, Rahman, Porag, Islam and Miah presented "Bengali Fake
News Detection: A Multi-Layered LSTM Ensemble Approach" at QPAIN 2025
(pp. 1–6; DOI 10.1109/QPAIN66474.2025.11171927). They trained an ensemble
of multi-layer LSTMs on a curated dataset of 11,839 Bangla articles
(6,000 authentic, 5,839 fake) drawn from mainstream Bangladeshi
journalism, with weighted prediction merging; the authors' project page
reports 82.43% accuracy.

**Limits relevant to this project.** The approach is a deep ensemble: it
needs more compute and more data than this project's lightweight design,
it offers no per-prediction explanation, and it does not address
headline–content consistency. It is useful as a comparison point showing
that deep models on ~12k Bangla articles reach the low-80s accuracy —
which sets a realistic expectation for what a small, balanced 4,000-
article dataset can support, and argues against expecting near-perfect
scores from this project's models.

## 5. Explainable AI for text classification — LIME (Ribeiro, Singh & Guestrin, 2016)

Ribeiro, Singh and Guestrin introduced **LIME** (Local Interpretable
Model-agnostic Explanations) in "Why Should I Trust You?": Explaining
the Predictions of Any Classifier", KDD 2016 (DOI
10.1145/2939672.2939778; arXiv:1602.04938). LIME explains any classifier
by learning a simple, interpretable model locally around a single
prediction, and SP-LIME selects a representative set of explanations.
Their experiments showed non-experts using LIME could pick which of two
classifiers would generalise better.

**Relevance and adaptation.** LIME is the reference method for
per-prediction explanation, and this project considered it for Module C.
The project ultimately uses **Logistic Regression coefficient
contributions** instead, for three documented reasons: (1) the production
model is itself linear, so its coefficients *are* a faithful,
globally consistent explanation — no local surrogate approximation is
needed; (2) LIME's word-perturbation sampling is unreliable for Bangla
morphology, where removing a word can break the meaning of its
neighbours; (3) coefficient contributions are deterministic and
reproducible, while LIME explanations vary with sampling. LIME remains
the cited foundation for the idea that explanations should be local,
faithful and human-readable, and it is recorded as a future-work option
if a non-linear model is adopted later.

## 6. Methods background — scikit-learn (Pedregosa et al., 2011)

The implementation uses scikit-learn (Pedregosa et al., *Journal of
Machine Learning Research* 12, 2011, pp. 2825–2830), which provides the
TF-IDF vectoriser, Logistic Regression and Linear SVM used in this
project, with a consistent estimator interface that makes the baseline /
candidate / comparison design straightforward and reproducible.

## 7. Synthesis

| Work | What it contributed | What it did not do |
|---|---|---|
| Hossain et al. 2020 (BanFakeNews) | First ~50k Bangla fake-news dataset + benchmark | Imbalanced; no system, no explanation, no consistency check |
| Shibu et al. 2025 (BanFakeNews-2.0) | 60k articles, 13 categories, independent test set, transformer/LLM benchmarks (F1 87–89%) | Benchmark paper; GPU-scale; no explainable end-user tool |
| Akther et al. 2025 | Knowledge-driven manipulated-news detection; balanced dataset | No fake/real + consistency web system |
| Rinky et al. 2025 | LSTM ensemble, 11,839 articles, 82.43% accuracy (authors' page) | No explanation; no consistency module; heavier compute |
| Ribeiro et al. 2016 (LIME) | Model-agnostic local explanations | Perturbation-based; not directly adopted — coefficient method used instead |
| Pedregosa et al. 2011 | scikit-learn library used for all modelling | — (tooling, not a fake-news study) |

## 8. What the literature leaves open

1. No prior Bangla system combines fake/real classification **and**
   headline–content consistency **and** per-prediction explanation
   **and** uncertainty warnings in one usable, local web application.
2. Headline–content mismatch is labelled in BanglaFakeNews2025 but has
   not been built into a deployed consistency checker.
3. Published accuracy figures (high-80s to high-90s) come from large
   datasets and GPU models; what a small, balanced, CPU-friendly model
   achieves on 4,000 articles — and how far it relies on the article-
   length signal — is an open, measurable question this project answers
   with grouped evaluation rather than a single random split.

---

*All citations verified by web search, 1 December 2026. See
`REFERENCES.md` for full bibliographic details and verification notes.*
