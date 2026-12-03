# Probability Calibration, OOV Diagnostics & Uncertainty Rejection Report

> **Source Data:** `ml/reports/calibration_report.json`, `ml/reports/calibration_thresholds.json`, `ml/artifacts/fake_real_production.metadata.json`, and `ml/explain.py`. Calibrators and thresholds were evaluated strictly via a disjoint 3-way partition inside training data (`train_base = 1,913` / `cal_fit = 638` / `cal_val = 638`, `fit_eval_overlap_count = 0`) and never tuned on test splits.

---

## 1. Probability Calibration Comparison (Raw vs Platt Sigmoid vs Isotonic)

Raw regularized Logistic Regression on high-dimensional TF-IDF features under-scales extreme probabilities, resulting in high Expected Calibration Error (`ECE = 0.1065` random / `0.1242` time). Wrapping TF-IDF + `LogisticRegression(C = 3.0)` inside 5-fold Platt Sigmoid calibration (`CalibratedClassifierCV(..., method="sigmoid", cv=5)`) produced production `fake_real_production.joblib` (`fake-real-v3-sigmoid`, `1,816,390` bytes, SHA-256 `93f254719cd8a32c...`).

### 1.1 Internal Disjoint Calibration Validation (`cal_val`, `n = 638`)

| Method | Accuracy | Macro-F1 | Brier Score | ECE | Log Loss | Mean Max Prob | `< 0.60` Low-Conf Rate |
|---|---:|---:|---:|---:|---:|---:|---:|
| Raw LogReg (`C = 3.0`) | `0.9687` | `0.9686` | `0.0462` | `0.1212` | `0.1979` | `0.8498` | `0.0596` |
| **Platt Sigmoid (`cal_fit` -> `cal_val`, Promoted)** | `0.9687` | `0.9687` | `0.0244` | `0.0223` | **`0.1020`** | `0.9551` | **`0.0110`** |
| Isotonic (`cal_fit` -> `cal_val`) | **`0.9749`** | **`0.9749`** | **`0.0233`** | **`0.0138`** | `0.1047` | `0.9689` | `0.0157` |
| LinearSVC + Platt (benchmark) | `0.9702` | `0.9702` | `0.0232` | `0.0196` | `0.0970` | `0.9579` | `0.0157` |

*Selection note:* Using strict proper scoring rules `(LogLoss, Brier, ECE)` on untouched `cal_val`, `best_calibrator_on_validation` in `calibration_report.json` promoted **`platt_sigmoid`** (`LogLoss = 0.1020` vs `isotonic 0.1047` and `raw 0.1979`) to live production (`fake-real-v3-sigmoid`). *(Earlier pre-fix v0.2.0 had leaked `cal_fit` into `cal_val`, falsely giving Isotonic `ECE = 0.0000`.)*

### 1.2 Holdout Test Calibration Generalization

| Split | Method | Accuracy | Macro-F1 | Brier Score | ECE | Log Loss | Mean Max Prob |
|---|---|---:|---:|---:|---:|---:|---:|
| **Random Stratified (`n = 798`)** | Raw LogReg (`raw_logreg`) | `0.9461` | `0.9461` | `0.0525` | `0.1065` | `0.2094` | `0.8485` |
| **Random Stratified (`n = 798`)** | **Platt Sigmoid (`platt_sigmoid`)** | **`0.9524`** | **`0.9524`** | **`0.0364`** | **`0.0181`** | **`0.1276`** | `0.9506` |
| **Random Stratified (`n = 798`)** | Isotonic (`isotonic`) | `0.9499` | `0.9499` | `0.0368` | `0.0146` | `0.1537` | `0.9636` |
| **Time-Based (`n = 2,447`)** | Raw LogReg | `0.9804` | `0.9802` | `0.0346` | `0.1242` | `0.1687` | `0.8614` |
| **Time-Based (`n = 2,447`)** | **Platt Sigmoid (`platt_sigmoid`)** | **`0.9845`** | **`0.9843`** | **`0.0133`** | **`0.0161`** | **`0.0586`** | `0.9694` |
| **Time-Based (`n = 2,447`)** | Isotonic | `0.9849` | `0.9847` | `0.0122` | `0.0094` | `0.0596` | `0.9806` |

