# Model Comparison & Candidate Promotion Verification

**Project:** BanglaNewsGuard (`v1.0.0`)  
**Dataset:** BanglaFakeNews2025 v3 (`DOI: 10.17632/c6hf7g5f3t.3`, 4,000 raw rows -> 3,987 after exact/normalized deduplication, `seed=42`)  
**Audit Method:** Leak-free disjoint 3-way calibration & evaluation (`ml/experiments.py`)

---

## 1. Executive Promotion Decision

**Retain `fake_real_production.joblib` (`fake-real-v3-sigmoid`, Word 1–2g TF-IDF + 5-fold Platt Sigmoid LogReg C=3.0) as active production.**  
Retain `fake_real_word_char_lsa.joblib` (`fake-real-word-char-lsa-exp-v1`, Word+Char 3–5g+TruncatedSVD(64) + 5-fold Platt Sigmoid) as a verified experimental benchmark artifact only.

**Scientific justification (verified after fixing temporal calibration leakage):**
Before temporal split isolation was enforced cleanly inside `ml/experiments.py`, comparing an *uncalibrated* Word TF-IDF baseline (`87.41%` temporal accuracy) against the *uncalibrated* LSA candidate (`92.40%` temporal accuracy) suggested a large temporal gap, while a leaky calibration split inflated temporal accuracy above `98%`. After enforcing strict pre-2024 3-way temporal isolation (`train_base=922`, `cal_fit=307`, `cal_val=308`; held-out test `2,447` from `2024–2025` excluding anomalous Article ID `1417`) and evaluating **both** pipelines with Platt Sigmoid calibration:
- **Production Word+Platt (`platt_sigmoid`):** `93.34%` temporal accuracy, `0.0492` Brier, `0.0589` ECE, `0.9879` ROC-AUC, `0.9810` PR-AUC, `1.873 ms` single-article latency (`1.013 ms` temporal pipeline), `1.82 MB` disk size, **100% deterministic whole-word Bangla inline XAI**.
- **Experimental LSA+Platt (`word_char_lsa_platt`):** `92.97%` temporal accuracy, `0.0518` Brier, `0.0574` ECE, `0.9864` ROC-AUC, `0.9788` PR-AUC, `14.477 ms` random / `11.444 ms` temporal single-article latency, `14.24 MB` disk size (`7.8x` larger), **partial non-word XAI** (due to 64 dense `TruncatedSVD` components and `char_wb` subwords), and **still collapses on unseen publishers** (`30.70%` canonical grouped vs `29.17%`).

Because Production Word+Platt equals or beats LSA+Platt on leak-free calibrated temporal accuracy (`93.34%` vs `92.97%`), ROC-AUC, PR-AUC, Brier, speed, artifact size, and whole-word XAI faithfulness, replacing production with the dense LSA pipeline would worsen interpretability and latency without solving the unseen-publisher domain limit.

---

## 2. Candidate Benchmark Across Standard Splits (`ml/reports/fake_real_evaluation.json`)

| Candidate Model | Random Acc (`n=798`) | Random F1 | Random ROC-AUC | Near-Dup Acc (`n=797`) | Time Acc (`n=2447`) | Grouped Acc (`n=2036`) | 1-Article Latency | Exact Word XAI |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| `logreg_reg_tuned` (C=3.0, Word 1–2g) | **95.11%** | 95.11% | **0.9905** | 96.49% | 87.41% | 29.17% | **0.872 ms** | Yes |
| `logreg_word_char` (Word + Char 3–5g) | 95.86% | 95.86% | 0.9900 | 96.99% | 89.50% | 29.52% | — | Yes (subword/word mix) |
| `logreg_word_char_lsa` (Word+Char+SVD64) | 95.24% | 95.24% | 0.9898 | 96.49% | **92.40%** | **30.70%** | 8.168 ms | **No (`TruncatedSVD`)** |
| `logreg_separate_hc` (Separate H/C LogReg) | 95.11% | 95.11% | 0.9916 | 96.49% | 87.33% | 29.72% | — | Yes |
| `svc_headline_content` (LinearSVC) | 95.61% | 95.61% | 0.9919 | 96.74% | 90.68% | 30.21% | — | Yes (`decision_function`) |
| `logreg_headline_content` (C=1.0) | 94.74% | 94.73% | 0.9891 | 96.74% | 83.16% | 29.03% | — | Yes |
| `logreg_content_only` | 94.99% | 94.98% | 0.9887 | 96.36% | 81.90% | 29.03% | — | Yes |
| `logreg_fixed_100w` | 91.85% | 91.83% | 0.9851 | 93.73% | 77.81% | 29.47% | — | Yes |

