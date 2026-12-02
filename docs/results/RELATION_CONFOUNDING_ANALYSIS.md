# Relation Confounding Analysis (`Limitation C`)

**Status (§15):** **`MITIGATED · NEEDS NEW HUMAN-LABELLED DATA`**

---

## 1. Cross-Tabulations (`BanglaFakeNews2025 v3`, `N = 4,000`) (§5A)

- **`Relation × Fake/Real` (`Cramér's V = 0.3934`):**
  - `Real (Label = 1)`: `2,000` Related (`100%`), `0` Unrelated (`0%`)
  - `Fake (Label = 0)`: `1,464` Related (`73.2%`), `536` Unrelated (`26.8%`) -> **`P(Fake | Unrelated) = 1.000`**
- **`Publisher × Relation`:** **`Earki.com` (`527` Fake) supplies `527 / 536` (`98.32%`) of ALL `Unrelated` records** (`Facebook Page` has `3` Unrelated; `Ittefaq` `2`; `Jamuna TV` `2`; `Samakal` `1`; `News 24` `1`; `Prothom Alo` `0`).
- **`Length Bin × Relation`:**
  - `short_lt_60w` (`n = 1,063`): `1,061` Related / `2` Unrelated (`0.19%`)
  - `medium_60_149w` (`n = 730`): `679` Related / `51` Unrelated (`6.99%`)
  - `long_ge_150w` (`n = 2,207`): `1,724` Related / `483` Unrelated (`21.88%`) — driven by long `Earki.com` satire pieces (`median = 200w`).

---

## 2. Paired Module B vs. Alternative Models & Independent Within-Fake Evaluation (§5B/D)

| Split (`n_test`) | Model Variant | Accuracy | Balanced Acc | Macro-F1 | Unrelated Recall (`0`) | Related Recall (`1`) | Brier |
|---|---|---|---|---|---|---|---|
| **Random (`798`)** | Paired `logreg_relation` *(Prod `v2`)* | **`98.62%`** | `97.23%` | **`97.04%`** | `95.33%` | `99.13%` | **`0.0269`** |
| **Random (`798`)** | Paired `svc_relation_paired` | **`99.00%`** | `97.45%` | **`97.82%`** | `96.26%` | `99.42%` | — |
| **Random (`798`)** | Paired `sgd_relation_paired` | **`99.00%`** | `97.45%` | **`97.82%`** | `96.26%` | `99.42%` | `0.0143` |
| **Random (`798`)** | Flat Concat `logreg_relation_flat` | `98.12%` | `97.33%` | `96.06%` | `96.26%` | `98.41%` | `0.0359` |
| **Time-Based Clean (`2,447`)** | Paired `logreg_relation` | `95.71%` | `89.03%` | `91.42%` | `79.27%` | `98.79%` | `0.0492` |
| **Time-Based Clean (`2,447`)** | Flat Concat `logreg_relation_flat` | `96.98%` | `92.41%` | `94.08%` | `85.75%` | `99.08%` | `0.0506` |
| **Within-Fake Only (`399`, `Label=0`)** | `paired_within_fake_only` | **`94.99%`** | **`96.28%`** | **`93.92%`** | **`99.07%`** (`106/107`) | `93.49%` (`273/292`) | `0.0363` |

*(Source-grouped Module B left only `3` `Unrelated` test rows and is uninformative.)*

## 3. Isolated Synthetic Swapped-Headline Stress Suite & Human Protocol (§5C/D)
- Evaluating `within-Fake` confirms paired `Headline TF-IDF + Content TF-IDF + 6 Pairwise Sim` separates Related/Unrelated at `93.92%` Macro-F1 even with zero `Real` articles present.
- However, on **isolated synthetic headline swaps across `n = 50` genuine Real articles** ([test_relation_stress.py](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/tests/test_relation_stress.py)), supervised `relation-paired-v2` detects **`6.0%`** by probability alone, proving dependence on `Earki.com` satire lexical style — while our validation-calibrated non-overwriting `possible_mismatch_warning` flags **`100.0%`** (`2.0%` false alarm on matched pairs).
- Dual-annotator human workflow (`Related`, `Unrelated`, `Uncertain / insufficient context`) with exact Cohen's Kappa (`κ`) is established in [`ml/annotation_workflow.py`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/ml/annotation_workflow.py) and [`docs/ANNOTATION_WORKFLOW.md`](../ANNOTATION_WORKFLOW.md).
