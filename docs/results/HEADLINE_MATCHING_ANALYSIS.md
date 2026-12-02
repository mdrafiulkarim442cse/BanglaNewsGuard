# Headline–Content Matching, Paired Architecture & Mismatch Guard Analysis

> **Scope:** Independent paired modeling of Module B (`Related` vs `Unrelated`), validation-calibrated Bangla morphological + character-root lexical overlap diagnostics, synthetic swap stress evaluation (`n = 50` isolated), and strict separation between supervised classification and heuristic mismatch warnings.

---

## 1. Why Flat Text Concatenation Under-Performs on Cross-Article Swaps

A naive classifier fed `combine_text(headline, content)` has no structural signal comparing whether the headline tokens appear inside the body. Worse, inside `BanglaFakeNews2025 v3`, **`98.3%` (`527 / 536`)** of `Earki.com` articles are labeled `Unrelated`, and `long_ge_150w` articles are `21.88%` Unrelated vs only `0.19%` (`2 / 1,063`) in `short_lt_60w` (see `RELATION_CONFOUNDING_ANALYSIS.md`). As a result, a flat classifier easily exploits length and publisher vocabulary rather than actual headline–body semantic or lexical correspondence.

---

## 2. Upgraded Paired Architecture (`headline_consistency.joblib`)

The production consistency artifact (`headline_consistency.joblib` / `relation.joblib`, version `relation-paired-v2`, `2,747,117` bytes, SHA-256 `158dec4b097df5bd99c9d59aa90cbc7671c4f12de702d34500065f13c0151673`, `sklearn 1.5.2`) uses a `FeatureUnion` over explicit `{"headline", "content"}` inputs (`ml/features.py`):

1. **Headline TF-IDF branch (`8,000` max features)** over `PairFieldSelector("headline")`.
2. **Content TF-IDF branch (`16,000` max features)** over `PairFieldSelector("content")`.
3. **Standard-scaled Pairwise Similarity branch (6 explicit numeric alignment features):**
   - Headline–Content TF-IDF cosine similarity
   - Exact unigram word overlap fraction
   - **Bangla morphological stem overlap** (`strip_bangla_inflections()`, stripping `25` common suffixes such as `গুলোকে`, `গুলির`, `গুলোর`, `সমূহের`, `দেরকে`, `গুলোতে`, `গুলো`, `গুলি`, `সমূহ`, `ভাবে`, `খানা`, `খানি`, `দের`, `েরটা`, `েরটি`, `েতে`, `য়ের`, `য়ে`, `ের`, `কে`, `তে`, `টা`, `টি`, `য়`, `র` while preserving at least `3` root characters)
   - Character 3-gram overlap across Bangla tokens
   - Word bigram overlap
   - Digit / numeric entity match fraction
4. **Classifier:** Balanced Logistic Regression (`class_weight="balanced"`, validation-selected `C = 2.0`).

---

## 3. Quantitative Holdout & Independent Within-Fake Evaluation

| Split / Protocol | Model | Accuracy | Balanced Acc | Macro-F1 | Unrelated Recall | Related Recall | Brier Score |
|---|---|---:|---:|---:|---:|---:|---:|
| **Random Stratified (`n = 798`)** | **Paired LogReg (`relation-paired-v2`)** | **0.9862** | **0.9723** | **0.9704** | **0.9533** (`102/107`) | **0.9913** (`685/691`) | **0.0269** |
| Random Stratified (`n = 798`) | Paired LinearSVC (`svc_relation_paired`) | 0.9900 | 0.9745 | 0.9782 | — | — | N/A |
| Random Stratified (`n = 798`) | Paired SGDClassifier (`sgd_relation_paired`) | 0.9900 | 0.9745 | 0.9782 | — | — | N/A |
| Random Stratified (`n = 798`) | Flat Concatenated Baseline | 0.9812 | 0.9733 | 0.9606 | — | — | — |
| **Time-Based Split (`n = 2,447`)** | **Paired LogReg (`relation-paired-v2`)** | **0.9571** | **0.8903** | **0.9142** | — | — | — |
| Time-Based Split (`n = 2,447`) | Paired LinearSVC (`svc_relation_paired`) | 0.9587 | 0.8723 | 0.9134 | — | — | — |
| Time-Based Split (`n = 2,447`) | Paired SGDClassifier (`sgd_relation_paired`) | 0.9600 | 0.8867 | 0.9183 | — | — | — |
| Time-Based Split (`n = 2,447`) | Flat Concatenated Baseline | 0.9698 | 0.9241 | 0.9408 | — | — | — |
| **Within-Fake Independent (`Label = 0`, `n = 399`)** | **Paired LogReg (`relation-paired-v2`)** | **0.9499** | **0.9628** | **0.9392** | **0.9907** (`106/107`) | **0.9349** (`273/292`) | **0.0363** |

