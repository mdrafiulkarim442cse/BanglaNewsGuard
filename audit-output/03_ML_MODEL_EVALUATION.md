# 03 — ML Model, Calibration & Explainability Technical Audit

**Audit Date:** 2026-12-03  
**Verified Production Artifacts (`ml/artifacts/`):**
- **Module A (Fake/Real):** `fake_real_production.joblib` (`1,816,390` B, version `fake-real-v3-sigmoid`, SHA-256 `93f254719cd8a32c...`, trained `2026-12-02T21:29:43+00:00`, `scikit-learn 1.5.2`)
- **Module B (Relation):** `relation.joblib` (alias of `headline_consistency.joblib`, `2,747,117` B, version `relation-paired-v2`, SHA-256 `b8859c4f25e5d661...`, trained `2026-12-02T21:29:43+00:00`, `scikit-learn 1.5.2`)
- *(Note: `ml/artifacts/` contains 8 `.joblib` files totaling `13.24 MB`, including duplicate copies: `fake_real_calibrated.joblib` shares identical SHA-256 `93f254719cd8a32c...` with `fake_real_production.joblib`, and `fake_real_svc.joblib` duplicates `fake_real_svm.joblib`.)*

---

## 1. Module A — Fake/Real Classification Audit

### Pipeline & Architecture
- **Features:** Word 1–2-gram `TfidfVectorizer` (`ngram_range=(1,2)`, `max_features=20,000`, `min_df=2`, `sublinear_tf=True`) on combined Headline + Content.
- **Unicode & Bangla Handling (`ml/preprocess.py`, `ml/features.py`):** Uses whole-word regex `TOKEN_PATTERN = r"(?u)[\w\u0980-\u09FF]+"` instead of scikit-learn's broken default `\b\w\w+\b` (which fragmented vowel signs/hasanta like `উপজেলা` -> `উপজ`), preserves Bangla numerals/negations (`না`, `নয়`, `নি`) with NFC normalization, and cleanly excludes forbidden metadata (`Domain`, `Source`, `F-Type`, `Relation`, `Article ID` verified absent from vocabulary by `test_forbidden_metadata_columns_never_used_as_features`).
- **Classifier:** `CalibratedClassifierCV(LogisticRegression(C=3.0, max_iter=1000, random_state=42), method="sigmoid", cv=5)` refitted on all `3,987` deduplicated articles after evaluation/selection on disjoint splits.
- **Explainability (`ml/explain.py`):** `_unwrap_linear_estimator()` averages linear fold `coef_` vectors across `calibrated_classifiers_` to extract exact per-token contributions (`x_i * coef_i`). *Limitation:* After Platt calibration, log-odds are rescaled monotonically by the sigmoid slope/intercept, so raw averaged coefficients show linear ranking/direction accurately, not post-sigmoid delta probabilities.

### Evaluation Metrics Across All Splits (Verified from `ml/reports/fake_real_evaluation.json` & `calibration_report.json`)

