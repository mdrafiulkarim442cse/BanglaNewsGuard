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
- **Module A (Calibrated Fake / Real):** `সম্ভাব্য সত্য` (Real-like) vs. `সম্ভাব্য ভুয়া` (Fake-like) via Headline + Content TF-IDF + Platt-Calibrated LogReg (**`fake-real-v3-sigmoid`**) vs. Content-Only, Word+Char (+LSA) & Linear SVM.
- **Module B (Paired Consistency):** `সম্পর্কিত` (Related) vs. `অসম্পর্কিত` (Unrelated) via separate Headline (`8k`) + Content (`16k`) TF-IDFs + `6` Bangla-stemmed Pairwise Similarity features + independent non-overwriting 3-way triage & `possible_mismatch_warning` (`0.42` val cutoff).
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
- **Validation-Selected Tuning & Zero-Leakage Calibration:** Group-disjoint inner folds select `C=3.0` (`LogReg`) & `C=2.0` (`Relation`); strict 3-way split (`train_base=1,913 / cal_fit=638 / cal_val=638`, zero overlap) selects **Platt Sigmoid (`fake-real-v3-sigmoid`, `cal_val LogLoss 0.1020`, `ECE 0.0223`)** alongside uncertainty cutoffs (`conf=0.55`, `overlap=0.42`). Pinned `scipy==1.17.1` preserves binary reproducibility.
- **Splits (Seed 42, `N = 3,987`):** (1) Random stratified (`n=798`), (2) Near-duplicate grouped (`n=797`), (3) Canonical source-grouped on `22` domains (`n=2,036`, `V=0.9862`), (4) Nested `StratifiedGroupKFold(5)` (`3,987` OOF) & `GroupKFold(5)` & `22`-domain `LOGO`, (5) Time-based excluding `ID 1417` (`n=2,447`).

## Slide 13 — Module A Results: Calibration, Generalization & Length Diagnostics
- **Random Split (`n=798`):** **Platt Sigmoid (`fake-real-v3-sigmoid`, disjoint) `95.24%` (`ECE 0.0181`, Brier `0.0364`)**; Isotonic `94.99%` (`ECE 0.0146`); raw `LogReg C=3.0` `95.11%` (`94.61%` on `1,913` base); `Word+Char` `95.86%`; `Word+Char+LSA(64)` `95.24%`; `Linear SVM` `95.61%`.
- **Near-Dup Grouped (`n=797`) & Time-Based excl. `ID 1417` (`n=2,447`):** Near-Dup `LogReg C=3.0` `96.49%` (`Word+Char 96.99%`); Time clean-split Platt `98.45%` (`ECE 0.0161`), full-split raw `LogReg 87.41%` (`87.42%` w/ `1417`), `Word+Char 89.50%`, `Linear SVM 90.68%`, **`Word+Char+LSA(64)` `92.40%`**.
- **Publisher-Grouped & LOGO:** Canonical Grouped `29.17%`; nested `StratifiedGroupKFold(5)` **`50.51%` Pooled OOF** (`35.85%` Macro-F1 vs `70.18%` mixed-fold mean; `Word+Char 51.39%` OOF); `GroupKFold(5)` `50.24%` Pooled OOF (`78.06%` on `4` mixed folds); `22`-domain `LOGO` **`50.01%` OOF** (mainstream `93.41%–98.63%` vs. `Facebook Page` **`2.31%`** & `Earki.com` **`0.19%`**).
- **Length Error Diagnostics:** Long-Fake False-Real rate is `13.83%` (`13/94`) random / `35.86%` (`142/396`) time on `LogReg C=3.0` (vs `21.72%` `LinearSVC`, **`14.14%` `LSA(64)`**, and `72.98%` truncated `100w`), so full text + `<25`-word caution is used.

