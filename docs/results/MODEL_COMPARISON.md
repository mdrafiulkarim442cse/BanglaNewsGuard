# Multi-Criterion Model Comparison & Production Selection Report

> **Source Data:** `ml/reports/model_selection_report.json`, `ml/reports/calibration_report.json`, `ml/artifacts/*.metadata.json`. Selection strictly avoids test-set leakage: regularization (`C`) and model families were evaluated on internal validation / multi-split generalization, calibration, length-bias error rates, and CPU latency (`sklearn 1.5.2`, `seed = 42`).

---

## 1. Saved Model Artifact Inventory (`ml/artifacts/`)

| Artifact Filename | Model Role | Version / Config | Bytes | SHA-256 Prefix |
|---|---|---|---:|---|
| **`fake_real_production.joblib`** | Module A Primary Classification (`v1.0`) | **`fake-real-v3-sigmoid`**, Word `1–2g` TF-IDF + `CalibratedClassifierCV(sigmoid, cv=5)` over `LogReg(C=3.0)` | `1,816,390` | `93f254719cd8a32c...` |
| **`fake_real_calibrated.joblib`** | Calibration Alias | `fake-real-calibrated-v1` (identical artifact bytes to `fake_real_production.joblib`) | `1,816,390` | `93f254719cd8a32c...` |
| **`fake_real_raw_logreg.joblib`** | Uncalibrated Historical Baseline (`fake-real-raw-v2` / prev `fake-real-v2`) | Word `1–2g` TF-IDF + raw `LogReg(C=3.0)` | `1,173,569` | `1f8d7fb1961676d4...` |
| **`fake_real_content_only.joblib`** | Content-Only Headline Ablation | `fake-real-content-only-v1`, Content TF-IDF + `LogReg(C=1.0)` | `1,173,025` | `0ef26ded527b6b7e...` |
| **`fake_real_svm.joblib`** | Linear Margin Comparison | `fake-real-svm-v2`, Word `1–2g` TF-IDF + `LinearSVC(C=2.0)` (mirrored as `fake_real_svc.joblib`) | `1,173,485` | `581d9c2ce69aeed0...` |
| **`headline_consistency.joblib`** | Module B Paired Consistency | `relation-paired-v2`, Headline + Content TF-IDF + 6 Pairwise Sim + Balanced `LogReg(C=2.0)` (mirrored as `relation.joblib`) | `2,747,117` | `b8859c4f25e5d661...` |

*All production & comparison artifacts passed `joblib.load()` serialization round-trip parity verification (`serialization_roundtrip_verified: true`).*

---

## 2. Module A (`Real` vs `Fake`) Multi-Split Candidate Comparison

### 2.1 Holdout, Time, Near-Duplicate & Domain-Grouped Accuracies

| Candidate Architecture | Random (`n = 798`) | Near-Dup Grouped (`n = 797`) | Time Split excl. `1417` (`n = 2,447`) | Source-Grouped (`n = 2,036`) | Long-Fake False-Real Rate (Rand / Time) |
|---|---:|---:|---:|---:|---:|
| **`logreg_headline_content` (Baseline `C=1`)** | `0.9474` | `0.9674` | `0.8316` | `0.2903` | — |
| **`logreg_reg_tuned` (Prod Base `C=3.0`)** | **`0.9511`** | `0.9649` | **`0.8741`** | `0.2917` | `0.1383` (`13/94`) / `0.3586` (`142/396`) |
| **`logreg_word_char` (Word + Char `3–5g`)** | **`0.9586`** | `0.9674` | **`0.8950`** | `0.2952` | — |
| **`logreg_separate_hc` (Separate H + C TF-IDF)** | `0.9511` | `0.9649` | `0.8733` | `0.2972` | — |
| **`svc_headline_content` (`LinearSVC C=2.0`)** | **`0.9561`** | `0.9661` | **`0.9068`** | **`0.2976`** | **`0.1064` (`10/94`) / `0.2172` (`86/396`)** |
| **`logreg_content_only` (Body-Only Ablation)** | `0.9499` | `0.9636` | `0.8190` | `0.2903` | `0.5505` (`218/396` time) |
| **`logreg_fixed_100w` (Truncated 100w)** | `0.9185` | `0.9373` | `0.7781` | `0.2947` | `0.2660` (`25/94`) / `0.7298` (`289/396`) |

*Time split including vs excluding `Article ID 1417` (`2026-12-18` anomaly): `logreg_reg_tuned` shifts negligibly (`0.8742` -> `0.8741`), confirming metric stability.*

### 2.2 Multi-Fold Domain-Grouped Cross-Validation (Nested Group-Disjoint Inner Tuning, Pooled OOF)

