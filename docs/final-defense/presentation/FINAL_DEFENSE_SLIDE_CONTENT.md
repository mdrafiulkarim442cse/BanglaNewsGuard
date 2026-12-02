# Final Defense Slide-by-Slide Content — Bangla NewsGuard

All numbers in this document come directly from `ml/reports/dataset_audit.json`, `ml/reports/fake_real_evaluation.json`, `ml/reports/length_bias_evaluation.json`, `ml/reports/relation_evaluation.json`, `ml/reports/synthetic_stress_report.json`, `docs/results/experiment_summary.csv`, and live test outputs run on 2026-12-02.

---

## Slide 1 — Title Slide
- **System Name:** Bangla NewsGuard
- **Full Title:** Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection
- **Presented By:** Md. Rafiul Karim | ID: 241-15-442 | Dept. of CSE, Daffodil International University
- **Supervised By:** Nazia Nuzhat, Lecturer (Supervisor) & Chayti Saha, Lecturer (Co-Supervisor), Dept. of CSE, DIU
- **Term:** Fall 2026

## Slide 2 — Project Background & Motivation
- Over 200M Bangla speakers increasingly consume news via Facebook pages, online portals, and messaging apps.
- Headlines travel much faster than full articles or manual fact-checks (e.g., Rumor Scanner, FactWatch).
- Two distinct harms exist: fabricated/altered news bodies AND sensational clickbait/mismatched headlines.
- Verified audit evidence: **536 of 4,000 headlines (13.4%)** in `BanglaFakeNews2025 v3` are explicitly labeled `Unrelated` to their article content.
- Prior Bangla academic models are GPU-heavy offline experiments without transparent explanations or local web deployment.

## Slide 3 — Problem Statement & Research Question
- **Problem:** Bangla readers lack a lightweight, local-first, explainable screening tool that evaluates both article credibility patterns and headline–content consistency while communicating uncertainty honestly.
- **System Responsibilities:** (A) Fake/Real classification, (B) Headline–Content consistency, (C) Model-derived word explanations, (D) Low-confidence/OOV alerts.
- **Ethical Boundary:** Pattern screening aid only — never claims `"VERIFIED TRUE"` or `"PROVEN FAKE"`.
- **Research Question:** *How effectively can a lightweight, CPU-only ML system jointly classify Bangla fake-news articles and headline–content mismatch on an audited dataset while providing faithful word-level explanations, calibrated uncertainty warnings, and transparent generalization diagnostics across unseen publishers and publication periods?*

## Slide 4 — Aim & Specific Objectives
- **Aim:** Build an explainable, reproducible, locally runnable Bangla news analysis web system evaluated across multiple holdout regimes.
- **O1:** Audit `BanglaFakeNews2025 v3` (SHA-256 hashes, duplicates, label/Relation/F-Type counts, anomalies).
- **O2:** Enforce identical Bangla Unicode-preserving preprocessing in training and serving; exclude metadata features.
- **O3:** Train & compare Module A (Content-Only LogReg, Headline+Content LogReg, Linear SVM) and Module B (Relation LogReg).
- **O4:** Deliver deterministic linear coefficient explanations (Module C) and confidence/OOV warnings (Module D).
- **O5:** Build bilingual React + FastAPI + SQLite monolith running on an 8 GB RAM Windows/Linux CPU laptop.
- **O6:** Validate with automated pytest, live integration tests, lint/build, browser QA, and complete defense docs.