| Evaluation Split | Model | `n` | Accuracy | Balanced Acc | Macro-F1 | Brier | ECE | Methodological Validity |
|---|---|---:|---:|---:|---:|---:|---:|---|
| **Random Stratified (`20%`)** | `raw_logreg` (cal study) | `798` | `94.61%` | `94.61%` | `94.61%` | `0.0525` | `0.1065` | Valid same-publisher holdout; **overestimates unseen-publisher generalization** |
| **Random Stratified (`20%`)** | `logreg_reg_tuned` (`C=3.0`) | `798` | `95.11%` | `95.11%` | `95.11%` | `0.0436` | `0.0846` | Valid same-publisher; tuned inner CV without group constraints |
| **Random Stratified (`20%`)** | **`platt_sigmoid` (cal holdout)** | `798` | **`95.24%`** | **`95.24%`** | **`95.24%`** | **`0.0364`** | **`0.0181`** | Valid disjoint 3-way fit/eval (`1913/638/638`), **strongest in-distribution calibration** |
| **Random Stratified (`20%`)** | `logreg_word_char` / `LSA(64)` | `798` | `95.86%` / `95.24%` | `95.86%` / `95.24%` | `95.86%` / `95.24%` | `0.0442` / `0.0362` | `0.0874` / `0.0217` | Valid CPU alternatives; higher latency (`2.6–4.4 ms` vs `0.85 ms` raw) |
| **Near-Dup Cluster Grouped** | `logreg_reg_tuned` (`3,946` clusters) | `797` | `96.49%` | `96.40%` | `96.47%` | `0.0413` | `0.0907` | Valid cluster isolation (`prefix-200` + `cos >= 0.90`); confirms duplicates weren't inflating random score |
| **Time-Based (`2024–2025`)** | `logreg_reg_tuned` (clean, no ID `1417`) | `2,447` | `87.41%` | `88.49%` | `87.41%` | `0.0932` | `0.1908` | Valid temporal split (Article `1417` future date excluded; `platt_sigmoid` cut ECE `0.1242 -> 0.0161` on train-before-2024 study) |
| **Canonical Source-Grouped** | `logreg_reg_tuned` (`Domain_norm` disjoint) | `2,036` | **`29.17%`** | **`49.57%`** | **`22.92%`** | `0.5274` | `0.5810` | Valid unseen-publisher probe; **exposes near-chance/collapsed generalization** (`1,434/1,441` Fake misclassified as Real) |
| **Nested `StratifiedGroupKFold(5)`** | `logreg_word_balanced` (`pooled_oof`) | `3,987` | **`50.51%`** | **`50.53%`** | **`35.85%`** | — | — | Methodologically sound; proves random `95.24%` relies heavily on publisher identity shortcuts |
| **22-Domain `LOGO` (`pooled_oof`)** | `logreg_word_balanced` | `3,987` | **`50.01%`** | **`50.02%`** | **`35.00%`** | — | — | Sound OOF aggregation; mainstream portals `93.4–98.6%`, `Facebook Page` `2.31%`, `Earki.com` `0.19%` |

### Leakage & Calibration Validity Audit
1. **Fixed Leakages (`Verified Clean`):**
   - Exact/normalized duplicates (`13` rows) removed prior to splits; `0` train/test hash overlap.
   - Inner `C` selection (`_build_inner_folds`) enforces strict group disjointness (`assert set(groups[tr]).isdisjoint(set(groups[te]))`).
   - Calibration fit/evaluation leakage fixed (`train_base=1913`, `cal_fit=638`, `cal_val=638`, **`fit_eval_overlap_count = 0`**).
2. **Subtle Remaining Methodological Nuance:**
   - The **calibrated benchmark** (`ECE = 0.0181`) measured `train_base (1,913) + cal_fit (638)` tested on `n=798`, whereas the final production binary (`fake_real_production.joblib`) is refitted via 5-fold `CalibratedClassifierCV(cv=5)` on all `3,987` deduplicated rows. Consequently, **testing any sample from `data/raw/` against the production API is in-corpus evaluation**, not unseen evaluation (`Analyzer`/`Result` discloses this explicitly via `In-Corpus Sample Reminder`, though novice users clicking "Load Sample" may miss its statistical implication).

---

## 2. Module B — Headline–Content Relation Analysis Audit

