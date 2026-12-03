# BanglaNewsGuard — Error Analysis (`docs/ERROR_ANALYSIS.md`)

**Baseline:** v0.2.0-upgrade (commit `2d28c2c`, tag `v0.2.0-upgrade`), 2026-12-03.
**Sources:** `ml/reports/fake_real_evaluation.json` (`error_analysis`,
`publisher_generalization`), `ml/reports/relation_evaluation.json`,
`ml/reports/calibration_report.json`,
`ml/reports/length_bias_evaluation.json`,
`ml/reports/synthetic_stress_report.json`,
`ml/reports/headline_matching_analysis.json`,
`ml/artifacts/fake_real_production.metadata.json` (confusion matrices),
`ml/artifacts/relation.metadata.json` (confusion matrices),
`docs/MODEL_EVALUATION.md` (§§4–5), `docs/PROJECT_LIMITATIONS.md`,
`docs/DATASET_LIMITATIONS.md`. Seed 42 throughout.

**Definitions used here.** *False positive (FP)* = a Fake article
predicted Real (`fake_as_real`); *false negative (FN)* = a Real article
predicted Fake (`real_as_fake`). "Error rate" is 1 − accuracy on that
split. The error analysis below is for the **tuned Word LogReg**
(`logreg_reg_tuned`, C = 3.0) unless stated otherwise; the production
calibrated model (`fake-real-v3-sigmoid`) has its own confusion matrix in
§1.1. Numbers are quoted from the report files, not re-computed.

---

## 1. Module A — Fake/Real: confusion matrices

### 1.1 Random stratified holdout (n = 798)

Tuned LogReg (`logreg_reg_tuned`), confusion matrix `[[TN, FP], [FN, TP]]`
= `[[370, 29], [10, 389]]` — 39 errors, error rate **4.89%**.

Production calibrated model (`platt_sigmoid`, `fake-real-v3-sigmoid`),
confusion matrix `[[379, 20], [18, 381]]` — 38 errors, accuracy **95.24%**,
per-class F1 Fake 95.23% / Real 95.25%.

| | Predicted Fake | Predicted Real |
|---|---|---|
| **True Fake** (n = 399) | 370 (tuned) / 379 (calibrated) | **29 / 20** FP |
| **True Real** (n = 399) | **10 / 18** FN | 389 / 381 |

### 1.2 Source-grouped holdout, canonical domains (n = 2,036)

Confusion matrix `[[7, 1434], [8, 587]]` — **1,442 errors, error rate
70.83%**. Accuracy 29.17%, Macro-F1 22.92%, balanced accuracy 49.57%.

| | Predicted Fake | Predicted Real |
|---|---|---|
| **True Fake** (n = 1,441) | 7 | **1,434** FP |
| **True Real** (n = 595) | 8 FN | 587 |

The model is essentially inverted on this split: it predicts "Real" for
almost everything, because the held-out Fake publishers look nothing like
the Fake publishers in training.

### 1.3 Time-based holdout (n = 2,447; Article ID 1417 excluded)

Confusion matrix `[[1048, 299], [9, 1091]]` — **308 errors, error rate
12.59%**. Accuracy 87.41% (tuned); calibrated model on the same split:
98.45% accuracy, confusion `[[1328, 19], [19, 1081]]`.

| | Predicted Fake | Predicted Real |
|---|---|---|
| **True Fake** (n = 1,347) | 1,048 | **299** FP |
| **True Real** (n = 1,100) | **9** FN | 1,091 |

---

## 2. Module A: what the errors look like

### 2.1 Random split (39 errors: 29 FP, 10 FN)

**False positives — Fake called Real (29).** Mean confidence **0.6564**
(low — the model is unsure about most of these), mean content length
**189.4 words** (far longer than the typical Fake article's 53-word
median — long Fakes are the ones that slip through).

- By F-Type: Fabricated 21, Satire 6, Clickbaits 2.
- By domain: Facebook Page 19, Earki.com 6, Prothom Alo 2, Ittefaq 1,
  Kaler Kantho 1.
- By length: < 60 words 4, 60–149 words 12, ≥ 150 words 13. Long Fakes
  (≥ 150w): 13 of 94 in the test set misclassified (**13.83%**).

**False negatives — Real called Fake (10).** Mean confidence **0.6051**
(also low), mean content length **308.9 words** (long Real articles).

- By F-Type: Not Applicable 10 (all Real articles are Not Applicable).
- By domain: Ittefaq 6, Samakal 3, News 24 1.
- By length: ≥ 150 words 9 of 10. Long Real articles are the ones the
  model doubts.

**Reading:** on the random split, errors are concentrated at the
extremes of length and carry low confidence — exactly the cases the
uncertainty system (confidence < 0.55 flagging) is designed to catch,
though the mean error confidence (0.61–0.66) sits above the 0.55
threshold, so many of these errors would **not** be flagged as
low-confidence. That is a real gap: the threshold flags only the most
uncertain tail.

### 2.2 Source-grouped split (1,442 errors: 1,434 FP, 8 FN)