## Slide 5 — Existing Research (Literature Review)
- **Hossain et al. (2020) — BanFakeNews [LREC]:** ~50k articles (~97% real), linguistic baselines; no XAI, no Relation labels, no UI.
- **Shibu et al. (2025) — BanFakeNews-2.0 [IndoNLP]:** 60k articles (47k real, 13k fake), 1k test set; BERT F1 87%, LLM QLoRA F1 89%; GPU-scale, offline benchmark.
- **Akther, Alam & Debnath (2025) [NLP Journal]:** Knowledge-driven manipulated Bangla news detection; highlights alteration beyond surface style; no dual web tool.
- **Rinky et al. (2025) [IEEE QPAIN]:** Multi-layer LSTM ensemble on 11,839 articles (82.43% reported on authors' project page); black-box deep model.
- **Ribeiro, Singh & Guestrin (2016) — LIME [ACM KDD]:** Model-agnostic local explanations; stochastic perturbation breaks Bangla morphology.
- **BanglaFakeNews2025 v3 (Maliha et al., Mendeley):** 4,000 balanced articles (2k/2k) with `Relation` & `F-Type` labels.

## Slide 6 — Research Gap & Contribution
- **Gap 1:** No explainable bilingual end-user Bangla web app -> **Contribution:** Local FastAPI + React app with live word chips.
- **Gap 2:** Unused `Relation` labels -> **Contribution:** Dedicated Module B checking `Related` vs. `Unrelated`.
- **Gap 3:** GPU-scale assumptions & unstable LIME -> **Contribution:** CPU-friendly TF-IDF + LogReg with deterministic weights.
- **Gap 4:** Assumed dataset quality -> **Contribution:** SHA-256 audit, dedup-before-split, random vs. grouped vs. time evaluation.
- **Gap 5:** Silent overconfident predictions -> **Contribution:** Validation-tuned Confidence `< 0.55`, OOV `> 0.50`, `< 25w` alerts + `6` explicit prediction statuses & disclaimer.

## Slide 7 — Proposed System Overview (Modules A–D)
- **Module A (Calibrated Fake / Real):** `সম্ভাব্য সত্য` (Real-like) vs. `সম্ভাব্য ভুয়া` (Fake-like) via Headline + Content TF-IDF + LogReg (`fake-real-v2` + `fake_real_calibrated.joblib` Isotonic `cv=5`) vs. Content-Only, Word+Char & Linear SVM.
- **Module B (Paired Consistency):** `সম্পর্কিত` (Related) vs. `অসম্পর্কিত` (Unrelated) via separate Headline + Content TF-IDFs + `6` Bangla-stemmed Pairwise Similarity features + independent non-overwriting `possible_mismatch_warning` (`0.42` val cutoff).
- **Module C (Explainability):** Exact `tfidf(token) × coef(token)` + `LinearSVC` hyperplane & `CalibratedClassifierCV` unwrapping.
- **Module D (Uncertainty & 6 Statuses):** Flags `max_probability < 0.55`, distinct-unigram `OOV > 0.50`, `< 25` words, non-Bangla script (`Normal prediction`, `Low confidence`, `Unusual input`, `Short input`, `High unseen vocabulary`, `Model unavailable`).

## Slide 8 — System Architecture (Monolith)
- **Presentation Layer:** React 19 + Vite 8 + Tailwind v4 (`Home`, `Analyzer`, `Result`, `Methodology`, `Limitations`, `References`, `Dashboard`, `History`, `About`).
- **API Layer:** FastAPI + Pydantic (`/api/health`, `/api/model/metrics`, `/api/analyze`, `/api/history`, `/api/statistics`), CORS allowlist, 30 req/min rate limit, fail-closed 503 if missing model.
- **ML & Persistence Layer:** Shared `ml/preprocess.py` & `ml/features.py`, `5` SHA-verified `.joblib` artifacts (+ aliases) & metadata JSONs, SQLite `analyses` table (`backend/data/app.db`).

## Slide 9 — Primary Dataset: BanglaFakeNews2025 v3
- **Source:** Mendeley Data (`https://data.mendeley.com/datasets/c6hf7g5f3t/3`), DOI `10.17632/c6hf7g5f3t.3`, License **CC BY 4.0**.
- **Contributors:** Samia Maliha, Md. Shahrukh Hossain (BUP); Supervisor: Md. Musfique Anwar (JU).
- **Files:** `Bangla_Real_News_Dataset.xlsx` (2,000 rows, 3,506,810 B) & `Bangla_Fake_News_Dataset.xlsx` (2,000 rows, 1,297,305 B).
- **Strict Rules:** Originals untouched; English translations excluded; metadata (`Domain`, `Source`, `F-Type`, `Relation`, `Article ID`) excluded from predictive features.

## Slide 10 — Dataset Audit Findings (Chart)
- **Visual:** `docs/figures/dataset_overview.png`
- **Key Findings:** 0 missing values; 13 normalized duplicates dropped before splitting (3,987 unique rows); 0 cross-label overlap.
- **Anomalies Caught:** `24` raw `Category` strings vs. `12` nominal; per-file restarting `Article ID`; `Article ID 1417` in `Bangla_Real_News_Dataset.xlsx` (`Samakal News`, `2026-12-18`) preserved raw & excluded from time split; median length `250` words (Real) vs. `53` words (Fake); all `536` `Unrelated` rows reside in Fake.

## Slide 11 — Data Preprocessing & Leakage Controls
- `clean_bangla_text`: Unicode NFC normalization, URL/HTML stripping, Latin lowercase, keeps Bangla block (`U+0980–U+09FF`), digits, punctuation, and **all negation words** (no stopword removal).
- `combine_text`: Identical `headline + " " + content` function imported in both `ml/experiments.py` and `ml/predict_v2.py`.
- **Leakage Safeguards:** Normalized deduplication **before** splitting; zero cross-split text overlap; metadata strictly excluded from `TfidfVectorizer`.

## Slide 12 — ML Methodology, Calibration & Whole-Word Fix
- **Bug Fixed:** Default scikit-learn `token_pattern` broke Bangla vowel signs/hasanta (`উপজেলা` -> `উপজ`). Fixed to `(?u)[\w\u0980-\u09FF]+` (`ml/features.py` & `ml/preprocess.py`).
- **Validation-Selected Tuning & Calibration:** Hyperparameters (`C=3.0` Prod v2, `C=2.0` Paired Relation v2), Isotonic/Platt probability calibration, `confidence_threshold = 0.55`, and `overlap_threshold = 0.42` selected strictly on internal validation splits.
- **Splits (Seed 42, `N = 3,987`):** (1) Random stratified (`n=798`), (2) Near-duplicate grouped (`n=797`), (3) Canonical source-grouped on `22` domains (`n=2,036`, `V=0.9862`), (4) `StratifiedGroupKFold(5)` (`5/5` mixed) & `GroupKFold(5)` & `LOGO`, (5) Time-based excluding `ID 1417` (`n=2,447`).

## Slide 13 — Module A Results: Calibration, Generalization & Length Diagnostics
- **Random Split (`n=798`):** Prod v2 (`C=3.0`) `95.11%`; Platt Calibrated `95.49%` (`ECE 0.0104`, Brier `0.0336`); Isotonic Calibrated `94.74%` (`ECE 0.0293`); Word+Char `95.86%`; Linear SVM `95.61%`.
- **Near-Dup Grouped (`n=797`) & Time-Based excl. `ID 1417` (`n=2,447`):** Near-Dup Prod `96.49%` (`Word+Char 96.74%`); Time Prod `87.41%` (vs `87.42%` with `1417`), Word+Char `89.50%`, Linear SVM `90.68%` (Platt `98.77%` / Isotonic `98.65%`).
- **Publisher-Grouped & LOGO:** Canonical Grouped `29.17%`; `StratifiedGroupKFold(5)` `69.41%–70.69%` acc (`43.23%–45.10%` Macro-F1); `GroupKFold(5)` `76.33%–78.07%`; LOGO mainstream portals `94.85%–98.72%` vs. `Facebook Page` `2.59%` & `Earki.com` `0.38%`.
- **Length Error Diagnostics:** Long-Fake False-Real rate is `13.83%` (`13/94`) random / `35.86%` (`142/396`) time on `Prod v2` (vs `10.64%`/`21.72%` on `LinearSVC` and `26.60%`/`72.98%` on `Fixed-100w`), so full text + `<25`-word caution is used.

## Slide 14 — Module B Results: Paired Architecture, Within-Fake & Swap Stress
- **Paired Architecture (`relation-paired-v2`):** Separate Headline TF-IDF (`8k`) + Content TF-IDF (`16k`) + `6` Bangla-stemmed & lexical similarity features + Balanced LogReg (`C=2.0`).
- **Holdout & Within-Fake (`n=798` / `399`):** Random **98.62% accuracy**, **97.23% balanced acc**, **97.04% Macro-F1** (`102/107` Unrelated, `685/691` Related, Brier `0.0269`); Time excl. `1417`: `95.71%` (`91.42%` Macro-F1); **Within-Fake (`Label=0`, `n=399`): `94.99%` acc / `96.28%` BalAcc / `93.92%` Macro-F1**.
- **Confounding & Isolated Stress Suite:** `Earki.com` = `527/536` (`98.3%`) of `Unrelated` rows. Validation threshold `0.42` catches `99.02%` of validation swaps (`1.64%` FA). On isolated synthetic swaps (`n=50`), model alone catches `6.0%`, while separate non-overwriting `possible_mismatch_warning` flags **100.0%** (`2.0%` false alarm on matched Real).

## Slide 15 — Explainable AI & Uncertainty Calibration
- **Visual:** `docs/figures/top_tfidf_features.png`
- **Top Signals Revealed:** Module A (incl. `LinearSVC` & calibrated unwrapping) & Paired Module B (`[H]`, `[C]`, `pair:` similarity tags) highlight statistical weights (e.g. `দাবি`, `ফেসবুকে` vs. `ও`, `তাঁর`; Module B `Earki` markers `C: আমাদের`, `C: এক`).
- **OOV Calibration:** Distinct-unigram OOV on validation averages `0.1338` (`p95 = 0.2433`, `p99 = 0.3056`, `max = 0.3902`), cleanly separated from `oov_threshold = 0.50` (`0.80` on English, `1.0` on gibberish), plus `<25`-word caution (`short_input=True`).

## Slide 16 — Visual Results: Cross-Split Comparison, LOGO & Relation Confounding
- **Visuals:** `docs/figures/model_comparison_splits.png`, `docs/figures/publisher_confounding.png`, `docs/figures/relation_distribution.png` (plus `confusion_matrices.png` & `length_diagnostics.png` in Report Chapters 7).
- Compares Random, Temporal, Near-Dup, `StratifiedGroupKFold`, LOGO portal vs silo collapse (`Facebook Page` `2.59%`, `Earki.com` `0.38%`), and Earki `98.3%` Relation skew vs `100.0%` synthetic swap warning coverage.

## Slide 17 — Calibration & Why Random Accuracy Alone Misleads
- **Visual:** `docs/figures/calibration_reliability.png`
- **Calibration Lift:** Raw LogReg (`ECE 0.1056` val / `0.0953` random / `0.1059` time) improves sharply under Platt Sigmoid (`ECE 0.0104` random, Brier `0.0336`) and Isotonic (`ECE 0.0000` val / `0.0099` time, Brier `0.0176` val).
- Validation confidence sweep (`threshold = 0.55`): retains `98.09%` coverage at `98.23%` selective accuracy (`41.18%` validation errors flagged) behind explicit `prediction_status` badges.

## Slide 18 — Live Web Application: Core Analysis Flow
- **Screenshots:** `docs/screenshots/home-bn.png`, `docs/screenshots/result.png`, `docs/screenshots/result-uncertainty.png`
- Shows Bangla-first hero, dual verdict cards (`সম্ভাব্য ভুয়া` 94% + `সম্পর্কিত` 95%), green/red word chips (`pair:` & `H:/C:` tokens), `Status: Unusual input` (80% OOV + `<25` words), non-overwriting amber `Possible Headline–Content Mismatch Warning` (validation cutoff `42%`), and mandatory disclaimer.

## Slide 19 — Full Application Pages
- **Screenshots:** `docs/screenshots/methodology.png`, `docs/screenshots/limitations.png`, `docs/screenshots/references.png`, `docs/screenshots/dashboard.png`
- All 9 views live from FastAPI (`Home`, `Analyzer`, `Result`, `Methodology`, `Limitations` with §15 status tags, `References`, `Dashboard`, `History`, `About`).

## Slide 20 — Testing & Verification Summary
- **Backend & ML `pytest`:** `38 passed, 0 failed` (`10.24s`; API 503/422, 5 artifacts SHA/round-trip, Paired swap stress, calibration, Cohen's kappa workflow, 6 prediction statuses).
- **Live Integration (`run_integration_tests.py`):** `41 passed, 0 failed` (`14` no-model + `27` real-model checks across real FastAPI + Vite).
- **Frontend Lint & Build:** `oxlint` `0 errors, 0 warnings` (`123ms`); `vite build` passed in `466ms` (`React.lazy` code-split `299.57 kB` main bundle, `0` chunk warnings).
- **Browser UI (Playwright Chromium):** `15 / 15 passed` (desktop 1280px & mobile 390px, zero JS errors; **94/94 total automated checks passed**).

## Slide 21 — Live Demonstration Workflow
- Show backend & frontend start (`npm.cmd run dev` or `start.bat`), Home page (Bangla/English toggle), Analyzer submit with real Bangla news -> dual Result + non-overwriting Overlap Score + XAI chips + Disclaimer, English OOV/short-text uncertainty (`Unusual input`) + mismatch warning trigger, Methodology/Limitations (§15 statuses), and History Clear/Delete.

## Slide 22 — Honest §15 Limitations & Implemented Mitigations
1. **FIXED — Engineering Gaps:** Whole-word tokenizer, pre-split dedup, `ID 1417` logging & time-split exclusion, Isotonic/Platt probability calibration, validation cutoffs (`0.55`, `0.50`, `25w`, `0.42`), 6 explicit `prediction_status` enums, SVM/calibrated XAI, and `94/94` QA checks.
2. **MITIGATED — Partial Technical Mitigations:** Paired `relation-paired-v2` (Within-Fake BalAcc `96.28%`), `25`-suffix Bangla stemming + non-overwriting warning (`100.0%` synthetic swap alert at `2.0%` false alarm), Content-Only & SVM comparison artifacts.
3. **DATASET-INTRINSIC — Unsolved by Code Alone:** Unseen-publisher collapse (`29.17%` canonical grouped, `V = 0.9862`, `LOGO Facebook 2.59%` & `Earki 0.38%`), `Earki.com = 98.3%` of `Unrelated` rows, and Long-Fake / Short-Real length disparity (`250` vs `53` words).
4. **NEEDS NEW HUMAN-LABELLED DATA:** Balanced multi-publisher Fake/Real collection & diverse non-satire Unrelated headline–body pairs (structured CSV templates + exact Cohen's Kappa validator ready in `ml/annotation_workflow.py` with `0` fabricated records).
5. **OUTSIDE SCOPE:** Live external fact-checking, GPU BanglaBERT / LLM training, and image/video forensics.

## Slide 23 — Conclusion, Future Work & References
- **Conclusion:** Delivered a working, audited, explainable, CPU-friendly Bangla news analysis system that pairs engineering mitigations with honest generalization boundaries.
- **Future Work:** Balanced multi-publisher external test set; BanglaBERT comparison; LIME vs. coefficient stability comparison.
- **References:** [1] Hossain et al. 2020; [2] Shibu et al. 2025; [3] Akther et al. 2025; [4] Rinky et al. 2025; [5] Ribeiro et al. 2016; [6] Pedregosa et al. 2011; [7] BanglaFakeNews2025 v3 (`10.17632/c6hf7g5f3t.3`).

## Slide 24 — Thank You / Questions
- Md. Rafiul Karim | ID: 241-15-442 | Dept. of CSE, DIU | Ready for Live Demo & Questions.
