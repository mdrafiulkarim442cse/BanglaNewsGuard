# BanglaNewsGuard — Scope and Limitations (`docs/SCOPE_AND_LIMITATIONS.md`)

**Baseline:** v0.2.0-upgrade (commit `2d28c2c`, tag `v0.2.0-upgrade`), 2026-12-03.
**Sources:** `docs/title-defense/OBJECTIVES_AND_SCOPE.md` (§§3–4, 7),
`docs/final-defense/FINAL_PROJECT_REPORT.md` (Ch. 1 §1.6, Ch. 9 §9.2),
`docs/PROJECT_LIMITATIONS.md`, `docs/DATASET_LIMITATIONS.md`,
`docs/MODEL_EVALUATION.md`, `ml/reports/fake_real_evaluation.json`,
`ml/reports/relation_evaluation.json`,
`ml/reports/length_bias_evaluation.json`, `docs/V1_GAP_ANALYSIS.md`.

---

## 1. In scope (what the system does)

| Area | In scope, as implemented |
|---|---|
| Language | **Bangla text only.** Translated English datasets are excluded from the production models. |
| Inputs | One headline (≤ 500 characters) + one article body (≤ 20,000 characters), submitted through the web form or the API. At least one must be non-empty (else 422). |
| Module A — Fake/Real | Binary classification, labels Fake (0) / Real (1). Production model uses headline + content; a content-only model is the comparison baseline. |
| Module B — Headline–Content relation | Binary classification, labels Related / Unrelated, plus a 3-way user-facing triage (Related / Possibly Unrelated / Insufficient Evidence) and a non-overwriting lexical-overlap mismatch warning. |
| Module C — Explainability | Per-prediction influential words from the trained Logistic Regression coefficients, with the explicit caveat that influential words are not factual evidence; bilingual (Bangla/English) explanation summaries. |
| Module D — Uncertainty | Low-confidence, short-input, high-OOV, and language-mismatch warnings. Confidence is displayed as a model score, never as a guarantee of truth. |
| System | Monolithic full-stack web app: React frontend, FastAPI backend, SQLite history the user can clear. Local execution on Windows 11 (8 GB RAM target); no GPU, no paid APIs, no external LLM. |
| Samples | Real dataset records (Fake and Real), original headline/content verbatim, marked as dataset examples. |
| Evaluation | Stratified random holdout (seed 42), near-duplicate-grouped, source-grouped, and time-based splits; accuracy, precision, recall, Macro-F1, per-class F1, confusion matrices, 95% CIs, calibration (ECE/Brier/LogLoss), length-bias and publisher-generalisation analyses. |
| Documentation | Proposal, literature review, methodology, architecture, requirements, diagrams, test plan, references, presentation, speaker notes, defense Q&A, final report. |

## 2. Out of scope (explicitly excluded)

| Excluded | Reason (as stated in the title-phase scope) |
|---|---|
| Factual verification of claims | Requires external knowledge / fact-checking; out of scope for a text-classification project. The system never outputs "VERIFIED TRUE" or "PROVEN FAKE". |
| BanglaBERT / transformer models as production models | GPU and memory cost on an 8 GB laptop; optional experiment only. A Colab script exists (`ml/colab_banglabert_experiment.py`); **no transformer results exist in the tree**. |
| English or translated data in production models | Would mix languages and weaken the Bangla-only claim. `data/raw/english/` is unused. |
| User accounts / authentication | Unnecessary for a local, single-user screening tool. There is no auth in the shipped system. |
| Paid hosting / cloud deployment | Local execution is the required baseline; Vercel is prepared but not deployed, and history there would be ephemeral (`/tmp`). |
| Social-media / image / video analysis | Text-only scope; multimodal detection is a different project. |
| Real-time crawling of news sites | The system analyses text the user submits; it does not scrape the web. |
| Docker / Kubernetes / microservices | Unnecessary infrastructure for a monolithic student project. |
| Human-verified external evaluation | No external test set exists yet; generalisation is assessed with grouped splits, not assumed. |

## 3. Features promised by the brief but NOT present at the baseline