**False positives — 1,434, mean confidence 0.8575 (high — confidently
wrong).** Mean content length 56.6 words.

- By domain: Facebook Page **1,419**, Prothom Alo 13, Anandabazar 1,
  NTV 1.
- By F-Type: Fabricated **1,391**, Altered 29, Clickbaits 12, Satire 2.
- By length: < 60 words **1,048**, 60–149 words 322, ≥ 150 words 64.

**False negatives — 8, all Prothom Alo, all ≥ 150 words** (mean 528.9
words, mean confidence 0.5861).

**Reading:** this is publisher confounding, not ordinary misclassification.
When Facebook Page is held out, the model has never seen a Fake article
from a social-page style source in training, and it labels 1,419 of 1,426
of them Real — confidently. The grouped split is the honest measure of
unseen-publisher performance, and it says the model does not generalise
across publishers. See `docs/SCOPE_AND_LIMITATIONS.md` §4.1.

### 2.3 Time-based split (308 errors: 299 FP, 9 FN)

**False positives — 299, mean confidence 0.6141**, mean length 153.7 words.

- By F-Type: Fabricated 157, **Satire 120**, Clickbaits 15, Altered 7.
- By domain: Facebook Page 163, **Earki.com 120**, Prothom Alo 6,
  Independent News 3, Ittefaq 2, Jamuna TV 2, News 24 2, Anandabazar 1.
- By length: ≥ 150 words 142, 60–149 words 73, < 60 words 84. Long Fakes:
  **142 of 396 (35.86%)** misclassified as Real — the worst length
  subgroup in any split. (The Word+Char+LSA variant cuts this to 56/396,
  14.14%; the production model is not the LSA variant.)

**False negatives — 9, mean confidence 0.6002**, mean length 272.2 words:
Ittefaq 4, Samakal 2, Independent News 1, News 24 1, Prothom Alo 1; 8 of 9
are ≥ 150 words.

**Reading:** time drift hurts mainly through long Fake articles and
satire. Satire is 120 of the 299 time-based false positives (40%) despite
being only 524 of 2,000 Fake articles overall — satirical style ages
poorly as a signal, or later satire differs from earlier satire. The
calibrated model scores 98.45% on this same split, which looks
contradictory until you note the calibration report's time_test is the
*calibrated* model evaluated on the time holdout while 87.41% is the
*tuned uncalibrated* LogReg — calibration changes the decision threshold
behaviour substantially on this split (see `docs/MODEL_EVALUATION.md` §3
and the calibration report). The gap between the two numbers is itself a
finding: time-based performance is highly sensitive to the decision
threshold.

### 2.4 Error patterns by length subgroup (tuned LogReg, random split)

From `fake_real_production.metadata.json` (`random_stratified.length_subgroups`):

| Length bucket | n | Accuracy | Macro-F1 |
|---|---|---|---|
| Short < 60w | 231 (227 Fake, 4 Real) | 98.27% | 82.89% |
| Medium 60–149w | 144 (78 Fake, 66 Real) | 90.97% | 90.97% |
| Long ≥ 150w | 423 (94 Fake, 329 Real) | 94.80% | 92.36% |

The short bucket's high accuracy (98.27%) with low Macro-F1 (82.89%)
reflects its extreme class imbalance (227 Fake vs 4 Real) — accuracy is
misleading there. The medium bucket (60–149w) is the weakest balanced
bucket at 90.97%.

### 2.5 Calibration of the errors

Random holdout, raw LogReg: ECE 0.1065, Brier 0.0525, LogLoss 0.2094.
Calibrated (Platt sigmoid): ECE **0.0181**, Brier 0.0364, LogLoss 0.1276.
But on the **source-grouped** split the tuned model is badly miscalibrated:
ECE **0.581**, Brier 0.5274, LogLoss 1.4912 — the model is confidently
wrong on unseen publishers, so its confidence scores are meaningless
there. Calibration fixes calibration *within* the training distribution;
it does not fix distribution shift. Low-confidence rate (< 0.60) on the
random split is 1.63% (calibrated) vs 4.76% (tuned raw); on the
source-grouped split it is only 1.52% — the model rarely admits doubt
precisely where it is most wrong.

---

## 3. Module B — Headline–Content relation: errors

### 3.1 Confusion matrices

**Random stratified (n = 798), `logreg_relation`:** confusion
`[[102, 5], [6, 685]]` — 11 errors, accuracy **98.62%**, Macro-F1 97.04%,
balanced accuracy 97.23%. Per-class F1: Unrelated 94.88% (support 107),
Related 99.20% (support 691).

| | Predicted Unrelated | Predicted Related |
|---|---|---|
| **True Unrelated** (n = 107) | 102 | **5** |
| **True Related** (n = 691) | **6** | 685 |

**Within-Fake only (n = 399), `paired_within_fake_only` (C = 2.0):**
confusion `[[106, 1], [19, 273]]` — 20 errors, accuracy **94.99%**,
Macro-F1 93.92%, balanced accuracy 96.28%. Per-class F1: Unrelated 91.38%
(support 107), Related 96.49% (support 292). Note the asymmetry: 19
Related Fake articles are called Unrelated, but only 1 Unrelated article
is called Related — inside Fake, the model over-flags mismatch.

