# Model Card — BanglaNewsGuard v1.0

**Developer:** Md. Rafiul Karim  
**Institution:** Daffodil International University — Department of Computer Science and Engineering (FYDP)  
**Academic Supervision:** Nazia Nuzhat — Lecturer (Supervisor); Chayti Saha — Lecturer (Co-Supervisor)  
**License / Research Context:** Academic FYDP research prototype; never an independent fact-checking oracle.

---

## 1. Model Inventory

| Component | Identifier | Artifact | Architecture | Active Role |
|---|---|---|---|---|
| **Module A (Primary)** | `fake-real-v3-sigmoid` | `ml/artifacts/fake_real_production.joblib` (`1.82 MB`) | Word TF-IDF `(1,2)` + Logistic Regression (`C=3.0`) + 5-fold Platt Sigmoid calibration | Active screening classifier (`Fake-like` vs `Real-like`) |
| **Module B (Secondary)** | `relation-paired-v2` | `ml/artifacts/relation.joblib` (`2.75 MB`) | Paired Headline/Content TF-IDF + 6 cosine/Jaccard/Bangla-stem/digit similarity features + balanced LogReg (`C=2.0`) | Headline–content alignment + 3-state triage |
| **Candidate (Experimental)** | `fake-real-word-char-lsa-exp-v1` | `ml/artifacts/fake_real_word_char_lsa.joblib` (`14.24 MB`) | Word + Char_wb `(3,5)` + `TruncatedSVD(64)` + Platt Sigmoid (`C=1.0`) | Reproducible CPU research baseline only |

---

## 2. Intended Use & Out-of-Scope Boundaries

### Intended Use
- Academic demonstration and interactive research screening of Bangla news text for surface lexical patterns (`Fake-like` vs `Real-like`) and headline–body consistency (`Related` / `Possibly Unrelated` / `Insufficient Evidence`).
- Educational exploration of TF-IDF linear weight attributions (`XAI`), probability calibration (`Platt Sigmoid`), OOV / short-input uncertainty flags, and corpus domain/length limitations.

### Prohibited / Out-of-Scope Uses
- Automated editorial moderation, censorship, legal adjudication, or automated flagging without human review.
- Independent factual truth verification — **the model has zero access to external knowledge graphs, search engines, or publisher verification records**.

---

## 3. Quantitative Performance Summary (`seed=42`)

- **Module A (`fake-real-v3-sigmoid`):**
  - Random holdout (Platt 3-way split, `n=798`): Accuracy **`95.24%`**, Macro-F1 **`95.24%`**, ROC-AUC **`0.9889`**, Brier **`0.0364`**, ECE **`0.0181`**, 1-article latency **`1.873 ms`**.
  - Temporal holdout (`2024–2025`, pre-2024 isolated 3-way split, `n=2,447`): Accuracy **`93.34%`**, Macro-F1 **`93.32%`**, ROC-AUC **`0.9879`**, ECE **`0.0589`**, Brier **`0.0492`**.
  - Unseen-publisher stress checks: Canonical GroupShuffleSplit (`n=2,036`) **`29.17%`**, StratifiedGroupKFold 5-fold pooled OOF **`50.51%`**, 22-domain LOGO pooled OOF **`50.01%`**.
- **Module B (`relation-paired-v2`):**
  - Random holdout (`n=798`): Accuracy **`98.62%`**, Macro-F1 **`97.04%`**, ROC-AUC **`0.9936`**.
  - Time holdout (`n=2,447`): Accuracy **`95.71%`**, Macro-F1 **`91.42%`**, ROC-AUC **`0.9829`**.
  - Hybrid 3-state triage on 200 swapped Real headlines: **`96.5%`** flagged vs **`2.0%`** false alarm.

---

## 4. Explainability & Uncertainty Design

- **Module C Inline & Chip XAI (`ml/explain.py`):** Computes exact token attributions `TF-IDF_value(token) × mean_calibrated_LogReg_coefficient(token)` over native Bangla Unicode whole-word tokens. Displays `towards_predicted` and `against_predicted` tokens both as sorted attribution chips and lossless inline Unicode `<mark>` highlights inside `Result.jsx` without breaking Bangla conjunct ligatures.
- **Module D Uncertainty Triggers (`calibration_thresholds.json`):** Raises non-blocking caution banners when `max_prob < 0.55`, out-of-vocabulary rate `> 0.50`, or total length `< 25` words, and caps extreme probability displays at `99.9%` with an explicit warning note above `95%`.