These are scope gaps found by the audit, not design choices. They are
listed here so the scope statement is honest; closing them belongs to
other tracks.

- **Dark/light mode** — entirely absent (no `dark:` styles, no toggle, no
  persistence). Blocks acceptance criterion 9.
- **Settings page** — no `/settings` route.
- **Standalone relation-only endpoint** — relation is only inside the
  combined `POST /api/analyze`. No standalone Fake/Real-only endpoint
  either.
- **Separate Headline–Content Analysis page** — relation is shown inside
  Analyzer/Result only.
- **Frontend tests** — no test framework, no test files at all.
- **v1.0 identity** — version strings say 0.2.0 (frontend 0.0.0); no
  developer credit or copyright line in the UI; no `branding.json`.
- **Full Bangla UI coverage** — the i18n dictionary covers nav/Home/
  Analyzer/Result/footer only; Methodology, Limitations, References,
  Dashboard, History, About are mostly hardcoded English. Page titles
  translate in Bangla mode, contrary to the brief's English-title policy.

## 4. Honest limitations

### 4.1 Publisher confounding — the central limitation (dataset-intrinsic)

The dataset is almost perfectly partitioned by publisher. Domain
Cramér's V = **0.9862**; Source Cramér's V = 0.7553 (22 canonical domains,
43 canonical sources).

- **Facebook Page** supplies 1,426 Fake rows and **0** Real rows (71.5% of
  all Fake articles). **Earki.com** supplies 527 Fake rows and **0** Real
  rows (26.4% of Fake). Together they are **97.9% (1,953 / 1,994)** of all
  Fake articles, while mainstream portals supply almost exclusively Real
  articles.
- Measured consequence (Module A, tuned LogReg, `ml/reports/fake_real_evaluation.json`):

| Split | Accuracy | Macro-F1 | n |
|---|---|---|---|
| Random stratified | 95.11% (95.24% calibrated) | 95.11% | 798 |
| Near-duplicate grouped | 96.49% | 96.47% | 797 |
| Source-grouped (domain) | **29.17%** | 22.92% | 2,036 |
| Time-based | 87.41% (98.45% calibrated) | 87.41% | 2,447 |
| StratifiedGroupKFold(5) pooled OOF | **50.51%** | 35.85% | 3,987 |
| 22-domain Leave-One-Publisher-Out pooled OOF | **50.01%** | 35.00% | 3,987 |

- Per-publisher LOGO folds: Facebook Page **2.31%** (n = 1,426),
  Earki.com **0.19%** (n = 527) — the model calls almost every held-out
  Fake article Real, with high confidence (source-grouped false positives
  average 85.75% confidence). By contrast, held-out Real-majority
  publishers score 93–99% (Prothom Alo 97.50%, Samakal 98.63%).
- **What this means:** random-split accuracy measures same-publisher
  performance only. The model has largely learned *which publisher a text
  looks like*, not a publisher-independent notion of truth. No amount of
  tuning fixes this; it needs new, balanced, multi-publisher
  human-labelled data (`data/annotations/supplementary_publisher_template.csv`
  exists; **0 records collected yet**).

### 4.2 Length bias (mitigated, not fixed)

- Real articles are far longer than Fake ones: median content **253 words**
  (Real) vs **53 words** (Fake); Facebook Page median 35 words vs
  Prothom Alo median 353 words.
- A **length-only diagnostic** (scalar length counts, no text) reaches
  **82.96%** accuracy on the random split, 58.40% source-grouped, 83.00%
  time-based (`ml/reports/length_bias_evaluation.json`). Length is a real
  signal the models lean on.
- Long Fake articles (≥ 150 words) are the main failure mode: 13/94
  (13.83%) misclassified as Real on the random split; 142/396 (35.86%) on
  the time-based split under Word LogReg. The Word+Char+LSA variant cuts
  the time-based long-Fake error to 56/396 (14.14%), but the production
  model is the Word TF-IDF calibrated LogReg, not the LSA variant.
- Mitigations in place: full text is retained (fixed truncation to
  50/75/100 words degraded accuracy to 90.6–91.9%); a non-overwriting
  *Short input* warning fires below 25 words. Short authentic breaking
  news (< 25 words) remains statistically ambiguous.

