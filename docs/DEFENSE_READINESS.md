# FYDP Defense Readiness Guide — BanglaNewsGuard v1.0

**Project Title:** BanglaNewsGuard — An Explainable Machine Learning-Based Bangla Fake News Detection System  
**Developer:** Md. Rafiul Karim  
**Institution:** Daffodil International University — Department of Computer Science and Engineering (CSE)  
**Academic Supervision:** Nazia Nuzhat — Lecturer (Supervisor); Chayti Saha — Lecturer (Co-Supervisor)  
**Version:** `v1.0.0`

---

## 1. System Architecture Summary

- **Frontend (`React 19.3.1` + `Vite 8.4.0` + `Tailwind CSS 4.3.5`):** SignalLens academic telemetry UI supporting Light / Dark / System themes, strict Bangla / English bilingual dictionary parity (`i18nStrings.js`), offline bundled `@fontsource` fonts (`Manrope`, `Hind Siliguri`, `Inter`, `JetBrains Mono`), and all 10 routes (`/`, `/analyze`, `/result/:id`, `/dashboard`, `/history`, `/methodology`, `/limitations`, `/references`, `/about`, `/settings`).
- **Backend (`FastAPI` + `SQLAlchemy` + `SQLite WAL`):** Serves real inference (`POST /api/analyze`, `POST /api/relation`), parameterized history querying/sorting (`GET /api/history`), formula-safe JSON/CSV export (`GET /api/history/export`), live evaluation & corpus audit payloads (`GET /api/model/metrics`), aggregate statistics (`GET /api/statistics`), and dataset sample demo rotation (`GET /api/samples/status`, `POST /api/samples/next`).
- **ML Pipelines (`scikit-learn 1.5.2`, `seed=42`):**
  - **Module A (`fake-real-v3-sigmoid`):** Word `(1,2)` TF-IDF + Platt-calibrated Logistic Regression (`C=3.0`).
  - **Module B (`relation-paired-v2`):** Separate Headline & Body TF-IDF + 6 pairwise similarity & Bangla-stem overlap features + hybrid 3-state triage (`Related`, `Possibly Unrelated`, `Insufficient Evidence`).
  - **Module C (XAI):** Exact linear `TF-IDF × LogReg coefficient` word attribution rendered via sorted chips AND lossless Bangla Unicode `<mark>` inline highlights inside `Result.jsx`.
  - **Module D (Uncertainty):** Disjoint validation thresholds (`confidence < 0.55`, `OOV > 0.50`, `words < 25`, `overlap < 0.42`, capped `99.9%` max score display).

---

## 2. Key Upgraded Capabilities Ready for Defense Demonstration

1. **Inline Bangla Unicode XAI Highlighting (`Result.jsx`):** Submitted Bangla articles highlight influential words inline (`towards_predicted` / `against_predicted`) with hover contribution tooltips, legend, and statistical cue caveat — without breaking Bangla conjuncts or Matra ligatures.
2. **Standalone Headline–Content Consistency Mode (`Analyzer.jsx`):** Segmented mode switcher allows running `POST /api/relation` independently as an experimental ephemeral check (zero History mutation, clear non-fact-verification caveat).
3. **Full-DB History Search, Sorting & Formula-Safe Export (`History.jsx`):** Debounced server search (`q`), prediction filter (`all`/`fake_like`/`real_like`), 4-mode sorting (`created_at` & `score`), and JSON/CSV export with scope control (`all` vs `page`), privacy opt-in (`include_content=false` default), UTF-8 BOM, and spreadsheet formula sanitization.
4. **Methodology Telemetry & Leak-Free Verification (`Methodology.jsx`):** Live Corpus Overview cards, In-Distribution vs OOD split comparison bar chart, interactive SVG Reliability Diagram, 2x2 Confusion Matrices, and verified **Production Word+Platt vs Experimental Word+Char+LSA** comparison.
5. **Performance & Offline Hardening:** Replaced 371.44 kB Recharts bundle in `Dashboard.jsx` with a **11.20 kB** accessible SVG Donut chart (-97% chunk size); eliminated external Google Fonts CDN dependency in `index.html`.

---

