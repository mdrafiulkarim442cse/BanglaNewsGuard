# ML Experiments — Ultimate Optimization, Calibration & Threshold Selection

- **Trained at:** 2026-12-03T20:42:52.272649+00:00 (Seed `42`, scikit-learn `1.5.2`)
- **Rows:** `3987` normalized-dedup rows (`3946` near-dup clusters; `22` canonical domains).
- **Date Anomaly (§8):** `Article ID 1417` (`2026-12-18`, Real) excluded cleanly from `time_based` holdout (`n=2447`).
- **Production SHA-256:** `fake_real_production.joblib` (`b9dc384160a2a6ba...`, `fake-real-v3-sigmoid`), `headline_consistency.joblib` (`e9b814c07eca2340...`).
- **Validation-Selected Thresholds (§6 & §7):** `confidence >= 0.55`, `OOV <= 0.5`, `short_words < 25`, `overlap_score >= 0.42`, `calibrator = platt_sigmoid`.

## Headline Holdout Summary

- **Module A Random (`n=798`):** Word LogReg `95.11%`, Word+Char `95.86%`, Word+Char+LSA `95.24%`, Separate H+C `95.11%`, LinearSVC `95.61%`.
- **Module A Calibrated Production (`platt_sigmoid`):** Random Acc `95.24%` (`ECE=0.0181`, `Brier=0.0364` vs raw `ECE=0.1065`), Time Acc `93.34%` (`ECE=0.0589`, `Brier=0.0492`).
- **Module A Near-Dup Grouped (`n=797`):** Word LogReg `96.49%` (Macro-F1 `96.47%`).
- **Module A Canonical Grouped (`n=2036`):** `29.17%` (`Macro-F1 22.92%`); Nested SGKF(5) pooled OOF Acc `50.51%` (Bal Acc `50.53%`, Macro-F1 `35.85%`).
- **Module A Time-Based Clean (`n=2447`):** Word LogReg `87.41%`, Word+Char+LSA `92.40%`, LinearSVC `90.68%`.
- **Module B Paired (`n=798`):** Acc `98.62%`, Bal Acc `97.23%`, Macro-F1 `97.04%`; LSA+Paired Macro-F1 `97.32%`; Within-Fake Random Macro-F1 `93.92%`.

## Module A — Fake/Real

### Split: `random_stratified`

| Model | n | Acc | Bal Acc | Macro-F1 | F1(0) | F1(1) | Brier | ECE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| logreg_headline_content | 798 | 0.9474 | 0.9474 | 0.9473 | 0.9459 | 0.9488 | 0.0604 | 0.1422 |
| logreg_reg_tuned | 798 | 0.9511 | 0.9511 | 0.9511 | 0.9499 | 0.9523 | 0.0436 | 0.0846 |
| logreg_word_char | 798 | 0.9586 | 0.9586 | 0.9586 | 0.9582 | 0.9591 | 0.0442 | 0.0874 |
| logreg_word_char_lsa | 798 | 0.9524 | 0.9524 | 0.9524 | 0.9519 | 0.9529 | 0.0362 | 0.0217 |
| logreg_separate_hc | 798 | 0.9511 | 0.9511 | 0.9511 | 0.9499 | 0.9523 | 0.0407 | 0.0833 |
| svc_headline_content | 798 | 0.9561 | 0.9561 | 0.9561 | 0.9552 | 0.9571 | - | - |
| logreg_content_only | 798 | 0.9499 | 0.9499 | 0.9498 | 0.9485 | 0.9512 | 0.0597 | 0.1381 |
| logreg_fixed_100w | 798 | 0.9185 | 0.9185 | 0.9183 | 0.9137 | 0.9229 | 0.0797 | 0.1651 |

### Split: `near_duplicate_grouped`

| Model | n | Acc | Bal Acc | Macro-F1 | F1(0) | F1(1) | Brier | ECE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| logreg_headline_content | 797 | 0.9674 | 0.9665 | 0.9673 | 0.9653 | 0.9692 | 0.0597 | 0.155 |
| logreg_reg_tuned | 797 | 0.9649 | 0.964 | 0.9647 | 0.9627 | 0.9668 | 0.0413 | 0.0907 |
| logreg_word_char | 797 | 0.9699 | 0.9693 | 0.9698 | 0.9683 | 0.9714 | 0.0324 | 0.0602 |
| logreg_word_char_lsa | 797 | 0.9649 | 0.9642 | 0.9648 | 0.963 | 0.9666 | 0.027 | 0.0141 |
| logreg_separate_hc | 797 | 0.9649 | 0.9641 | 0.9648 | 0.9629 | 0.9667 | 0.04 | 0.0893 |
| svc_headline_content | 797 | 0.9674 | 0.9665 | 0.9673 | 0.9653 | 0.9692 | - | - |
| logreg_content_only | 797 | 0.9636 | 0.9626 | 0.9635 | 0.9612 | 0.9658 | 0.059 | 0.1461 |
| logreg_fixed_100w | 797 | 0.9373 | 0.9357 | 0.9369 | 0.9319 | 0.9419 | 0.0776 | 0.1829 |

