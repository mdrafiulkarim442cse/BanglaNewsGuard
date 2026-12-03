# BanglaNewsGuard v1.0 — Verified Model Evaluation Report (`docs/MODEL_EVALUATION.md`)

**Project:** BanglaNewsGuard **v1.0** · Designed & Developed by Md. Rafiul Karim · © 2026 Md. Rafiul Karim. All rights reserved.  
**Evaluation Date:** 2026-12-03 (`seed = 42`, Dataset: `BanglaFakeNews2025 v3`, Mendeley Data, DOI `10.17632/c6hf7g5f3t.3`, CC BY 4.0: `3,987` deduplicated rows across `22` canonical domains; `Article ID 1417` excluded from `time_based`)  
**Source Reports:** `ml/reports/fake_real_evaluation.json`, `calibration_report.json`, `relation_evaluation.json`, `length_bias_evaluation.json`, `model_selection_report.json`

---

## 1. Module A — Fake / Real Classification Across 4 Holdout Protocols

| Model | Random (`n=798`) Acc [95% CI] | Random Macro-F1 | Near-Dup Grouped (`n=797`) Acc | Canonical Domain Grouped (`n=2,036`) Acc | Canonical Grouped Macro-F1 | Time Clean (`n=2,447`) Acc | Time Macro-F1 | Latency (ms/item) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| `logreg_reg_tuned` (Word 1–2g, `C=3.0`) | `95.11%` [93.39–96.40%] | `95.11%` | `96.49%` | `29.17%` [27.24–31.19%] | `22.92%` | `87.41%` | `87.41%` | `0.853` |
| `logreg_word_char` (Word+Char `3–5g`) | **`95.86%`** [94.25–97.04%] | **`95.86%`** | **`96.99%`** | `29.52%` | `23.41%` | `89.50%` | `89.50%` | `2.641` |
| **`logreg_word_char_lsa` (+TruncatedSVD 64)** | `95.24%` [93.53–96.51%] | `95.24%` | `96.49%` | **`30.70%`** | **`25.31%`** | **`92.40%`** [91.28–93.38%] | **`92.39%`** | `4.396` |
| `logreg_separate_hc` (Sep H+C Union) | `95.11%` | `95.11%` | `96.49%` | `29.72%` | `23.53%` | `87.33%` | `87.33%` | `0.883` |
| `svc_headline_content` (`LinearSVC`) | `95.61%` | `95.61%` | `96.74%` | `30.21%` | `24.52%` | `90.68%` | `90.68%` | `0.674` |
| `logreg_headline_content` (`C=1.0` default) | `94.74%` | `94.73%` | `96.74%` | `29.03%` | `22.64%` | `83.16%` | `83.10%` | `0.616` |
| `logreg_content_only` | `94.99%` | `94.98%` | `96.36%` | `29.03%` | `22.64%` | `81.90%` | `81.79%` | `0.534` |
| `logreg_fixed_100w` (truncated) | `91.85%` | `91.83%` | `93.73%` | `29.47%` | `23.10%` | `77.81%` | `77.49%` | `0.324` |

> **Key CPU NLP Finding:** Adding `char_wb (3–5g)` + dense `TruncatedSVD(64)` LSA concept features (`logreg_word_char_lsa`) lifts clean future temporal generalization from **`87.41%` $\rightarrow$ `92.40%`** (`+4.99` points) and cuts temporal Long-Fake (`>= 150w`) false-real errors from **`35.86%` (`142/396`) $\rightarrow$ `14.14%` (`56/396`)** while running cleanly in `3.5–4.4 ms/article` on CPU.

---

## 2. Nested Publisher-Grouped Cross-Validation & Pooled OOF Reality Check

All outer folds enforced zero domain overlap and performed **nested group-disjoint inner tuning**. Crucially, computing **pooled Out-Of-Fold (`OOF`) predictions** across all `3,987` rows exposes how reporting mixed-fold means alone overstates cross-publisher accuracy:

### A. `StratifiedGroupKFold(5)` & `GroupKFold(5)` Summary (`n = 3,987`)