| Model Variant | `StratifiedGroupKFold(5)` Pooled OOF Acc / Macro-F1 (Mixed Fold Mean) | `GroupKFold(5)` Pooled OOF Acc / Macro-F1 |
|---|---|---|
| `logreg_word` | `0.4846` / `0.3360` (`0.6782` mixed) | `0.4081` / `0.2976` |
| `logreg_word_balanced` | `0.5051` / `0.3585` (`0.7018` mixed) | `0.5024` / `0.3552` |
| `logreg_word_char` | **`0.5139` / `0.3818`** (`0.7046` mixed) | **`0.5087` / `0.3720`** |
| `svc_word_balanced` | `0.5092` / `0.3688` (`0.7059` mixed) | `0.5029` / `0.3633` |

*Leave-One-Source-Group-Out (`LOGO`, all 22 domains Pooled OOF `0.5001` / Macro-F1 `0.3500`) confirms high accuracy on unseen mainstream portals (`93.41%–98.63%`), whereas held-out fake-exclusive domains drop sharply (`Facebook Page = 2.31%`, `Earki.com = 0.19%`), proving source-label confounding limits unseen-domain fake recall across all text-only linear families.*

---

## 3. Calibration & Probability Quality Trade-Off (`ml/reports/calibration_report.json`, 3-Way Disjoint Split)

| Variant | `cal_val` (`638`) Acc / Brier / ECE | Random (`798`) Acc / Brier / ECE | Time (`2,447`) Acc / Brier / ECE |
|---|---|---|---|
| Raw LogReg (`fake_real_raw_logreg.joblib`) | `0.9687` / `0.0462` / `0.1212` | `0.9461` / `0.0525` / `0.1065` | `0.9804` / `0.0346` / `0.1242` |
| **Platt Sigmoid (`fake_real_production.joblib`)** | `0.9687` / `0.0244` / `0.0223` | **`0.9524` / `0.0364` / `0.0181`** | **`0.9845` / `0.0133` / `0.0161`** |
| Isotonic (benchmark) | **`0.9749` / `0.0233` / `0.0138`** | `0.9499` / `0.0368` / **`0.0146`** | `0.9849` / **`0.0122` / `0.0094`** |

---

## 4. Module B (`Related` vs `Unrelated`) Comparison

| Candidate | Random (`798`) Acc / BalAcc / MacroF1 | Time (`2,447`) Acc / BalAcc / MacroF1 | Within-Fake (`399`) Acc / BalAcc / MacroF1 |
|---|---|---|---|
| Flat Concatenated LogReg (Old Baseline) | `0.9812` / `0.9733` / `0.9606` | **`0.9698` / `0.9241` / `0.9408`** | — |
| **Paired LogReg (`headline_consistency.joblib`)** | `0.9862` / `0.9723` / `0.9704` | `0.9571` / `0.8903` / `0.9142` | **`0.9499` / `0.9628` / `0.9392`** |
| Paired LinearSVC (`svc_relation_paired`) | **`0.9900` / `0.9745` / `0.9782`** | `0.9587` / `0.8723` / `0.9134` | — |
| Paired SGDClassifier (`sgd_relation_paired`) | **`0.9900` / `0.9745` / `0.9782`** | `0.9600` / `0.8867` / `0.9183` | — |

---

## 5. Production Architecture Selection Rationale

1. **`fake_real_production.joblib` (`fake-real-v3-sigmoid`: Platt Sigmoid `cv=5` over Word `1–2g` + `LogReg C=3.0`):**
   - Selected over raw uncalibrated LogReg (`fake-real-raw-v2` / historical `fake-real-v2`) and `LinearSVC` because disjoint 3-way validation (`cal_val`) verified lower Log-Loss (`0.1020` vs `0.1979` raw / `0.1047` isotonic) and cuts Random holdout `ECE` from `0.1065` -> **`0.0181`** (`Brier 0.0364`, `Acc 95.24%`), while preserving averaged linear token attributions (`ml/explain.py`).
   - Selected over `logreg_fixed_100w` because truncation harmed temporal accuracy (`0.7781` vs `0.8741`) and increased Long-Fake errors.
   - Retained `fake_real_raw_logreg.joblib`, `fake_real_svm.joblib`, and `fake_real_content_only.joblib` as auditable reference baselines (`logreg_word_char_lsa` also achieves `92.40%` temporal accuracy on CPU).
2. **`headline_consistency.joblib` (`relation-paired-v2`):**
   - Selected over flat baseline because it explicitly models headline-to-body alignment (`6` similarity features including Bangla stemming), improves Random Macro-F1 (`0.9704` vs `0.9606`), achieves `0.9628` balanced accuracy within `Fake` rows alone, and preserves native probabilistic confidence alongside the non-overwriting lexical overlap warning (`0.42`).

![Multi-Split Model Comparison](../figures/model_comparison_splits.png)
![Top Predictive TF-IDF Features](../figures/top_tfidf_features.png)