### 4.3 Satire concentration and Relation–Label confounding (mitigated)

- All 536 Unrelated headlines are Fake, and **527/536 (98.32%)** come from
  Earki.com satire. Satire is 524 of the 2,000 Fake articles.
- Module B random-split accuracy (98.62%) hides the problem: within-Fake
  random accuracy is 94.99% (balanced accuracy 96.28%), but
  **within-Fake domain-grouped accuracy is 2.23%** (n = 1,435; Facebook
  Page vs Earki.com held out). The binary relation model alone catches
  only **1.5%–6.0%** of synthetically swapped Real headline pairs.
- Mitigation in place: the 3-way hybrid triage (model + Bangla stem /
  number overlap, threshold 0.42) flags **96.5%** of 200 swapped Real
  pairs (2.0% false alarm) and **100.0%** of 50 stress-test swaps, without
  overwriting the model verdict. Genuine human-labelled mismatched Real
  articles (`data/annotations/relation_annotation_template.csv`) are still
  needed; **0 collected yet**.

### 4.4 Small, single-source dataset

- 4,000 articles (3,987 after dedup) from a single dataset version, one
  language, one time span (2021–2025 plus one anomalous 2026 row).
  Category labels are noisy (24 raw strings vs 12 claimed; whitespace/tab
  truncation). One future-dated row (Article ID 1417, 2026-12-18) is kept
  raw and excluded from time-based evaluation only. No external test set
  exists.

### 4.5 No fact verification, no transformers, no external validation

- The system cannot verify claims against news wires, archives, or
  fact-checking APIs. Every verdict is an automated estimate.
- No local transformer weights exist (CPU-only 8 GB host; `torch` /
  `transformers` not installed). BanglaBERT / XLM-R evaluation is a
  documented Colab script with **no results**.
- No human-verified external evaluation exists in the tree.

### 4.6 System and product limitations

- **Local single-user only:** no authentication, no multi-user accounts,
  no cloud persistence. History lives in one local SQLite file; on
  Vercel it would be ephemeral (`/tmp`, per function instance).
- **History storage defect (baseline state):** the `content` column stores
  headline + content concatenated (see `docs/DATABASE_DESIGN.md`), and
  history does **not** store uncertainty status, explanation data, or
  `relation_model_version`.
- **Confidence display cap:** the frontend caps displayed confidence at
  99.9% (`frontend/src/components/ui.jsx`, per
  `docs/REFERENCE_PROJECT_AUDIT.md` §2). The cap is labelled in the UI and
  the raw score remains available via the API, but it is an artificial
  cap.
- **Reproducibility limits:** per-article latency figures in the
  evaluation JSONs were not re-measured; training time and memory usage
  are not reported as fields; the Playwright E2E claim (27/27) is
  unverified (no suite in the tree); there are no frontend tests.

### 4.7 What the limitations do NOT mean

- They do not mean the random-split numbers are wrong: 95.24% / 98.62%
  are correctly measured on same-publisher holdouts with seed 42, and the
  calibration (ECE 0.0181) was fitted and evaluated on strictly disjoint
  data (train_base 1,913 / cal_fit 638 / cal_val 638, overlap 0).
- They do mean the headline numbers must always be quoted **with** the
  grouped numbers. Any presentation that shows only 95.24% without
  29.17% / 50.01% misrepresents the system. The README, Methodology page,
  and Limitations page do show the grouped numbers; keep it that way.

---

## 5. Status vocabulary used in `docs/PROJECT_LIMITATIONS.md`

`FIXED` (tokenization, dedup leakage, date anomaly handling, calibration
leak, artifact metadata), `MITIGATED` (length bias, relation confounding),
`MITIGATED · NEEDS NEW HUMAN-LABELLED DATA` (relation confounding),
`DATASET-INTRINSIC · NEEDS NEW HUMAN-LABELLED DATA` (publisher
generalisation), `OUTSIDE SCOPE` (live fact verification, GPU BanglaBERT).
No limitation is marked `FIXED` solely for displaying a UI disclaimer.