## Slide 14 — Module B Results: Paired Architecture, Within-Fake & Swap Benchmarks
- **Paired Architecture (`relation-paired-v2`):** Separate Headline TF-IDF (`8k`) + Content TF-IDF (`16k`) + `6` Bangla-stemmed & lexical similarity features + Balanced LogReg (`C=2.0`).
- **Holdout & Within-Fake (`n=798` / `399` / `1,435`):** Random **98.62% accuracy**, **97.23% balanced acc**, **97.04% Macro-F1** (`102/107` Unrelated, `685/691` Related, Brier `0.0269`; LSA paired `98.75%`); Time excl. `1417`: `95.71%` (`91.42%` Macro-F1); **Within-Fake (`Label=0`, `n=399`): `94.99%` acc / `96.28%` BalAcc**, whereas **`within_fake_domain_grouped` (`1,435`) drops to `2.23%`**.
- **Confounding & Isolated Swapped-Real Benchmarks:** `Earki.com` = `527/536` (`98.32%`) of `Unrelated` rows. Validation cutoff `0.42` drives non-overwriting 3-way triage: on **`200`-pair swapped Real**, binary `relation.joblib` catches `1.5%` alone (`11.5%` LSA paired) vs. **`96.5%`** caught by 3-way hybrid triage (`2.0%` false alarm); on `50`-pair stress suite, model catches `6.0%` vs **`100.0%`** non-overwriting warning (`2.0%` false alarm).

## Slide 15 — Explainable AI & Uncertainty Calibration
- **Visual:** `docs/figures/top_tfidf_features.png`
- **Top Signals Revealed:** Module A (`_unwrap_linear_estimator` for Platt fold-averaged `fake-real-v3-sigmoid`, `LinearSVC` & raw LogReg) & Paired Module B (`[H]`, `[C]`, `pair:` similarity tags) + plain-language `explanation_summary_en`/`bn` expose statistical cues (`দাবি`, `ফেসবুকে` vs. `ও`, `তাঁর`; Module B `Earki` marker `C: আমাদের`).
- **OOV Calibration (`cal_val`, `n=638`):** Distinct-unigram OOV averages `0.1365` (`p95 = 0.2407`, `p99 = 0.3057`, `max = 0.6078`), cleanly separating `oov_threshold = 0.50` (`0.80+` on English/foreign scripts), plus `<25`-word caution (`short_input=True`).

## Slide 16 — Visual Results: Cross-Split Comparison, LOGO & Relation Confounding
- **Visuals:** `docs/figures/model_comparison_splits.png`, `docs/figures/publisher_confounding.png`, `docs/figures/relation_distribution.png` (plus `confusion_matrices.png` & `length_diagnostics.png` in Report Chapter 7).
- Compares Random, Temporal, Near-Dup, nested `StratifiedGroupKFold(5)` Pooled OOF (`50.51%`), LOGO portal vs silo collapse (`Facebook Page` `2.31%`, `Earki.com` `0.19%`), and Earki `98.32%` Relation skew (`2.23%` grouped) vs `96.5%` / `100.0%` swapped-Real warning coverage.

## Slide 17 — Calibration & Why Random Accuracy Alone Misleads
- **Visual:** `docs/figures/calibration_reliability.png`
- **Zero-Leakage 3-Way Calibration Lift (`1,913 / 638 / 638`):** Raw LogReg (`ECE 0.1212` `cal_val` / `0.1065` random / `0.1242` time, `LogLoss 0.1979`) improves cleanly under **Platt Sigmoid (`fake-real-v3-sigmoid`: `cal_val LogLoss 0.1020`, `ECE 0.0223`; random `ECE 0.0181`, Brier `0.0364`, Acc `95.24%`; time `ECE 0.0161`)** vs Isotonic (`cal_val LogLoss 0.1047`).
- Validation confidence sweep (`threshold = 0.55`, `cal_val`): retains `99.06%` coverage at `97.63%` selective accuracy (`25.00%` of errors flagged) behind `6` explicit `prediction_status` badges (`99.9%` display cap via `formatConfidencePct`).

## Slide 18 — Live Web Application: Core Analysis Flow
- **Screenshots:** `docs/screenshots/home-bn.png`, `docs/screenshots/result.png`, `docs/screenshots/result-uncertainty.png`
- Shows Bangla-first hero (`<Link>` SPA nav), dual verdict cards (`fake-real-v3-sigmoid` with `99.9%` cap + `সম্পর্কিত`), 3-way `relation_assessment`, matched/missing headline terms, green/red word chips (`pair:` & `H:/C:`), `Status: Unusual input`, non-overwriting amber `Possible Headline–Content Mismatch Warning` (`0.42` cutoff), lossless `/result/:id` reload (`details_json`), and mandatory disclaimer.

## Slide 19 — Full Application Pages
- **Screenshots:** `docs/screenshots/methodology.png`, `docs/screenshots/limitations.png`, `docs/screenshots/references.png`, `docs/screenshots/dashboard.png`
- All 9 views live from FastAPI (`Home`, `Analyzer`, `Result`, `Methodology`, `Limitations` with §15 status tags, `References`, `Dashboard`, `History` storing separate `headline`/`content` + `details_json`, `About` `v1.0` branding).