| Protocol & Model | Mixed-Class Fold Mean Acc (± std) | Pooled OOF Acc [95% CI] | Pooled OOF Bal Acc | Pooled OOF Macro-F1 | Pooled OOF Confusion Matrix `[[TN, FP], [FN, TP]]` |
|---|---:|---:|---:|---:|---|
| `SGKF(5)` `logreg_word` | `67.82%` (±31.64%) | `48.46%` [46.91–50.01%] | `48.47%` | `33.60%` | `[[23, 1971], [84, 1909]]` |
| `SGKF(5)` `logreg_word_balanced` | `70.18%` (±32.81%) | `50.51%` [48.96–52.06%] | `50.53%` | `35.85%` | `[[54, 1940], [33, 1960]]` |
| `SGKF(5)` `svc_word_balanced` | **`70.59%`** (±32.43%) | `50.92%` [49.36–52.47%] | `50.93%` | `36.88%` | `[[75, 1919], [38, 1955]]` |
| `SGKF(5)` `logreg_word_char` | `70.46%` (±32.05%) | **`51.39%`** [49.84–52.94%] | **`51.40%`** | **`38.18%`** | `[[103, 1891], [47, 1946]]` |
| `GroupKFold(5)` `logreg_word_balanced` | `78.06%` (±41.26%) | `50.24%` [48.69–51.79%] | `50.25%` | `35.52%` | `[[49, 1945], [39, 1954]]` |
| `GroupKFold(5)` `logreg_word_char` | `77.92%` (±40.37%) | `50.87%` [49.31–52.42%] | `50.88%` | `37.20%` | `[[84, 1910], [49, 1944]]` |

### B. Full 22-Domain Nested `Leave-One-Publisher-Out` (`LOGO`, Balanced LogReg)

- **All 22 Canonical Domains Pooled OOF (`n = 3,987`):** Accuracy **`50.01%`** (`95% CI [48.46%, 51.56%]`), Balanced Accuracy **`50.02%`**, Macro-F1 **`35.00%`**, CM `[[39, 1955], [38, 1955]]`.
- **9 Major Domains ($\ge 50$ rows) Pooled OOF (`n = 3,940`):** Accuracy **`49.70%`** (`95% CI [48.14%, 51.26%]`), Balanced Accuracy **`49.96%`**, Macro-F1 **`34.78%`**.

| Held-Out Canonical Domain | `n` | True (Real / Fake) | Acc [95% CI] | Bal Acc | Macro-F1 / Metric Status |
|---|---:|---|---:|---:|---|
| `Facebook Page` | `1,426` | `0` Real / `1,426` Fake | **`2.31%`** [1.65–3.23%] | — | Undefined (1-class: zero True Real) |
| `Prothom Alo` | `600` | `587` Real / `13` Fake | `97.50%` [95.92–98.48%] | `57.35%` | `59.89%` |
| `Earki.com` | `527` | `0` Real / `527` Fake | **`0.19%`** [0.03–1.07%] | — | Undefined (1-class: zero True Real) |
| `Samakal` | `364` | `363` Real / `1` Fake | `98.63%` [96.83–99.41%] | `49.45%` | `49.65%` |
| `Ittefaq` | `321` | `318` Real / `3` Fake | `95.33%` [92.43–97.15%] | `64.62%` | `54.68%` |
| `Independent News` | `228` | `225` Real / `3` Fake | `96.93%` [93.80–98.51%] | `49.11%` | `49.22%` |
| `News 24` | `182` | `178` Real / `4` Fake | `93.41%` [88.83–96.19%] | `47.75%` | `48.30%` |
| `Bangladesh Pratidin` | `156` | `155` Real / `1` Fake | `98.08%` [94.50–99.34%] | `49.35%` | `49.51%` |
| `Jamuna TV` | `136` | `133` Real / `3` Fake | `95.59%` [90.71–97.96%] | `48.87%` | `48.87%` |
| Minor portals (`13` domains, `<50` rows each) | `47` | All `47` Real (`0` Fake) | `100.00%` on top 3 (`Dhaka Tribune` `17`, `BBC News` `9`, `Amar Sangbad` `8`) | — | Undefined individually (1-class; pooled in 22-domain OOF) |

---

## 3. Leak-Free 3-Way Calibration Study (`train_base=1,913 / cal_fit=638 / cal_val=638`)

Zero samples overlap between base training, calibrator fitting (`cal_fit`), and selection/threshold tuning (`cal_val`). Selected on `cal_val` via proper scoring rule `(LogLoss, Brier, ECE)`: **`platt_sigmoid` $\rightarrow$ promoted to live production (`fake-real-v3-sigmoid`)**.