> **Key Finding:** Because `Real` articles in `BanglaFakeNews2025 v3` are `>99%` `Related`, evaluating Module B strictly inside `Label = 0 (Fake)` (`within_fake_independent_eval`) proves the paired model achieves **0.9628 balanced accuracy / 0.9392 Macro-F1** without relying on `Fake/Real` label shortcuts (`mean_max_prob = 0.913`, `low_confidence_rate_lt_0.60 = 0.0175`).

---

## 4. Validation-Calibrated Bangla Lexical Overlap & Morphological Matching

To catch cross-topic swapped headlines that originate from mainstream Real news phrasing (where the supervised dataset only saw naturally written satire/clickbait Unrelated items), `ml/explain.py` computes a secondary non-overwriting composite score (`compute_lexical_overlap_metrics()` in `ml/features.py`):

$$\text{lexical\_overlap\_score} = 0.30 \cdot \text{word\_overlap} + 0.25 \cdot \text{stem\_overlap} + 0.35 \cdot \text{char3\_overlap} + 0.10 \cdot \text{bigram\_overlap}$$

- **Input sufficiency guard:** Requires `>= 2` headline tokens and `>= 10` content tokens before issuing any warning.
- **Short-headline digit guard:** If `head_tokens <= 4` and headline digits match content (`digit_entity_match == 1.0`) with `char3_overlap >= threshold`, false alarms on short factual headlines are suppressed.

### Validation Threshold Sweep (`ml/reports/headline_matching_analysis.json`)

Evaluated on internal validation (`n = 305` matched Real pairs, median composite score **`0.8233`**, vs `n = 305` swapped-headline pairs, median score **`0.1500`**). Criterion: maximize swapped mismatch recall subject to `<= 5.0%` false warning rate on matched validation Real articles.

| Candidate Threshold | Val Matched Real False Warning Rate | Val Swapped Mismatch Recall | Youden's J | Selected |
|---:|---:|---:|---:|:---:|
| `0.22` | `0.0000` (`0.0%`) | `0.7475` | `0.7475` | — |
| `0.30` | `0.0000` (`0.0%`) | `0.9213` | `0.9213` | — |
| `0.34` | `0.0033` (`0.33%`) | `0.9508` | `0.9475` | — |
| `0.38` | `0.0098` (`0.98%`) | `0.9803` | `0.9705` | — |
| `0.40` | `0.0131` (`1.31%`) | `0.9869` | `0.9738` | — |
| **`0.42`** | **`0.0164` (`1.64%`)** | **`0.9902` (`99.02%`)** | **`0.9738`** | **Selected** |
| `0.44` | `0.0197` (`1.97%`) | `0.9902` | `0.9705` | — |
| `0.46` | `0.0262` (`2.62%`) | `0.9902` | `0.9639` | — |

---

## 5. Isolated Synthetic Swap Stress Benchmark (`n = 50`)

Tracked strictly in `ml/reports/synthetic_stress_report.json` (`SYNTHETIC_STRESS_TEST_ONLY` — zero synthetic records in training or official holdout results; enforced by `tests/test_relation_stress.py`):

- **`matched_real_kept_related_by_model_pct`:** `100.0%`
- **`matched_real_false_overlap_warning_pct`:** `2.0%` (`1 / 50`)
- **`swapped_unrelated_caught_by_model_pct`:** `6.0%` (supervised classifier alone misses mismatched mainstream Real swaps because dataset `Unrelated` rows come primarily from satirical/clickbait domains rather than random article splicing)
- **`swapped_unrelated_flagged_by_overlap_warning_pct`:** **`100.0%`** (`50 / 50`)
- **`swapped_unrelated_caught_or_warned_pct`:** **`100.0%`**

---

## 6. Strict Separation Architecture (`ml/predict_v2.py` & API Schema)

The API and React UI never merge or overwrite supervised predictions with heuristic checks:

1. `prediction` (`real_like` / `fake_like`) — calibrated Module A verdict.
2. `prediction_status` & `prediction_statuses` — explicit reliability/uncertainty layer (`Normal prediction`, `Low confidence`, `Unusual input`, `Short input`, `High unseen vocabulary`).
3. `relation_model_prediction` (`related` / `unrelated`) — supervised Module B paired classifier output (unchanged by overlap guards).
4. `mismatch_warning` (`triggered`, `lexical_overlap_score`, `overlap_threshold = 0.42`, `word_overlap`, `stem_overlap`, `char3_overlap`, `message`, `message_bn`) — independent low-overlap headline–body alert (tested for non-overwriting invariance in `tests/test_relation_stress.py`).

![Relation Distribution and Swap Stress](../figures/relation_distribution.png)
