# Bias Analysis Summary — BanglaNewsGuard

**Audit Scope:** Cross-cutting bias diagnosis across `BanglaFakeNews2025 v3` (`4,000` raw / `3,987` deduplicated rows, `Seed = 42`).

## 1. The Three Measured Structural Biases

| Bias Dimension | Statistical Measure (Verified) | Impact on Models | Status (§15) |
|---|---|---|---|
| **Publisher / Domain Confounding** | `22` canonical domains: **Cramér's V = `0.9862`** (`3` pure Real, `12` pure Fake, `7` mixed). `Facebook Page` (`1,432`) + `Earki.com` (`527`) = **`97.95%`** of Fake class. `43` canonical sources: `V = 0.7553`. | Canonical `GroupShuffleSplit` drops to **`29.17%`** accuracy; `StratifiedGroupKFold(5)` averages **`69.41%–70.69%`**; withholding `Facebook Page` (LOGO) drops to **`2.59%`** and `Earki.com` to **`0.38%`**. | **`DATASET-INTRINSIC · NEEDS NEW HUMAN-LABELLED DATA`** |
| **Article Word-Length Separation** | Real median **`250` words** (`379w` in 2025) vs. Fake median **`53` words** (`35w` on `Facebook Page` vs. `200w` on `Earki.com`). | A scalar **`length_only_diagnostic`** baseline achieves **`82.96%`** random accuracy (`58.40%` canonical grouped, `83.01%` time-based). On long Fake articles (`>=150w`), `logreg_reg_tuned` misses **`13.83%`** randomly (`13/94`) and **`35.86%`** over time (`142/396`). | **`MITIGATED`** *(full text preserved; `<25w` `Short input` caution emitted without altering verdict)* |
| **Relation × Label Confounding** | `3,464` Related / `536` Unrelated (**Cramér's V = `0.3934`**): **`100%`** (`536/536`) of Unrelated rows reside in Fake; **`98.3%`** (`527/536`) are `Earki.com` satire. Length concentration: `0.19%` short (`<60w`), `6.99%` medium (`60–149w`), **`21.88%`** long (`>=150w`). | Flat concatenation learned satire vocabulary shortcuts. Upgrading to Paired `relation-paired-v2` + independent within-Fake evaluation yields **`94.99%`** accuracy (`93.92%` Macro-F1); validation-tuned non-overwriting overlap warning (`0.42`) flags **`100.0%`** of swapped Real headlines at **`2.0%`** false alarm rate. | **`MITIGATED · NEEDS NEW HUMAN-LABELLED DATA`** |

## 2. Key Visualizations

- [Dataset Overview](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/figures/dataset_overview.png)
- [Publisher Confounding & LOGO](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/figures/publisher_confounding.png)
- [Length Diagnostics](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/figures/length_diagnostics.png)
- [Relation Confounding & Stress Suite](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/figures/relation_distribution.png)

## 3. Detailed Sub-Reports
- [SOURCE_GENERALIZATION.md](SOURCE_GENERALIZATION.md)
- [LENGTH_BIAS_ANALYSIS.md](LENGTH_BIAS_ANALYSIS.md)
- [RELATION_CONFOUNDING_ANALYSIS.md](RELATION_CONFOUNDING_ANALYSIS.md)
- [HEADLINE_MATCHING_ANALYSIS.md](HEADLINE_MATCHING_ANALYSIS.md)
- [CALIBRATION_REPORT.md](CALIBRATION_REPORT.md)
- [MODEL_COMPARISON.md](MODEL_COMPARISON.md)