| Method | `cal_val` Acc (`n=638`) | `cal_val` Brier / ECE / LogLoss | Random Acc (`n=798`) | Random Brier / ECE / LogLoss | Time Acc (`n=2,447`) | Time Brier / ECE / LogLoss |
|---|---:|---:|---:|---:|---:|---:|
| `raw_logreg` | `96.87%` | `0.0462` / `0.1212` / `0.1979` | `94.61%` | `0.0525` / `0.1065` / `0.2094` | `98.04%` | `0.0346` / `0.1242` / `0.1687` |
| **`platt_sigmoid` (Promoted)** | `96.87%` | `0.0244` / `0.0223` / **`0.1020`** | **`95.24%`** | **`0.0364`** / `0.0181` / **`0.1276`** | `98.45%` | `0.0133` / `0.0161` / **`0.0586`** |
| `isotonic` | `97.49%` | `0.0233` / `0.0138` / `0.1047` | `94.99%` | `0.0368` / `0.0146` / `0.1537` | `98.49%` | `0.0122` / `0.0094` / `0.0596` |
| `linear_svc_platt` (benchmark) | `97.02%` | `0.0232` / `0.0196` / `0.0970` | `95.36%` | `0.0341` / `0.0135` / `0.1199` | `98.53%` | `0.0111` / `0.0105` / `0.0479` |

---

## 4. Error Analysis (False Positives vs False Negatives — Tuned Word LogReg)

| Split (`n_eval`) | Total Errors (Rate) | FP (`Fake -> Real`) Count / Mean Len / Top Domains | FN (`Real -> Fake`) Count / Mean Len / Top Domains |
|---|---:|---|---|
| `random_stratified` (`798`) | `39` (`4.89%`) | `29` (`189.4w` mean; `19` Facebook Page, `6` Earki.com, `2` Prothom Alo; `13` $\ge 150\text{w}$, `12` `60–149w`) | `10` (`308.9w` mean; `6` Ittefaq, `3` Samakal, `1` News 24; `9` $\ge 150\text{w}$) |
| `source_grouped_domain` (`2,036`) | `1,442` (`70.83%`) | `1,434` (`56.6w` mean, `85.75%` conf!; `1,419` withheld Facebook Page, `1,048 <60w`) | `8` (`528.9w` mean; `8` Prothom Alo) |
| `time_based` (`2,447`) | `308` (`12.59%`) | `299` (`153.7w` mean; `163` Facebook Page, `120` Earki.com; `142 >=150w` `35.86%`) | `9` (`272.2w` mean; `4` Ittefaq, `2` Samakal) |

---

## 5. Module B — Headline–Content Relation & Swapped-Real Benchmarks

- **Dataset Relation Audit (`n = 3,987`):** Real (`Related = 1,993`, `Unrelated = 0`), Fake (`Related = 1,458`, `Unrelated = 536`). **`Earki.com` supplies `527 / 536` (`98.32%`) of all `Unrelated` records.**

| Split / Benchmark | Model / Method | Accuracy | Balanced Acc | Macro-F1 |
|---|---|---:|---:|---:|
| `random_stratified` (`798`) | `logreg_relation` (Paired C=`1.0`) | `98.62%` | `97.23%` | `97.04%` |
| `random_stratified` (`798`) | `logreg_relation_lsa_paired` (+SVD `48`) | `98.75%` | **`97.70%`** | `97.32%` |
| `source_grouped_domain` | `logreg_relation` vs `lsa_paired` vs `svc` | `71.46%` / `34.18%` / `90.82%` | `52.43%` / `50.40%` / `45.47%` | `41.85%` / `25.59%` / `47.59%` |
| `time_based` | `logreg_relation` vs `logreg_relation_lsa_paired` | `95.71%` / `94.16%` | `89.03%` / **`92.11%`** | `91.42%` / `89.64%` |
| `within_fake_random` (`n=399`, Label=0) | `paired_within_fake_only` (`C=2.0`) | `94.99%` | `96.28%` | `93.92%` |
| **`within_fake_domain_grouped` (`n=1,435`, Label=0)** | Disjoint Fake domains (`Facebook Page` vs `Earki.com`) | **`2.23%`** | `34.31%` | `2.20%` |
| **Isolated 200-Pair Swapped-Real Mismatch Benchmark** | `relation.joblib` binary / `lsa_paired` / **3-Way Hybrid Triage** | Matched Related: `100%` / `100%` / **`98.0%`** (`2.0%` warn) | Swapped Catch Rate: `1.5%` / `11.5%` / **`96.5%`** | Not mixed into training |
- Note: Existing `50`-pair `synthetic_stress_report.json` stress test also shows **`100.0%`** matched kept Related (`2.0%` false warning) and **`100.0%`** swapped caught/flagged (`6.0%` by binary model alone).
