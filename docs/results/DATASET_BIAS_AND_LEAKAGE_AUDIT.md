# Dataset Bias, Confounding & Leakage Audit Report

**Dataset:** BanglaFakeNews2025 v3 (`DOI: 10.17632/c6hf7g5f3t.3`, CC BY 4.0)  
**Raw Source Files (Untouched):** `data/raw/Bangla_Real_News_Dataset.xlsx` & `data/raw/Bangla_Fake_News_Dataset.xlsx`

---

## 1. Corpus Composition & Deduplication (`ml/reports/dataset_audit.json`)

- **Raw count:** `4,000` articles (`2,000` Real, label `1`; `2,000` Fake, label `0`; zero missing text or labels).
- **Exact/normalized deduplication:** `13` intra-class normalized duplicates removed before splitting -> **`3,987` unique records**.
- **Near-duplicate isolation:** Cosine similarity `>= 0.90` & normalized 200-char prefix clustering yielded `3,946` distinct clusters, with **`0` cross-label overlaps**.
- **Metadata barrier:** `Article ID`, `Domain`, `Category`, `Date`, `Source`, `Relation`, and `F-Type` are strictly excluded from all Module A feature matrices (`headline + content` text only).

---

## 2. Publisher / Domain Confounding (Cramér's V = 0.9862)

- Normalizing publisher capitalization aliases reduces 26 raw labels to **22 canonical domains** (`3` pure-real domains: `Amar Sangbad`, `BBC News`, `Dhaka Tribune`; `12` pure-fake domains; `7` mixed).
- **`Facebook Page` (`1,432` raw / `1,426` dedup) and `Earki.com` (`527`) account for `97.95%` of all fake records.**
- Consequently, publisher identity correlates nearly deterministically with class label (**Cramér's V = `0.9862`**):
  - **Same-publisher split (Random Stratified, `n=798`):** `95.11%` (Tuned C=3.0) / `95.24%` (Platt Sigmoid).
  - **Near-duplicate grouped (`n=797`):** `96.49%` (confirms random accuracy is NOT duplicate memorization, rather shared publisher stylometry/vocabulary).
  - **Canonical Source-Grouped Split (`n=2,036`):** **`29.17%`** (Tuned Word) / **`30.70%`** (Word+Char+LSA).
  - **5-Fold StratifiedGroupKFold (nested tuning):** Mix-fold mean `70.18%`, **pooled OOF accuracy `50.51%`** (balanced accuracy `50.53%`, Macro-F1 `35.85%`) for `logreg_word_balanced`.
  - **22-Domain Leave-One-Publisher-Out (LOGO):** **pooled OOF `50.01%`** (Macro-F1 `35.00%`). Holding out mainstream portals scores `93.4%–98.6%`, while holding out `Facebook Page` (`2.31%`) or `Earki.com` (`0.19%`) collapses because almost no fake news remains in training.

**Diagnosis:** Dataset-intrinsic — resolving unseen-publisher generalization requires human-labeled multi-publisher Bangla fake news from shared portals (annotation protocol prepared in `data/annotations/`).

---

## 3. Article Length Disparity (`ml/reports/length_bias_evaluation.json`)

- **Real news (`n=2,000`):** Content median = **`253` words** (mean `326.7` words, P10 `120`w, P90 `618`w). Headline median = `7` words.
- **Fake news (`n=2,000`):** Content median = **`53` words** (mean `101.3` words, P10 `21`w, P90 `231`w). Headline median = `9` words.
- **Diagnostic model (`length_only_diagnostic`):** Scalar word/character counts alone achieve **`82.96%`** accuracy on Random split, **`83.00%`** on Time split, and **`58.40%`** on Canonical Source-Grouped split.
- **Long-Fake False-Positive error pattern (`error_analysis`):**
  - Random holdout (`n=798`): `29` Fake->Real FPs (mean `189.4`w) vs `10` Real->Fake FNs (mean `308.9`w); `13.83%` error on long fake (`>=150`w).
  - Time holdout (`n=2,447`): `299` Fake->Real FPs (mean `153.7`w) vs `9` Real->Fake FNs (mean `272.2`w); LSA cuts uncalibrated temporal errors from `308` (`12.59%`) to `186` (`7.60%`), while Platt calibration on Word TF-IDF cuts temporal errors to `163` (`133` FPs + `30` FNs = `6.66%` error rate!).
- **Mitigation:** Controlled text truncation (`50w`/`75w`/`100w`) degraded random accuracy (`90.60%`–`91.85%`) without fixing publisher bias, so production keeps full text and triggers uncertainty alerts below `25` words (`short_input_words = 25`).

---

## 4. Relation–Label Confounding (`ml/reports/relation_evaluation.json`)

- Corpus distribution: `3,464` `Related` vs `536` `Unrelated`.
- **Confounding finding:** **`100%` (`536 / 536`) of `Unrelated` labels reside in the Fake file**, and **`98.32%` (`527 / 536`) originate from `Earki.com` satire**.
- When Fake domains are disjointly grouped (`n=1,435`), within-fake relation classification drops from `94.99%` (random) to **`2.23%`**, proving supervised `Unrelated` features conflated with satire domain vocabulary.
- **Mitigation:** Module B combines `relation-paired-v2` (paired headline/content TF-IDF + 6 cosine/Jaccard/stem/digit features) with deterministic Bangla stem + digit overlap triage (`overlap_threshold = 0.42`, calibrated on validation data), flagging **`96.5%`** of 200 cyclically swapped Real articles at **`2.0%`** false alarm (`100%` caught on 50-pair stress test at `2.0%` false alarm).

---

## 5. Date Anomaly & Leakage Prevention Guarantees

1. **Future-dated anomaly:** Article ID `1417` (`Real` file, dated `2026-12-18`) is preserved unmodified in `data/raw/Bangla_Real_News_Dataset.xlsx` and cleanly excluded from `time_based` splits (`n=2,447` post-2023 test rows).
2. **Calibration leakage fix (`temporal_leakage_fixed: true`):**
   - Random calibration uses a zero-overlap 3-way partition (`1,913 / 638 / 638`, `fit_eval_overlap_count = 0`).
   - Temporal out-of-time calibration uses a strictly isolated pre-2024 partition (`train_base = 922`, `cal_fit = 307`, `cal_val = 308`, all `<= 2023-12-31`), evaluated only against unseen `2024–2025` records (`n=2,447`).
3. **Sample pool leakage transparency:** Interactive dataset sample loading displays ground-truth dataset provenance badges exclusively for academic demo verification and never sends `Label`, `Domain`, or `F-Type` to inference APIs.
