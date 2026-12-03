# BanglaNewsGuard v1.0 — Machine Learning Methodology (`docs/ML_METHODOLOGY.md`)

**Project:** BanglaNewsGuard **v1.0** — A Machine Learning-Based Bangla Fake News Detection System  
**Credit & Copyright:** Designed & Developed by Md. Rafiul Karim · © 2026 Md. Rafiul Karim. All rights reserved.  
**Academic Title:** *"Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection"*  
**Dataset Attribution:** `BanglaFakeNews2025 v3` (Source: Mendeley Data, `DOI: 10.17632/c6hf7g5f3t.3`, License: `CC BY 4.0`, untouched in `data/raw/`)  
**Execution Target:** Local CPU-first (`scikit-learn 1.5.2`, Python `3.12.10`, verified on `7.68 GB` RAM Windows 11 laptop without GPU)

---

## 1. Strict Leakage-Prevention & Metadata Exclusion Rules

1. **Zero Metadata Features:** `Domain`, `Source`, `F-Type`, `Relation`, and `Article ID` are **never** included in any Fake/Real feature vector (`Domain`/`Source` are canonicalized strictly for group splitting, auditing, and error analysis). Verified programmatically by `test_forbidden_metadata_columns_never_used_as_features`.
2. **Unicode Preprocessing (`ml/preprocess.py`):** NFKC normalization, zero-width space removal (`\u200b`–`\u200d`, `\ufeff`), URL/mention canonicalization, preserving Bangla punctuation/negation (`না`, `নয়`, `নেই`) and Bangla/Arabic digits.
3. **Whole-Word Bangla Tokenization (`ml/features.py`):** Uses explicit Unicode regex `TOKEN_PATTERN = r"(?u)[\w\u0980-\u09FF]+"` so vowel signs (`\u09BE`–`\u09CC`) and hasanta (`\u09CD`) never chop Bangla words (`উপজেলা` stays `উপজেলা`, not `উপজ`).
4. **Deduplication & Near-Duplicate Clustering:** Exact + normalized key deduplication reduces `4,000` raw records to `3,987` rows (`1,993` Real, `1,994` Fake). `35` high-similarity pairs ($\ge 0.90$ cosine) and `200`-char prefix matches are grouped into `3,946` clusters before splitting.
5. **Temporal Anomaly Audit:** `Article ID 1417` (`Bangla_Real_News_Dataset.xlsx`, dated `2026-12-18`) falls outside the 2021–2025 span; the source workbook is left untouched, while `time_based` splits exclude it cleanly (`n = 2,447`).

---

## 2. Four Complementary Holdout Protocols + Nested Publisher CV

| Evaluation Protocol | What It Measures | Partitioning Strategy (`seed=42`) |
|---|---|---|
| `random_stratified` | Same-publisher / in-distribution accuracy | 80 / 20 stratified split (`n_tr=3,189`, `n_te=798`) |
| `near_duplicate_grouped` | Resistance to near-identical syndicated items | `GroupShuffleSplit` on `3,946` near-dup clusters (`n_tr=3,190`, `n_te=797`) |
| `source_grouped_domain` | Cross-publisher generalization (unseen domains) | `GroupShuffleSplit` on `22` canonical domains (`n_tr=1,951`, `n_te=2,036`) |
| `time_based` | Temporal drift across publication years | Train `Date <= 2023-12-31` (`n=1,537`), test `2024–2025` (`n=2,447`) |
| Nested `GroupKFold(5)` & `StratifiedGroupKFold(5)` | Complete multi-fold publisher generalization | Group-disjoint outer folds with inner `StratifiedGroupKFold` `C` tuning + pooled OOF across all `3,987` rows |
| Nested `LeaveOneGroupOut` | Individual publisher holdout audit | Every canonical domain (`22` domains, highlighting `9` major $\ge 50$-row publishers) held out completely + pooled LOGO OOF |

### Group-Disjoint Inner Hyperparameter Tuning
`ml/experiments.py::_tune_c_pipeline()` accepts explicit `groups`:
- For ungrouped splits (`random_stratified`, `time_based`): `15%` stratified validation fold.
- For grouped splits (`source_grouped_domain`, `near_duplicate_grouped`, nested CV folds): `StratifiedGroupKFold` (`n_splits=2` or `3`) with `assert set(inner_tr_groups).isdisjoint(inner_val_groups)`, maximizing pooled inner OOF `Macro-F1`.

---

## 3. Leak-Free 3-Way Probability Calibration & Threshold Selection

Earlier v0.2.0 fitted and evaluated calibrators on the same `18%` validation split (`val_cal_idx`), allowing `Isotonic` to memorize in-sample probabilities to `ECE = 0.0000`. BanglaNewsGuard fixes this via a **strictly disjoint 3-way split inside training data (`n=3,189`)**:
1. **`train_base` (`60%`, `n=1,913`):** Fits `TfidfVectorizer` and base `LogisticRegression(C=3.0)`.
2. **`cal_fit` (`20%`, `n=638`):** Fits post-hoc calibrators (`CalibratedClassifierCV(..., cv="prefit")` for **Platt Sigmoid** and **Isotonic**) without touching `train_base` or `cal_val`.
3. **`cal_val` (`20%`, `n=638`):** Completely unseen split used to rank calibrators via proper scoring rules (`Log-Loss` $\rightarrow$ `Brier Score` $\rightarrow$ `ECE`), sweep selective confidence deferral thresholds (`0.55–0.70`), and measure in-distribution `OOV` quantiles (`p99`).

