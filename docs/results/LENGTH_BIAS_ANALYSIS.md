# Article Length Bias Analysis (`Limitation B`)

**Status (§15):** **`MITIGATED`** *(Length-only baseline diagnosed; truncation rejected empirically; full text preserved with non-overwriting `<25`-word caution)*

---

## 1. Corpus Length Distributions (§4A)

- **Real Content (`n = 2,000`):** min `27`, p10 `123`, p25 `166`, **median `250`**, mean `323.0`, p75 `393`, p90 `598`, max `3,354` words.
- **Fake Content (`n = 2,000`):** min `6`, p10 `21`, p25 `28`, **median `53`**, mean `101.3`, p75 `164`, p90 `231`, max `1,530` words.
- **Temporal Length Breakdown (`length_by_year` excluding `2026-12-18`):**
  - `2021` (`n=571`): Real median `224w` vs. Fake `79w`
  - `2022` (`n=416`): Real median `242w` vs. Fake `30w`
  - `2023` (`n=559`): Real median `252w` vs. Fake `52w`
  - `2024` (`n=1,306`): Real median `246w` vs. Fake `84w`
  - `2025` (`n=1,147`): Real median **`379w`** vs. Fake **`49w`**
- **Publisher Length Contrast:** `Facebook Page` (`1,432` Fake) median `35w`; `Earki.com` (`527` Fake) median `200w`; `Prothom Alo` (`601`) median `353w`.

---

## 2. Diagnostic Baseline & Controlled-Truncation Experiments (§4B–C)

| Model | Random (`n=798`) Acc / F1 | Canonical Grouped (`n=2,036`) Acc / Bal Acc | Time-Based (`n=2,447`) Acc / F1 |
|---|---|---|---|
| `length_only_diagnostic` *(NEVER Prod)* | **`82.96%`** / `82.92%` | **`58.40%`** / **`68.05%`** | **`83.01%`** / `82.99%` |
| `headline_first_50w` | `90.60%` / `90.55%` | `30.11%` / `50.53%` | `74.54%` / `73.98%` |
| `headline_fixed_75w` | `91.23%` / `91.19%` | `29.47%` / `50.03%` | `76.91%` / `76.53%` |
| `headline_first_100w` | `91.85%` / `91.83%` | `29.47%` / `50.07%` | `77.81%` / `77.49%` |
| `content_only` | `94.99%` / `94.98%` | `29.03%` / `49.52%` | `81.90%` / `81.80%` |
| `headline_full_content` (`C=1.0`) | `94.74%` / `94.73%` | `29.03%` / `49.52%` | `83.16%` / `83.10%` |

---

## 3. Subgroup Error Modes & Why Truncation Was Rejected (§4D)

- **Short Real vs. Long Fake Errors (`random` / `time_based`):**
  - `logreg_reg_tuned` (`Prod v2`): Short Real (`<60w`) false-fake `0/4` (`0%`) random, `0/5` (`0%`) time-based (sparse support due to Real news being long); Long Fake (`>=150w`) false-real **`13/94` (`13.83%`)** random and **`142/396` (`35.86%`)** time-based.
  - Truncating at `fixed_100w` raises Long Fake temporal errors from `35.86%` to **`72.98%`** (`289/396` long fakes misclassified as Real!), while `LinearSVC` lowers it to **`21.72%`**.
- **Publisher-Stratified Random Accuracy (`logreg_reg_tuned`):** `Facebook Page` (`short`, `n=300`) `93.67%`; `Earki.com` (`long >=150w`, `n=95`) `93.68%`; Mixed Portals `<100w` (`n=20`) `95.00%`; Mixed Portals `>=100w` (`n=383`) `96.61%`.
- **Engineering Decision:** Full text is preserved at inference without using scalar length as a prediction feature; inputs `< 25` words emit explicit `Short input` status + `uncertainty_warning` without modifying `prediction`.