*(Platt Sigmoid cuts random-test ECE by `-83.0%` (`0.1065` -> `0.0181`) and Brier score by `-30.7%` (`0.0525` -> `0.0364`), while improving random Log Loss (`0.2094 -> 0.1276`) and generalizing cleanly across temporal shift (`0.1687 -> 0.0586`).)*

---

## 2. Validation Confidence Threshold Sweep & Abstention Trade-Off (`cal_val`, `n = 638`)

| Confidence Threshold (`max_prob < thr`) | Coverage (Non-Deferred) | Selective Accuracy on Covered | Low-Confidence Deferral Rate | Share of Validation Errors Flagged | Selected |
|---:|---:|---:|---:|---:|:---:|
| **`0.55`** | **`0.9906`** (`99.06%`) | **`0.9763`** (`97.63%`) | **`0.0094`** (`0.94%`) | `0.2500` (`25.00%`) | **Selected** |
| `0.60` | `0.9890` (`98.90%`) | `0.9778` (`97.78%`) | `0.0110` (`1.10%`) | `0.3000` (`30.00%`) | — |
| `0.65` | `0.9734` (`97.34%`) | `0.9807` (`98.07%`) | `0.0266` (`2.66%`) | `0.4000` (`40.00%`) | — |
| `0.70` | `0.9639` (`96.39%`) | `0.9837` (`98.37%`) | `0.0361` (`3.61%`) | `0.5000` (`50.00%`) | — |

Selected **`confidence_threshold = 0.55`** preserves high prediction coverage (`99.06%` on disjoint `cal_val`, `n = 638`) while keeping selective accuracy at `97.63%` and flagging `25.00%` of remaining validation misclassifications (`calibration_report.json`, `calibration_thresholds.json`).

---

## 3. Out-of-Vocabulary (OOV) Validation Distribution & Cutoffs (`cal_val`, `n = 638`)

Measured over untouched in-distribution `cal_val` articles against the `train_base`-fitted TF-IDF unigram vocabulary:

- **`val_in_dist_mean`:** `0.1365` (`13.65%`)
- **`val_in_dist_p95`:** `0.2407` (`24.07%`)
- **`val_in_dist_p99`:** `0.3057` (`30.57%`)
- **`val_in_dist_max`:** `0.6078` (`60.78%`)

Because **`99%` of in-distribution validation articles had `oov_rate <= 0.3057`** (`30.57%`, with `mean = 13.65%`), setting **`oov_threshold = 0.50`** (`50%`) creates a wide ~`19.4`-percentage-point safety margin above `p99` to catch foreign-script inputs, novel slang, or heavily corrupted text without triggering false positives on ordinary Bangla news articles (even if an extreme rare in-distribution outlier up to `0.6078` may be surfaced for caution).

Similarly, **`short_input_words = 25`** (or raw text `< 20` characters) flags snippets whose token counts fall inside the region severely affected by length bias (Real median `250` words vs Fake median `53` words).

---

## 4. Operational Uncertainty & Rejection Status Taxonomy (`ml/explain.py`)

Every `/api/analyze` prediction returns `prediction_status` (primary alert) and `prediction_statuses` (all triggered statuses) alongside explanatory `reasons` without mutating the underlying verdict or probabilities:

1. **`Normal prediction`** — None of the uncertainty flags below triggered.
2. **`Low confidence`** — `max_probability < confidence_threshold` (`0.55`).
3. **`Unusual input`** — `bangla_char_ratio < 0.35` (non-Bangla / garbage script dominance) or `oov_rate >= 0.70`.
4. **`Short input`** — `token_count < 25` words or `len(text.strip()) < 20` characters.
5. **`High unseen vocabulary`** — `oov_rate > oov_threshold` (`0.50`).
6. Multiple simultaneous warnings are tracked in `prediction_statuses` (with `uncertain: true`) and displayed via dedicated UI status banners rather than silent confidence display.

![Calibration Reliability Curve](../figures/calibration_reliability.png)
