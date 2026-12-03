# BanglaNewsGuard v1.0 — Dataset & System Limitations (`docs/DATASET_LIMITATIONS.md`)

**Project:** BanglaNewsGuard **v1.0** · Designed & Developed by Md. Rafiul Karim · © 2026 Md. Rafiul Karim. All rights reserved.  
**Dataset Attribution:** `BanglaFakeNews2025 v3` (Source: Mendeley Data, `DOI: 10.17632/c6hf7g5f3t.3`, License: `CC BY 4.0`)  
**Policy:** No limitation is marked resolved unless backed by verified code changes and experimental proof on held-out splits.

---

## 1. Fundamental Dataset-Intrinsic Limitations (Cannot Be Solved By Model Tuning Alone)

### 1.1 Extreme Publisher-Class Confounding (`Cramér's V = 0.9862`)
Across the `3,987` deduplicated rows (`22` canonical domains):
- **`Facebook Page`** supplies **`1,426` Fake rows and `0` Real rows** (`71.5%` of Fake articles).
- **`Earki.com`** supplies **`527` Fake rows and `0` Real rows** (`26.4%` of Fake articles, predominantly satire).
- Together, just **two sources represent `97.9%` (`1,953 / 1,994`) of all Fake articles**, while mainstream portals (`Prothom Alo`, `Samakal`, `Ittefaq`, `Independent News`, etc.) supply almost exclusively Real articles (`93%–99%` Real).
- **Consequence:** Under canonical domain holdout (`GroupShuffleSplit`, `29.17%`) and full `3,987`-row pooled out-of-fold evaluations (`StratifiedGroupKFold(5)` **`50.51%`** [`35.85%` Macro-F1]; 22-domain `LeaveOneGroupOut` **`50.01%`** [`35.00%` Macro-F1]), unseen-publisher accuracy collapses on held-out Fake sources (`Facebook Page = 2.31%`, `Earki.com = 0.19%`). Balanced class weights and `Word+Char+LSA` slightly edge Macro-F1 (`38.18%` SGKF), confirming this gap requires **new balanced multi-publisher human-labeled data** (`data/annotations/supplementary_publisher_template.csv`).

### 1.2 Relation-Label Confounding (`Earki.com = 98.32%` of Unrelated)
- In the primary dataset, **`Real` articles have `1,993 Related / 0 Unrelated` (`0%` Unrelated)**.
- **`Fake` articles have `1,458 Related / 536 Unrelated`**, and **`527 / 536` (`98.32%`) of `Unrelated` records come strictly from `Earki.com`**.
- **Consequence:** Random within-Fake splits (`94.99%`) leak `Earki.com` cues across train/test; when split by canonical domain (`within_fake_domain_grouped`), accuracy collapses to **`2.23%`**. Binary `relation.joblib` alone catches only **`1.5%–6.0%`** of synthetically swapped Real news pairs because it learned satire signals alongside correspondence cues. Combining the supervised classifier with Bangla morphological stem/number matching (`ml/features.py` + `ml/explain.py` 3-way triage) detects **`96.5%–100.0%`** of mismatched Real pairs at **`2.0%`** false alarm, yet genuine human-labeled mismatched Real articles (`data/annotations/relation_annotation_template.csv`) remain necessary to improve supervised generalization.

### 1.3 Severe Article Length Disparity (`Median 250w Real vs 53w Fake`)
- `length_only_diagnostic` achieves **`82.96%` accuracy** randomly and **`58.40%`** source-grouped from scalar length counts alone.
- `13 / 94` (`13.83%`) long Fake articles ($\ge 150\text{w}$) are misclassified as Real on `random_stratified` (`142 / 396 = 35.86%` temporally under Word LogReg, lowered to `56 / 396 = 14.14%` by `Word+Char+LSA`).
- Fixed truncation (`50w` / `75w` / `100w`) degraded accuracy (`90.6%–91.9%`), so full text is retained while raising a non-overwriting **`Short input` warning below `25` words**.

### 1.4 Upstream Date Anomaly (`Article ID 1417`)
- `Bangla_Real_News_Dataset.xlsx` contains `Article ID 1417` (`Samakal News`) timestamped `2026-12-18`. Left untouched in `data/raw/`, flagged in `dataset_audit.json`, and cleanly excluded from `time_based` splits (`n = 2,447`).

---

## 2. Computational Scope & Practical Boundaries

- **No External Fact Checking / Live Web Retrieval:** BanglaNewsGuard cannot verify factual claims against news archives, official records, or fact-checking APIs; every verdict carries an explicit non-verification notice in Bangla and English.
- **No Local Transformer Weights (`7.68 GB` CPU-Only Host):** `torch`, `transformers`, and `sentence_transformers` are not installed. CPU-compatible `TruncatedSVD` LSA embeddings were built and benchmarked locally (`ml/features.py`), while GPU fine-tuning (`BanglaBERT` / `XLM-R`) is documented via `ml/colab_banglabert_experiment.py`.
- **Annotation Status:** Human-annotation schemas, templates, and strict Cohen's Kappa ($\kappa \ge 0.75$) validators exist and pass tests in `ml/annotation_workflow.py` and `data/annotations/`, with **`0` external human-labeled records collected yet**.