**Source-grouped (n = 2,036):** accuracy 71.46%, Macro-F1 41.85%,
balanced accuracy 52.43%. **Time-based (n = 2,447):** accuracy 95.71%,
Macro-F1 91.42%, balanced accuracy 89.03%.

**Within-Fake domain-grouped (n = 1,435, Facebook Page vs Earki.com
held out):** accuracy **2.23%**, Macro-F1 2.20%, balanced accuracy
34.31%. The relation model collapses completely when the satire source
is held out — it learned "Earki.com style = Unrelated", not
headline–content mismatch.

### 3.2 Synthetic headline-swapping stress tests

Two isolated benchmarks (swapped headlines on Real articles; never mixed
into training):

| Benchmark | Binary model alone | 3-way hybrid triage | Matched Real kept Related |
|---|---|---|---|
| 200-pair isolated swapped-Real | **1.5%** of swaps caught | **96.5%** caught | 98.0% (2.0% warned) |
| 50-pair synthetic stress (`synthetic_stress_report.json`) | **6.0%** of swaps caught | **100.0%** caught/flagged | 100.0% (2.0% false warning) |

**Reading:** the supervised relation model is nearly blind to
headline-swapping on Real articles (1.5–6.0% catch rate) because it
learned satire style, not correspondence. The lexical-overlap guard and
triage do the actual mismatch detection (96.5–100%). This is the
strongest evidence in the project that Module B's headline number
(98.62%) must not be read as "the system detects mismatched headlines":
on genuinely mismatched Real articles, the *model* fails and the
*heuristic* succeeds. The distinction is preserved in the API
(`relation_model_prediction` vs `relation_assessment`) and must be
preserved in any presentation of the results.

### 3.3 Overlap-threshold selection

The mismatch guard threshold is **0.42** (lexical overlap score),
selected on validation (`ml/reports/headline_matching_analysis.json`:
`selected_overlap_threshold` 0.42; matched Real median score vs swapped
median score are in the same file — see `docs/results/HEADLINE_MATCHING_ANALYSIS.md`).
The threshold was selected on validation data, never on test splits
(`ml/reports/calibration_thresholds.json` note).

---

## 4. Cross-cutting error patterns

1. **Length is the dominant error axis.** Short Fake is easy; long Fake
   is hard (13.83% random, 35.86% time-based miss rate); long Real is
   doubted (9 of 10 random-split FNs are ≥ 150w). Length-only classification
   reaches 82.96% — the models inherit this signal.
2. **Satire is the hardest F-Type over time.** 120 of 299 time-based FPs
   are Satire; Earki.com supplies 120 of the time-based FPs and 527/536
   of all Unrelated labels. Satire style is the least stable signal in
   the dataset.
3. **Errors are confident where the model is most wrong.** Source-grouped
   FPs average 85.75% confidence; the low-confidence rate on that split
   is only 1.52%. The uncertainty system cannot rescue grouped-split
   errors — it was calibrated on the training distribution.
4. **Errors are asymmetric.** Module A errs overwhelmingly toward "Real"
   (FP:FN = 29:10 random, 1434:8 grouped, 299:9 time). Module B inside
   Fake errs toward "Unrelated" (19:1). A deployment that acts on these
   outputs inherits a strong prior toward calling things Real (Module A)
   and toward flagging Fake headlines as mismatched (Module B).
5. **Calibration helps within-distribution, not across it.** Platt
   calibration cuts random ECE 0.1065 → 0.0181 and lifts time accuracy
   87.41% → 98.45%, but source-grouped ECE is 0.581 — calibration is not
   a substitute for representative data.

## 5. What the error analysis does NOT show (gaps)

- **No per-example error inspection** exists in the tree: there is no
  document listing individual misclassified articles with their headlines
  for qualitative review. The analysis above is aggregate (counts by
  domain / F-Type / length bucket) from the JSON reports. A qualitative
  error review (reading 20–30 errors) has not been done and would be
  needed before claiming *why* specific articles fail.
- **No error analysis for the LSA or LinearSVC variants** at the same
  granularity as the tuned LogReg (their aggregate metrics are in
  `docs/MODEL_EVALUATION.md` §1, but no FP/FN breakdown by domain or
  F-Type is in the reports).
- **No error analysis of the explanation quality** (whether the top
  influential words are sensible on errors vs correct predictions).
- **No false-warning analysis for the uncertainty system** (how often
  correct predictions are flagged uncertain) beyond the low-confidence
  rates quoted in §2.5.
- **No human-verified external error set** exists in the tree.

## 6. Presentation caveat

The frontend caps displayed confidence at **99.9%**
(`frontend/src/components/ui.jsx`, per `docs/REFERENCE_PROJECT_AUDIT.md`
§2). The cap is labelled in the UI ("Model confidence (capped at 99.9%)")
and the raw score remains available via the API, but any screenshot-based
error discussion should note that displayed confidences above 99.9% are
capped, not raw.
