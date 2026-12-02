# Source & Publisher Generalization Analysis (`Limitation A`)

**Status (§15):** **`DATASET-INTRINSIC · NEEDS NEW HUMAN-LABELLED DATA`**

---

## 1. Canonical Publisher Audit (`26` Raw → `22` Canonical Domains)

Raw `Domain` labels contained whitespace and casing aliases (`Prothomalo` + `Prothom Alo` → `Prothom Alo`; `Samakal News` + `Samakal` → `Samakal`; `News24` + `News 24` → `News 24`; `Independent news` + `Independent News` → `Independent News`; `Dhakatribune` → `Dhaka Tribune`; `Deshrupantor` → `Desh Rupantor`). After canonicalization:
- **Total Canonical Domains:** `22` (**Cramér's V = `0.9862`** with `Label`)
- **Total Canonical Sources:** `43` from `45` raw (`Reuters\n` normalized, **Cramér's V = `0.7553`**)
- **Domain Purity Breakdown:** `3` pure Real (`Amar Sangbad`, `BBC News`, `Dhaka Tribune`), `12` pure Fake (`Facebook Page` `1,432`, `Earki.com` `527`, plus 10 small domains), `7` mixed (`Prothom Alo` `588R/13F`, `Samakal` `365R/1F`, `Ittefaq` `319R/3F`, `Independent News` `227R/3F`, `News 24` `178R/4F`, `Bangladesh Pratidin` `156R/1F`, `Jamuna TV` `133R/3F`).

Full CSV breakdown: [`publisher_distribution.csv`](publisher_distribution.csv).

---

## 2. Leakage-Resistant Multi-Split & Cross-Validation Results

### A. Holdout Comparison (`Seed = 42`, Zero Metadata Features)

| Model | Random (`n=798`) | Near-Dup Grouped (`n=797`) | Time-Based Clean (`n=2,447`) | Canonical Source-Grouped (`n=2,036`) |
|---|---|---|---|---|
| `logreg_headline_content` (`C=1.0`) | `94.74%` (`94.73` F1) | `96.74%` | `83.16%` (`83.10` F1) | `29.03%` (`22.64` F1) |
| `logreg_reg_tuned` (`Prod v2 C=3.0`) | **`95.11%`** (`95.11` F1) | `96.49%` | **`87.41%`** (`87.41` F1) | **`29.17%`** (`22.92` F1) |
| `logreg_word_char` (`Word+Char`) | **`95.86%`** (`95.86` F1) | **`96.74%`** | `89.50%` (`89.50` F1) | `29.52%` (`23.41` F1) |
| `logreg_separate_hc` (`Sep H+C`) | `95.11%` (`95.11` F1) | `96.49%` | `87.33%` (`87.33` F1) | `29.72%` (`23.53` F1) |
| `svc_headline_content` (`LinearSVC`) | `95.61%` (`95.61` F1) | `96.61%` | **`90.68%`** (`90.68` F1) | `29.76%` (`23.79` F1) |

### B. `GroupKFold(5)` & `StratifiedGroupKFold(5)` Across Canonical Domains

| Model Variant | `GroupKFold(5)` Mixed-Fold Mean Acc (Folds) | `GroupKFold(5)` Macro-F1 | `StratifiedGroupKFold(5)` All-5-Folds Mean Acc | `StratifiedGroupKFold(5)` Macro-F1 |
|---|---|---|---|---|
| `logreg_word` | `76.33%` (`4/5`) | `47.64%` | `69.41%` (`5/5`) | `43.23%` |
| `logreg_word_balanced` | `77.90%` (`4/5`) | `47.18%` | `70.06%` (`5/5`) | `43.99%` |
| `logreg_word_char` | `77.89%` (`4/5`) | `48.94%` | `70.55%` (`5/5`) | `45.10%` |
| `svc_word_balanced` | `78.07%` (`4/5`) | `46.96%` | `70.69%` (`5/5`) | `44.02%` |

### C. `Leave-One-Publisher-Out` (LOGO Across All `9` Domains `>= 50` Articles)

| Withheld Publisher | `n_test` | True Class Breakdown | Holdout Accuracy | Outcome |
|---|---|---|---|---|
| `Bangladesh Pratidin` | `156` | `155` Real / `1` Fake | **`98.72%`** | Strong peer transfer |
| `Samakal` | `364` | `363` Real / `1` Fake | **`98.63%`** | Strong peer transfer |
| `Prothom Alo` | `600` | `587` Real / `13` Fake | **`97.50%`** | Strong peer transfer |
| `Independent News` | `228` | `225` Real / `3` Fake | **`97.37%`** | Strong peer transfer |
| `Ittefaq` | `321` | `318` Real / `3` Fake | **`95.33%`** | Strong peer transfer |
| `News 24` | `182` | `178` Real / `4` Fake | **`95.05%`** | Strong peer transfer |
| `Jamuna TV` | `136` | `133` Real / `3` Fake | **`94.85%`** | Strong peer transfer |
| `Facebook Page` | `1,426` | `0` Real / `1,426` Fake | **`2.59%`** | `1,389 / 1,426` called Real |
| `Earki.com` | `527` | `0` Real / `527` Fake | **`0.38%`** | `525 / 527` called Real |

## 3. Root Conclusion & Supplementary Acquisition Readiness
No TF-IDF or hyperparameter variant overcomes `Cramér's V = 0.9862` when pure Fake silos (`Facebook Page`, `Earki.com`) are withheld. Near-duplicate isolation confirms `96.49%` random accuracy is **not** leaked duplicates (`near_duplicate_grouped`). A manual multi-publisher annotation template & Cohen's Kappa validator are implemented in `ml/annotation_workflow.py` and `data/annotations/` awaiting verified external human-labeled data.