### Split: `source_grouped_domain`

| Model | n | Acc | Bal Acc | Macro-F1 | F1(0) | F1(1) | Brier | ECE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| logreg_headline_content | 2036 | 0.2903 | 0.4952 | 0.2264 | 0.0041 | 0.4487 | 0.487 | 0.543 |
| logreg_reg_tuned | 2036 | 0.2917 | 0.4957 | 0.2292 | 0.0096 | 0.4488 | 0.5274 | 0.581 |
| logreg_word_char | 2036 | 0.2952 | 0.4986 | 0.2341 | 0.0178 | 0.4504 | 0.5001 | 0.5626 |
| logreg_word_char_lsa | 2036 | 0.307 | 0.506 | 0.2531 | 0.0524 | 0.4537 | 0.5712 | 0.6174 |
| logreg_separate_hc | 2036 | 0.2972 | 0.502 | 0.2353 | 0.0178 | 0.4528 | 0.5344 | 0.5844 |
| svc_headline_content | 2036 | 0.3021 | 0.503 | 0.2452 | 0.0379 | 0.4524 | - | - |
| logreg_content_only | 2036 | 0.2903 | 0.4952 | 0.2264 | 0.0041 | 0.4487 | 0.4912 | 0.5461 |
| logreg_fixed_100w | 2036 | 0.2947 | 0.5007 | 0.231 | 0.0097 | 0.4523 | 0.4477 | 0.5018 |

### Split: `time_based`

| Model | n | Acc | Bal Acc | Macro-F1 | F1(0) | F1(1) | Brier | ECE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| logreg_headline_content | 2447 | 0.8316 | 0.8467 | 0.831 | 0.8202 | 0.8417 | 0.1224 | 0.2583 |
| logreg_reg_tuned | 2447 | 0.8741 | 0.8849 | 0.8741 | 0.8719 | 0.8763 | 0.0932 | 0.1908 |
| logreg_word_char | 2447 | 0.895 | 0.9035 | 0.895 | 0.8957 | 0.8943 | 0.0888 | 0.193 |
| logreg_word_char_lsa | 2447 | 0.924 | 0.9292 | 0.9239 | 0.9271 | 0.9206 | 0.0565 | 0.0668 |
| logreg_separate_hc | 2447 | 0.8733 | 0.8838 | 0.8733 | 0.8715 | 0.8751 | 0.0913 | 0.1618 |
| svc_headline_content | 2447 | 0.9068 | 0.9142 | 0.9068 | 0.9086 | 0.905 | - | - |
| logreg_content_only | 2447 | 0.819 | 0.8351 | 0.8179 | 0.8041 | 0.8318 | 0.1225 | 0.2562 |
| logreg_fixed_100w | 2447 | 0.7781 | 0.7982 | 0.7749 | 0.7483 | 0.8016 | 0.148 | 0.252 |

## Length-Bias Diagnostics

### Split: `random_stratified`

| Model | n | Acc | Bal Acc | Macro-F1 | F1(0) | F1(1) | Brier | ECE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| content_only | 798 | 0.9499 | 0.9499 | 0.9498 | 0.9485 | 0.9512 | 0.0597 | 0.1381 |
| headline_full_content | 798 | 0.9474 | 0.9474 | 0.9473 | 0.9459 | 0.9488 | 0.0604 | 0.1422 |
| headline_first_100w | 798 | 0.9185 | 0.9185 | 0.9183 | 0.9137 | 0.9229 | 0.0797 | 0.1651 |
| length_only_diagnostic | 798 | 0.8296 | 0.8296 | 0.8292 | 0.8373 | 0.8211 | 0.1172 | 0.0694 |
| headline_first_50w | 798 | 0.906 | 0.906 | 0.9055 | 0.8985 | 0.9125 | 0.0952 | 0.1736 |
| headline_fixed_75w | 798 | 0.9123 | 0.9123 | 0.9119 | 0.9064 | 0.9175 | 0.0844 | 0.1787 |

### Split: `source_grouped_domain`