---

## 3. Leak-Free 3-Way Calibration & Temporal Comparison (`ml/reports/calibration_report.json`)

- **Random 3-way split:** `train_base = 1,913`, `cal_fit = 638`, `cal_val = 638`, untouched holdout `random_test = 798` (`fit_eval_overlap_count = 0`).
- **Pre-2024 isolated temporal 3-way split (`temporal_leakage_fixed: true`):** `train_base = 922`, `cal_fit = 307`, `cal_val = 308` (all `Date <= 2023-12-31`), untouched temporal test `time_test = 2,447` (`2024–2025`, excluding ID `1417`).

| Method | Cal-Val Brier / ECE / LogLoss | Random Acc (`n=798`) | Random Brier / ECE | Temporal Acc (`n=2447`) | Temporal Brier / ECE | Temporal ROC-AUC |
|---|---:|---:|---:|---:|---:|---:|
| `raw_logreg` (Word) | 0.0462 / 0.1212 / 0.1979 | 94.61% | 0.0525 / 0.1065 | 84.39% | 0.1092 / 0.2214 | 0.9879 |
| **`platt_sigmoid` (Production Model Family)** | **0.0244 / 0.0223 / 0.1020** | **95.24%** | **0.0364 / 0.0181** | **93.34%** | **0.0492 / 0.0589** | **0.9879** |
| `isotonic` (Word) | 0.0233 / 0.0138 / 0.1047 | 94.99% | 0.0368 / 0.0146 | 94.03% | 0.0448 / 0.0381 | 0.9854 |
| `linear_svc_platt` | 0.0232 / 0.0196 / 0.0970 | 95.36% | 0.0341 / 0.0135 | 93.01% | 0.0504 / 0.0603 | 0.9882 |
| `word_char_lsa_raw` | 0.0303 / 0.0181 / 0.1177 | 95.24% | 0.0365 / 0.0113 | 91.01% | 0.0653 / 0.0910 | 0.9864 |
| `word_char_lsa_platt` | 0.0296 / 0.0194 / 0.1158 | 95.11% | 0.0358 / 0.0155 | 92.97% | 0.0518 / 0.0574 | 0.9864 |

*(Note: Platt Sigmoid preserves linear TF-IDF decision boundaries cleanly via calibrated log-odds scaling while smoothing step discontinuities that non-parametric Isotonic binning exhibits on sparse OOD inputs.)*

---

## 4. Module B — Headline–Content Consistency (`relation.joblib`, `relation-paired-v2`)

| Split / Benchmark | Model | Accuracy | Macro-F1 | ROC-AUC | PR-AUC |
|---|---|---:|---:|---:|---:|
| Random Stratified (`n=798`) | `logreg_relation` (Paired TF-IDF + 6 Stem/Sim) | **98.62%** | **97.04%** | 0.9936 | 0.9989 |
| Time-Based (`2024–2025`, `n=2447`) | `logreg_relation` | 95.71% | 91.42% | 0.9829 | 0.9956 |
| Within-Fake Random (`n=399`, leaks domains) | `paired_within_fake_only` | 94.99% | 93.92% | 0.9917 | 0.9974 |
| Within-Fake Domain-Grouped (`n=1435`) | `within_fake_domain_grouped` | **2.23%** | 2.20% | 0.1447 | — |
| Swapped-Real 200-Pair Benchmark (`swapped_real`) | Hybrid 3-way triage (`overlap_threshold=0.42`) | **96.5% flagged** | — | — | — |
| Matched-Real 200-Pair Benchmark (`matched_real`) | Hybrid 3-way triage | **2.0% false alarm** | — | — | — |
