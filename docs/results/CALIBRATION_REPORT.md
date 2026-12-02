# Probability Calibration, OOV Diagnostics & Uncertainty Rejection Report

> **Source Data:** `ml/reports/calibration_report.json`, `ml/reports/calibration_thresholds.json`, `ml/artifacts/fake_real_calibrated.metadata.json`, and `ml/explain.py`. All thresholds were selected strictly on internal training/validation splits (`n_val = 575`) and never tuned on test splits.

---

## 1. Probability Calibration Comparison (Raw vs Platt Sigmoid vs Isotonic)

Raw regularized Logistic Regression on high-dimensional TF-IDF features frequently under-estimates extreme probabilities, resulting in high Expected Calibration Error (`ECE ~ 0.10`). Wrapping the TF-IDF + Logistic Regression pipeline (`C = 3.0`) inside `CalibratedClassifierCV(..., cv=5)` produced `fake_real_calibrated.joblib` (`1,818,886` bytes, SHA-256 `133159159e27fadd4867a3e7c02763e1ff5f2c19fcbe483a1dd02b4c356ddd2d`).

### 1.1 Internal Calibration Validation (`n = 575`)

| Method | Accuracy | Macro-F1 | Brier Score | ECE | Log Loss | Mean Max Prob | `< 0.60` Low-Conf Rate |
|---|---:|---:|---:|---:|---:|---:|---:|
| Raw LogReg (`C = 3.0`) | `0.9704` | `0.9704` | `0.0396` | `0.1056` | `0.1783` | `0.8833` | `0.0221` (random `0.0501`) |
| Platt Sigmoid (`cv=5`) | `0.9722` | `0.9722` | `0.0219` | `0.0248` | `0.0977` | `0.9591` | `0.0104` |
| **Isotonic (`cv=5`, Selected)** | **`0.9757`** | **`0.9757`** | **`0.0176`** | **`0.0000`** | **`0.0655`** | **`0.9757`** | **`0.0139`** |

*Selection note:* `best_calibrator_on_validation` in `calibration_report.json` selected **`isotonic`** because it achieved the lowest validation Brier Score (`0.0176`), ECE (`0.0000`), and Log Loss (`0.0655`). `Platt Sigmoid` (`sigmoid`) is also tracked on holdout tests because parametric sigmoid calibration generalizes smoothly across distributional shifts (`ECE = 0.0104` on Random test).

### 1.2 Holdout Test Calibration Generalization

| Split | Method | Accuracy | Macro-F1 | Brier Score | ECE | Log Loss | Mean Max Prob |
|---|---|---:|---:|---:|---:|---:|---:|
| **Random Stratified (`n = 798`)** | Raw LogReg | `0.9474` | `0.9473` | `0.0462` | `0.0953` | `0.1869` | `0.8655` |
| **Random Stratified (`n = 798`)** | **Platt Sigmoid** | **`0.9549`** | **`0.9549`** | **`0.0336`** | **`0.0104`** | **`0.1183`** | `0.9545` |
| **Random Stratified (`n = 798`)** | **Isotonic (`fake_real_calibrated`)** | `0.9474` | `0.9473` | `0.0382` | `0.0293` | `0.1604` | `0.9738` |
| **Time-Based (`n = 2,447`)** | Raw LogReg | `0.9845` | `0.9843` | `0.0262` | `0.1059` | `0.1396` | — |
| **Time-Based (`n = 2,447`)** | **Platt Sigmoid** | **`0.9877`** | **`0.9876`** | **`0.0103`** | `0.0148` | — | `0.9746` |
| **Time-Based (`n = 2,447`)** | **Isotonic (`fake_real_calibrated`)** | `0.9865` | `0.9864` | `0.0106` | **`0.0099`** | `0.0476` | `0.9874` |

*(Raw uncalibrated model reduced random-test ECE from `0.0953` to `0.0293` with Isotonic (`-69.3%`) and `0.0104` with Platt Sigmoid (`-89.1%`); Brier score dropped from `0.0462` to `0.0382` / `0.0336`, respectively.)*

---

## 2. Validation Confidence Threshold Sweep & Abstention Trade-Off

| Confidence Threshold (`max_prob < thr`) | Coverage (Non-Deferred) | Selective Accuracy on Covered | Low-Confidence Deferral Rate | Share of Validation Errors Flagged | Selected |
|---:|---:|---:|---:|---:|:---:|
| **`0.55`** | **`0.9809`** (`98.09%`) | **`0.9823`** | **`0.0191`** (`1.91%`) | `0.4118` (`41.18%`) | **Selected** |
| `0.60` | `0.9617` (`96.17%`) | `0.9819` | `0.0383` (`3.83%`) | `0.4118` | — |
| `0.65` | `0.9252` (`92.52%`) | `0.9887` | `0.0748` (`7.48%`) | `0.6471` (`64.71%`) | — |
| `0.70` | `0.8835` (`88.35%`) | `0.9941` | `0.1165` (`11.65%`) | `0.8235` (`82.35%`) | — |

Selected **`confidence_threshold = 0.55`** maximizes prediction coverage (`98.09%`) while lifting selective accuracy above `98.2%` and flagging `41.18%` of validation misclassifications (`calibration_thresholds.json`).

---

## 3. Out-of-Vocabulary (OOV) Validation Distribution & Cutoffs

Measured over in-distribution validation articles against fitted TF-IDF unigram vocabulary:

- **`val_in_dist_mean`:** `0.1338` (`13.38%`)
- **`val_in_dist_p95`:** `0.2433` (`24.33%`)
- **`val_in_dist_p99`:** `0.3056` (`30.56%`)
- **`val_in_dist_max`:** `0.3902` (`39.02%`)

Because every in-distribution validation article had `oov_rate <= 0.3902`, setting **`oov_threshold = 0.50`** (`50%`) creates a clean safety margin above the validation maximum (`0.3902`) to detect foreign domains, novel slang, or heavily noisy text without false positives on normal news articles.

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