| Model | n | Acc | Bal Acc | Macro-F1 | F1(0) | F1(1) | Brier | ECE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| content_only | 2036 | 0.2903 | 0.4952 | 0.2264 | 0.0041 | 0.4487 | 0.4912 | 0.5461 |
| headline_full_content | 2036 | 0.2903 | 0.4952 | 0.2264 | 0.0041 | 0.4487 | 0.487 | 0.543 |
| headline_first_100w | 2036 | 0.2947 | 0.5007 | 0.231 | 0.0097 | 0.4523 | 0.4477 | 0.5018 |
| length_only_diagnostic | 2036 | 0.584 | 0.6805 | 0.5829 | 0.604 | 0.5618 | 0.2697 | 0.3187 |
| headline_first_50w | 2036 | 0.3011 | 0.5053 | 0.241 | 0.0273 | 0.4546 | 0.404 | 0.4636 |
| headline_fixed_75w | 2036 | 0.2947 | 0.5003 | 0.2315 | 0.011 | 0.4519 | 0.4269 | 0.4835 |

### Split: `time_based`

| Model | n | Acc | Bal Acc | Macro-F1 | F1(0) | F1(1) | Brier | ECE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| content_only | 2447 | 0.819 | 0.8351 | 0.8179 | 0.8041 | 0.8318 | 0.1225 | 0.2562 |
| headline_full_content | 2447 | 0.8316 | 0.8467 | 0.831 | 0.8202 | 0.8417 | 0.1224 | 0.2583 |
| headline_first_100w | 2447 | 0.7781 | 0.7982 | 0.7749 | 0.7483 | 0.8016 | 0.148 | 0.252 |
| length_only_diagnostic | 2447 | 0.83 | 0.8357 | 0.8299 | 0.8345 | 0.8252 | 0.1239 | 0.089 |
| headline_first_50w | 2447 | 0.7454 | 0.7681 | 0.7398 | 0.7015 | 0.7781 | 0.1641 | 0.2217 |
| headline_fixed_75w | 2447 | 0.7691 | 0.79 | 0.7653 | 0.7354 | 0.7952 | 0.1535 | 0.24 |

## Module B — Relation

### Split: `random_stratified`

| Model | n | Acc | Bal Acc | Macro-F1 | F1(0) | F1(1) | Brier | ECE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| logreg_relation | 798 | 0.9862 | 0.9723 | 0.9704 | 0.9488 | 0.992 | 0.0269 | 0.1074 |
| logreg_relation_lsa_paired | 798 | 0.9875 | 0.977 | 0.9732 | 0.9537 | 0.9928 | 0.0216 | 0.086 |
| svc_relation_paired | 798 | 0.99 | 0.9745 | 0.9782 | 0.9623 | 0.9942 | - | - |
| sgd_relation_paired | 798 | 0.99 | 0.9745 | 0.9782 | 0.9623 | 0.9942 | 0.0143 | 0.048 |
| logreg_relation_flat_baseline | 798 | 0.9812 | 0.9733 | 0.9606 | 0.9321 | 0.9891 | 0.0359 | 0.13 |

### Split: `source_grouped_domain`

| Model | n | Acc | Bal Acc | Macro-F1 | F1(0) | F1(1) | Brier | ECE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| logreg_relation | 2036 | 0.7146 | 0.5243 | 0.4185 | 0.0034 | 0.8335 | 0.1799 | 0.3391 |
| logreg_relation_lsa_paired | 2036 | 0.3418 | 0.504 | 0.2559 | 0.003 | 0.5088 | 0.4725 | 0.6194 |
| svc_relation_paired | 2036 | 0.9082 | 0.4547 | 0.4759 | 0.0 | 0.9519 | - | - |
| sgd_relation_paired | 2036 | 0.7917 | 0.5629 | 0.4442 | 0.0047 | 0.8837 | 0.1437 | 0.2655 |
| logreg_relation_flat_baseline | 2036 | 0.9779 | 0.4897 | 0.4944 | 0.0 | 0.9888 | 0.0671 | 0.2353 |

### Split: `time_based`

| Model | n | Acc | Bal Acc | Macro-F1 | F1(0) | F1(1) | Brier | ECE |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| logreg_relation | 2447 | 0.9571 | 0.8903 | 0.9142 | 0.8536 | 0.9749 | 0.0492 | 0.1375 |
| logreg_relation_lsa_paired | 2447 | 0.9416 | 0.9211 | 0.8964 | 0.8279 | 0.9648 | 0.0618 | 0.1403 |
| svc_relation_paired | 2447 | 0.9587 | 0.8723 | 0.9134 | 0.8508 | 0.976 | - | - |
| sgd_relation_paired | 2447 | 0.96 | 0.8867 | 0.9183 | 0.86 | 0.9766 | 0.032 | 0.0243 |
| logreg_relation_flat_baseline | 2447 | 0.9698 | 0.9241 | 0.9408 | 0.8995 | 0.9822 | 0.0506 | 0.1553 |