When Platt Sigmoid improves disjoint `cal_val` Log-Loss (`0.1020` vs `0.1979`) and Brier (`0.0244` vs `0.0462`), it is refit via 5-fold cross-validated `CalibratedClassifierCV(method="sigmoid", cv=5)` and promoted to live serving (`fake_real_production.joblib`, `fake-real-v3-sigmoid`), while retaining `fake_real_raw_logreg.joblib` cleanly for comparison.

---

## 4. Model Architectures & CPU vs. Cloud Transformer Strategy

### Module A — Fake/Real Screening (`ml/features.py`, `ml/experiments.py`)
- **Production Model (`fake-real-v3-sigmoid`):** Word `(1–2g)` TF-IDF (`[\w\u0980-\u09FF]+`, `max_features=20000`, `min_df=2`, `sublinear_tf=True`) + 5-fold Platt-calibrated `LogisticRegression(C=3.0)`. Chosen because it calibrates random/temporal probabilities (`ECE = 0.0181 / 0.0161`), runs `< 2 ms/article` on CPU, and retains exact linear word weights by averaging fold coefficients inside `_unwrap_linear_estimator()`.
- **CPU Dense Semantic Comparison (`logreg_word_char_lsa`):** Combines Word `(1–2g)` TF-IDF + character `char_wb (3–5g)` TF-IDF + `TruncatedSVD(n_components=64)` LSA latent semantic vectors + `StandardScaler` + tuned `LogisticRegression`. Evaluated purely as a CPU semantic benchmark (`3.5–4.4 ms/article`).
- **Additional Baselines Benchmarked:** Default `LogReg(C=1.0)`, `Word+Char LogReg`, `Separate Headline+Content TF-IDF LogReg`, `LinearSVC` (raw + disjoint Platt-calibrated `linear_svc_platt`), `Content-Only LogReg`, `Fixed-100w Truncation LogReg`, and diagnostic-only `Length-Only` baseline.
- **Transformer Scope (`ml/colab_banglabert_experiment.py`):** Local environment (`7.68 GB` RAM, CPU-only) has no `torch`, `transformers`, or `sentence_transformers` installed. A clean reproducible GPU script (`ml/colab_banglabert_experiment.py`) is provided for `csebuetnlp/banglabert` / `xlm-roberta-base` on Google Colab T4 without fabricating any local transformer scores.

### Module B — Headline–Content Consistency & 3-Way Triage (`ml/predict_v2.py`, `ml/explain.py`)
1. **Supervised Paired Classifier (`relation-paired-v2`):** Separate Headline TF-IDF (`8k`) + Content TF-IDF (`16k`) + `6` scaled pairwise similarity & Bangla suffix-stemmed overlap features (`tfidf_cosine`, `word_overlap`, `stem_overlap`, `char3_overlap`, `bigram_overlap`, `digit_entity_match`) + balanced `LogisticRegression(C=2.0)`. Also compared against `logreg_relation_lsa_paired` adding CPU `TruncatedSVD(48)` headline–body semantic cosine (`PairLsaSemanticTransformer`).
2. **Non-Overwriting 3-State User Assessment (`relation_assessment`):** Preserves `relation_model_prediction` (`related` | `unrelated`) untouched, while surfacing a transparent triage label:
   - **`Insufficient Evidence`:** `< 2` headline tokens or `< 10` content tokens.
   - **`Possibly Unrelated`:** Supervised paired model predicts `unrelated` OR composite lexical/stem/char3 overlap drops below validation-selected `0.42`.
   - **`Related`:** Both supervised classifier and lexical consistency align above threshold (accompanied by `matched_terms`, `missing_terms`, `matched_digits`, `missing_digits`, and explicit caveat that lexical overlap cannot fully capture paraphrases or factual truth).

---

## 5. Explainability & Uncertainty Safeguards (`ml/explain.py`)

- **Linear Feature Attribution:** Computes $x_i \cdot w_i$ (averaging fold estimators when wrapped in `CalibratedClassifierCV`), surfacing top words/bigrams pushing toward vs against the predicted class with bilingual plain-language summaries (`explanation_summary_bn`, `explanation_summary_en`).
- **Four Non-Overwriting Status Flags (`assess_uncertainty()`):** `Low confidence` (`< 0.55` threshold), `Short input` (`< 25` words — warning of dataset length bias), `High unseen vocabulary` (`OOV > 0.50`), and `Unusual input` (`< 35%` Bangla chars or `>= 70%` OOV), all carrying both English and Bangla (`reasons_bn`) alerts.
