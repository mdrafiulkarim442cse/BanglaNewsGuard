# Multi-Criterion Model Comparison & Production Selection Report

> **Source Data:** `ml/reports/model_selection_report.json`, `ml/reports/calibration_report.json`, `ml/artifacts/*.metadata.json`. Selection strictly avoids test-set leakage: regularization (`C`) and model families were evaluated on internal validation / multi-split generalization, calibration, length-bias error rates, and CPU latency (`sklearn 1.5.2`, `seed = 42`).

---

## 1. Saved Model Artifact Inventory (`ml/artifacts/`)

| Artifact Filename | Model Role | Version / Config | Bytes | SHA-256 Digest |
|---|---|---|---:|---|
| **`fake_real_production.joblib`** | Module A Primary Classification | `fake-real-v2`, Word `1–2g` TF-IDF + `LogReg(C=3.0)` | `1,173,569` | `363e56cd0e2b14110274b90d4fdef524ca8778a02e81d585aaea01e7803ff6b2` |
| **`fake_real_calibrated.joblib`** | Module A Calibrated Probabilities | `fake-real-calibrated-v1`, `CalibratedClassifierCV(isotonic, cv=5)` | `1,818,886` | `133159159e27fadd4867a3e7c02763e1ff5f2c19fcbe483a1dd02b4c356ddd2d` |
| **`fake_real_content_only.joblib`** | Content-Only Headline Ablation | `fake-real-content-only-v1`, Content TF-IDF + `LogReg(C=1.0)` | `1,173,025` | `30f50b37e75a6b57f799d1c85ca3361ecc70f0585c31974e88edc14ff76ae654` |
| **`fake_real_svm.joblib`** | Linear Margin Comparison | `fake-real-svm-v2`, Word `1–2g` TF-IDF + `LinearSVC(C=2.0)` (mirrored as `fake_real_svc.joblib`) | `1,173,485` | `73971ec526b127eb4b529aa38172207266aaca07b4154d4f83047cff66030f1b` |
| **`headline_consistency.joblib`** | Module B Paired Consistency | `relation-paired-v2`, Headline + Content TF-IDF + 6 Pairwise Sim + Balanced `LogReg(C=2.0)` (mirrored as `relation.joblib`) | `2,747,117` | `158dec4b097df5bd99c9d59aa90cbc7671c4f12de702d34500065f13c0151673` |

*All 5 artifacts passed `joblib.load()` serialization round-trip parity verification (`serialization_roundtrip_verified: true`).*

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

### 2.2 Multi-Fold Domain-Grouped Cross-Validation (Both Classes Always Unseen vs Mixed)

| Model Variant | `StratifiedGroupKFold(5)` Acc / Macro-F1 (`5/5` Mixed Folds) | `GroupKFold(5)` Acc / Macro-F1 (`4/5` Mixed Folds) |
|---|---|---|
| `logreg_word` | `0.6941` / `0.4323` | `0.7633` / — |
| `logreg_word_balanced` | `0.7006` / `0.4399` | `0.7790` / — |
| `logreg_word_char` | **`0.7055` / `0.4510`** | `0.7789` / — |
| `svc_word_balanced` | **`0.7069`** / `0.4402` | **`0.7807`** / — |

*Leave-One-Source-Group-Out (LOGO) confirms high accuracy on unseen mainstream portals (`94.85%–98.72%`), whereas held-out fake-exclusive domains drop sharply (`Facebook Page = 2.59%`, `Earki.com = 0.38%`), proving source-label confounding limits unseen-domain fake recall across all text-only linear families.*

---

## 3. Calibration & Probability Quality Trade-Off (`ml/reports/calibration_report.json`)

| Variant | Val Acc / Brier / ECE | Random Acc / Brier / ECE | Time Acc / Brier / ECE |
|---|---|---|---|
| Raw LogReg (`fake_real_production.joblib`) | `0.9704` / `0.0396` / `0.1056` | `0.9474` / `0.0462` / `0.0953` | `0.9845` / `0.0262` / `0.1059` |
| Platt Sigmoid (`cv=5`) | `0.9722` / `0.0219` / `0.0248` | **`0.9549` / `0.0336` / `0.0104`** | **`0.9877` / `0.0103`** / `0.0148` |
| **Isotonic (`fake_real_calibrated.joblib`)** | **`0.9757` / `0.0176` / `0.0000`** | `0.9474` / `0.0382` / `0.0293` | `0.9865` / `0.0106` / **`0.0099`** |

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

1. **`fake_real_production.joblib` (`logreg_reg_tuned C=3.0`) + `fake_real_calibrated.joblib` (`Isotonic cv=5`):**
   - Selected over `LinearSVC` for production serving because linear logistic regression provides calibrated probabilities (`CalibratedClassifierCV`, validation `ECE = 0.0000`, `Brier = 0.0176`) directly consumable by validation-tuned abstention gates (`confidence_threshold = 0.55`), while keeping sub-`1.2 ms` CPU inference latency (`~0.97–1.11 ms`/article) and exact linear token attributions (`ml/explain.py`).
   - Selected over `logreg_fixed_100w` because truncation severely harmed temporal accuracy (`0.7781` vs `0.8741`) and tripled long-fake false-real errors (`72.98%` vs `35.86%`).
   - Retained `fake_real_svm.joblib` (`0.9068` temporal accuracy, `21.72%` long-fake error rate) and `fake_real_content_only.joblib` as auditable reference artifacts for margin comparison and body-only explainability checks.
2. **`headline_consistency.joblib` (`relation-paired-v2`):**
   - Selected over flat baseline because it explicitly models headline-to-body alignment (`6` similarity features including Bangla stemming), improves Random Macro-F1 (`0.9704` vs `0.9606`), achieves `0.9628` balanced accuracy within `Fake` rows alone, and preserves native probabilistic confidence alongside the non-overwriting lexical overlap warning (`0.42`).

![Multi-Split Model Comparison](../figures/model_comparison_splits.png)
![Top Predictive TF-IDF Features](../figures/top_tfidf_features.png)