## Slide 20 — Testing & Verification Summary
- **Backend, Migration & ML `pytest`:** `49 passed, 0 failed` (`25.41s`; API 503/422, separate `headline`/`content` & `details_json` DB migration, 3-way zero-overlap calibration, artifacts SHA/round-trip, Paired swap stress, Cohen's kappa, `v1.0` branding).
- **Frontend Unit & Nav Tests (`node --test`):** `7 passed, 0 failed` (`93.76ms`; `99.9%` confidence formatting cap & `<Link>` SPA navigation).
- **Live Integration (`run_integration_tests.py`):** `45 passed, 0 failed` (`14` no-model + `31` real-model checks across isolated FastAPI + Vite with `--bypass-lock`).
- **Frontend Lint & Build:** `oxlint` `0 errors, 0 warnings` (`24` files, `55ms`); `vite build` passed in `459ms` (`React.lazy` code-split `308.88 kB` main bundle / `369.24 kB` Dashboard, `0` chunk warnings; **101/101 post-finalization local checks passed**, preceded by `44` passing `v1.0` Playwright E2E checks).

## Slide 21 — Live Demonstration Workflow
- Show backend & frontend start (`npm.cmd run dev` or `start.bat`), Home page (`fake-real-v3-sigmoid` status + Bangla/English toggle), Analyzer submit with alternating non-repeating real/fake samples -> dual Result + `99.9%` cap + 3-way triage + XAI chips + Disclaimer, English OOV/short-text uncertainty (`Unusual input`) + mismatch warning, Methodology/Limitations (§15 statuses), and History reload/Clear/Delete.

## Slide 22 — Honest §15 Limitations & Implemented Mitigations
1. **FIXED — Engineering Gaps:** Whole-word tokenizer, pre-split dedup, `ID 1417` logging & exclusion, disjoint 3-way Platt Sigmoid (`fake-real-v3-sigmoid`, `ECE 0.0181`), validation cutoffs (`0.55`, `0.50`, `25w`, `0.42`), `6` statuses, separate DB `headline`/`content` + `details_json`, `99.9%` display cap, `scipy==1.17.1` pinning & `101/101` local QA checks.
2. **MITIGATED — Partial Technical Mitigations:** Paired `relation-paired-v2` (Within-Fake BalAcc `96.28%`), `6` Bangla-stemmed/similarity features + 3-way non-overwriting triage (`96.5%` on `200` swapped Real / `100.0%` on `50` stress at `2.0%` FA), LSA (`14.14%` Long-Fake miss), Content-Only & SVM comparison pipelines.
3. **DATASET-INTRINSIC — Unsolved by Code Alone:** Unseen-publisher collapse (`29.17%` canonical grouped, `V = 0.9862`, `SGKF(5) 50.51% OOF`, `LOGO Facebook 2.31%` & `Earki 0.19%`), `Earki.com = 98.32%` of `Unrelated` rows (`within_fake_domain_grouped 2.23%`), and length disparity (`250` vs `53` words).
4. **NEEDS NEW HUMAN-LABELLED DATA:** Balanced multi-publisher Fake/Real collection & diverse non-satire Unrelated headline–body pairs (structured CSV templates + exact Cohen's Kappa validator ready in `ml/annotation_workflow.py` with `0` fabricated records).
5. **OUTSIDE SCOPE:** Live external fact-checking, GPU BanglaBERT / LLM training, and image/video forensics.

## Slide 23 — Conclusion, Future Work & References
- **Conclusion:** Delivered a working, audited, explainable, CPU-friendly Bangla news analysis system that pairs engineering mitigations with honest generalization boundaries.
- **Future Work:** Balanced multi-publisher external test set; BanglaBERT comparison; LIME vs. coefficient stability comparison.
- **References:** [1] Hossain et al. 2020; [2] Shibu et al. 2025; [3] Akther et al. 2025; [4] Rinky et al. 2025; [5] Ribeiro et al. 2016; [6] Pedregosa et al. 2011; [7] BanglaFakeNews2025 v3 (`10.17632/c6hf7g5f3t.3`).

## Slide 24 — Thank You / Questions
- Md. Rafiul Karim | ID: 241-15-442 | Dept. of CSE, DIU | Ready for Live Demo & Questions.