- **Pipeline:** `FeatureUnion(headline_tfidf 8k + content_tfidf 16k + 6 pairwise features)` + balanced `LogisticRegression(C=2.0)`. Paired features inject lexical word overlap, Bangla suffix-stem overlap, char-3gram overlap, bigram overlap, digit/entity match, and TF-IDF cosine similarity.
- **Metrics (`ml/reports/relation_evaluation.json`):**
  - `random_stratified` (`n=798`): `98.62%` Acc, `97.04%` Macro-F1.
  - `within_fake_only` (`n=399`, eliminating Real-article shortcut): `94.99%` Acc, `93.92%` Macro-F1.
  - **`within_fake_domain_grouped` (`n=1,435`):** **`2.23%` Acc, `0.0220` Macro-F1** — complete collapse when `Earki.com` is separated!
  - **200-Pair Swapped-Real Mismatch Benchmark (`isolated_swapped_real_benchmark`):**
    - **`relation.joblib` (paired ML classifier) catches only `1.5%`** (`3/200`) of genuinely swapped headlines (`11.5%` for LSA-paired)!
    - **Deterministic Lexical/Stem Overlap Guard (`overlap < 0.42`, calibrated on `n=305` validation swapped pairs) catches `96.5%`** (`193/200`) with only **`2.0%` false alarms** on matched Real news!

### What Module B Actually Can and Cannot Detect
- **Why the ML classifier scores `98.62%` yet misses `98.5%` of swapped-Real headlines:** `527 / 536` (`98.32%`) of `Unrelated` training examples come from **one satire site (`Earki.com`)**, and `0 / 2,000` Real rows are `Unrelated`. Therefore the supervised `LogisticRegression` weights memorize **Earki satire style/vocabulary** rather than true headline-body mismatch!
- **Real Detection Capability:** Almost all genuine headline-body mismatch detection on normal news comes from the rule-based Bangla stem/word/char-3gram/number overlap triage (`Related` / `Possibly Unrelated` / `Insufficient Evidence`), NOT the supervised ML probability. It catches topic swaps (`96.5%`) and missing digits, but **cannot detect subtle semantic contradictions or paraphrased distortions** where similar keywords appear with inverted facts (requires dense cross-encoder / NLI transformers).

---

## 3. Model Confidence & `99.6%` vs `~95%` Calibration Audit (Phase 6)

- **Are live probabilities calibrated?** Yes — `/api/model/metrics` confirms `calibration_method: "sigmoid"` (Platt scaling) reduced in-distribution Random `ECE` from `0.1065` -> `0.0181` and Time `ECE` from `0.1242` -> `0.0161`.
- **Does `99.9%` cap alter model output?** **No.** Inspection of [ui.jsx](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/frontend/src/components/ui.jsx#L105-L135) proves `formatProbLabel()` caps display strings at `99.9%` (`0.1%` floor) purely in the UI. Meanwhile, the raw JSON API (`model_score` and `probabilities`) returns unclipped floats (e.g. `0.9984`). **Gap found:** [HistoryTable.jsx](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/frontend/src/components/HistoryTable.jsx#L34) and [Dashboard.jsx](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/frontend/src/pages/Dashboard.jsx#L77) use `Math.round(score * 100)%` **without the `99.9%` cap**, still showing `100%` on history/average scores `>= 0.995`!
- **Why can a single article get `99.6%` Fake confidence when test accuracy is `~95%`?**
  1. `95.24%` is the **dataset-wide average accuracy** across all test articles (easy + borderline cases near `p = 0.50–0.70`).
  2. Platt scaling maps large positive/negative TF-IDF linear margins $|w^T x + b|$ through $\sigma(A z + B)$ toward `0` or `1`. In `calibration_report.json`, the `0.9–1.0` predicted probability bin (`n=219`) has `mean_predicted = 0.947` and **`actual_rate = 0.991`** (`99.1%` empirical accuracy within that bin on in-distribution random test items).
  3. **Scientific Boundary:** `99.6%` represents **in-distribution statistical conditional likelihood $P(\text{Fake label} \mid x, \text{BanglaFakeNews2025 style})$**, **NOT** a `99.6%` probability that a real-world external claim is factually false. On an unfamiliar news portal (`LOGO`), even high-confidence Fake predictions suffer catastrophic domain failure (`Facebook Page 2.31%`, `Earki.com 0.19%`).