## 3. Verified Headline Defense Numbers

- **Production Module A Random Holdout (`n=798`, Platt 3-way split):** **95.24%** Acc / F1, **0.9889** ROC-AUC, **0.0181** ECE (vs Raw `0.1065`), **1.873 ms** 1-article latency.
- **Production Module A Temporal Holdout (`2024–2025`, `n=2,447`, leak-free pre-2024 3-way calibration):** **93.34%** Acc, **0.9879** ROC-AUC, **0.0589** ECE (vs LSA+Platt `92.97%` Acc, `0.0574` ECE, `11.444 ms` latency).
- **Unseen-Publisher Reality Check:** `29.17%` Canonical GroupShuffleSplit (`n=2,036`), `50.51%` 5-fold StratifiedGroupKFold pooled OOF, `50.01%` 22-domain LOGO pooled OOF (due to Cramér's `V = 0.9862` publisher skew).
- **Module B Paired Consistency:** **98.62%** Random (`95.71%` Time), hybrid 3-state triage catches **`96.5%`** of 200 swapped Real headlines at **`2.0%`** false alarm.

---

## 4. Live Examiner Demo Flow (3–4 Minutes)

1. **Home & Dashboard (`/`, `/dashboard`):** Highlight Bangla-first bilingual toggle (`বাংলা ↔ English`), Light/Dark switch, zero-Recharts crisp SVG donut chart, and live backend statistics.
2. **Dataset Demo Loader & Full Analysis (`/analyze` -> `/result/:id`):** Click **Next Sample** to load an alternating dataset record cleanly (pointing out Ground Truth provenance stays client-side), submit analysis, and inspect Verdict, Platt `sigmoid` chip, Uncertainty/Ratio cues, Relation triage, XAI feature chips, AND **inline Bangla XAI `<mark>` highlights** inside the Submitted Record card.
3. **Standalone Relation Mode (`/analyze`):** Toggle to **Headline–Content Consistency Check (Experimental)**, swap a mismatched headline onto a real body, show the `Possibly Unrelated` triage + missing terms without touching History.
4. **History Filtering & Export (`/history`):** Search a Bangla keyword, sort by score, export CSV/JSON (highlighting default `include_content=false` privacy option).
5. **Methodology & Limitations (`/methodology`, `/limitations`, `/about`):** Present the interactive SVG Calibration Reliability Diagram, Publisher Generalization collapse honesty (`V = 0.9862`), leak-free Production vs LSA comparison, and strict developer vs academic supervision separation.

---

## 5. Anticipated Examiner Q&A

- **Q1: Why is `Random Split` 95.24% while `Source-Grouped` is 29.17%?**  
  *A:* In BanglaFakeNews2025 v3, two domains (`Facebook Page` and `Earki.com`) make up 97.95% of fake records (`Cramér's V = 0.9862`). Withholding whole publishers leaves almost no fake or no real examples on one side, exposing publisher stylometry reliance — which we intentionally audit and disclose transparently rather than hiding.
- **Q2: Why did you retain `Word TF-IDF + Platt` instead of switching production to `Word+Char+LSA`?**  
  *A:* Once temporal calibration leakage was fixed cleanly, calibrated `Word + Platt` outperformed `LSA + Platt` on temporal holdout (`93.34%` vs `92.97%`, `0.9879` vs `0.9864` ROC-AUC), ran ~8–11x faster per article, was 7.8x smaller (`1.82 MB` vs `14.24 MB`), and preserved exact whole-word inline Bangla XAI weights without `TruncatedSVD` opacity.
- **Q3: Why not deploy BanglaBERT in production?**  
  *A:* The target CPU/8 GB RAM local environment has no GPU (`ml/colab_banglabert_experiment.py` documents cloud GPU benchmarking separately), and linear TF-IDF + Platt delivers sub-2ms inference with exact token attributions.
- **Q4: How do you prevent misleading clinical/factual claims?**  
  *A:* Probabilistic score display is capped at `99.9%`, 95%+ results display high-confidence caveats, short inputs `<25` words and OOV `>50%` raise uncertainty banners, and every prediction explicitly states it is statistical screening, not independent fact verification.
