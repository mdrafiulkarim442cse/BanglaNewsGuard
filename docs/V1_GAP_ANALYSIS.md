# BanglaNewsGuard v1.0 — Gap Analysis (`docs/V1_GAP_ANALYSIS.md`)

**Date:** 2026-12-03
**Baseline audited:** v0.2.0-upgrade (commit `2d28c2c`, tag `v0.2.0-upgrade`)
**Companion document:** `docs/REFERENCE_PROJECT_AUDIT.md` (evidence base — all numbers and file claims here trace back to it)
**Method:** read-only inspection. Status definitions: **DONE** = requirement met in code/docs as written; **PARTIAL** = substantially present but with a concrete, named shortfall; **MISSING** = absent or unverifiable from the tree. Items marked **UNVERIFIED** were not executed or measured during the audit.

---

## §2 — Official project identity — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| Project name "BanglaNewsGuard" + full description | DONE | `README.md` ("Machine learning-based Bangla fake news detection"); `frontend/src/components/Layout.jsx` header "BanglaNewsGuard" |
| Developer "Md. Rafiul Karim" | PARTIAL | In docs only (`docs/final-defense/FINAL_PROJECT_REPORT.md` cover: "Md. Rafiul Karim, Student ID: 241-15-442, Batch: 66"). **Not present in the UI** (no match in `frontend/src`) |
| "Designed & Developed by Md. Rafiul Karim" | MISSING | No match in `frontend/src`, `backend/app`, `mcp/` |
| "© 2026 Md. Rafiul Karim. All rights reserved." | MISSING | No match anywhere in code or UI |
| Application version v1.0 | MISSING | `backend/app/main.py:102` → `version="0.2.0"`; `package.json:14` → `"version": "0.2.0"`; `README.md:26` → "version 0.2.0-upgrade"; `frontend/package.json` → `"version": "0.0.0"` |
| Academic context "DIU — CSE Final Year Design Project" | PARTIAL | In docs (`docs/final-defense/*` cover page) and README; not shown in the UI (About page has no institution line) |
| No invented credentials / preserved third-party licenses | DONE | Dataset attribution present (`docs/DATASET_AUDIT.md`, `frontend/src/pages/References.jsx:74-78`); supervisor names in the final report are the user's own, not invented by the audit |

## §3 — Core features: Module A (Fake/Real) — DONE

| Requirement | Status | Evidence |
|---|---|---|
| Classify Fake-like / Real-like from headline + content | DONE | `backend/app/api/routes.py`: `POST /api/analyze`; `ml/predict_v2.py`: `predict_all` |
| Input validation, normalization, tokenization, preprocessing, features, prediction, confidence, explainability, uncertainty | DONE | `backend/app/schemas.py` (500/20,000 chars, non-empty); `ml/preprocess.py`; `ml/features.py`; `ml/explain.py` |
| Shows prediction, model name/version, confidence, real/fake probabilities | DONE | `backend/app/schemas.py`: `AnalyzeResponse` (`prediction`, `model`, `model_version`, `model_score`, `probabilities`); `frontend/src/pages/Result.jsx` |
| Influential words/features | DONE | `explanation_fake_real.top_features` (`ml/explain.py`); `frontend/src/pages/Result.jsx:140` |
| Explanation in Bangla and English | DONE | `explanation_summary_en` / `explanation_summary_bn` (`ml/predict_v2.py:121-122`) |
| Prediction timestamp | DONE | `created_at` in response; `frontend/src/pages/Result.jsx:61` — `Analyzed ${new Date(result.created_at).toLocaleString()}` |
| Input-length / OOV warnings, uncertainty status | DONE | `Uncertainty` schema (`short_input`, `oov_rate`, `prediction_statuses`); `ml/explain.py`: `assess_uncertainty` |
| Responsible-use disclaimer, never claims fact verification | DONE | `DISCLAIMER = "This is an automated ML prediction, not independent fact verification."` (`ml/predict_v2.py`, `backend/app/services/predictor.py`); `requires_verification: true` in every response |

## §3 — Core features: Module B (Headline–Content relation) — DONE

| Requirement | Status | Evidence |
|---|---|---|
| Separate relation model (headline TF-IDF, content TF-IDF, pairwise similarity, stemming/lexical overlap, ML classification) | DONE | `ml/features.py`: `make_paired_relation_features` — "Headline TF-IDF, Content TF-IDF & 6 Pairwise Similarity features"; headline 8,000 / content 16,000 features; `compute_lexical_overlap_metrics` (word/stem/char3/bigram overlap); `ml/features.py`: `strip_bangla_inflections` |
| Outputs Related / Possibly Unrelated / Insufficient Evidence | DONE | `ml/explain.py:283-344` (`assess_relation_triage`); `backend/app/schemas.py`: `RelationResult.relation_assessment` |
| Heuristic warning never overwrites ML prediction | DONE | `ml/predict_v2.py:98-101` — triage merged into the relation block; `relation_model_prediction` kept separately; `backend/app/schemas.py`: `mismatch_guard_triggered` separate from `prediction` |
| Shows relation prediction, confidence, lexical overlap, mismatch warning, missing/unmatched terms, explanation, limitations | DONE | `RelationResult` + `MismatchWarning` schemas (`matched_terms`, `missing_terms`, `matched_digits`, `missing_digits`); `frontend/src/pages/Result.jsx`; `frontend/src/pages/Limitations.jsx` |
| "Relatedness does not prove truth" | DONE | `frontend/src/components/ui.jsx:346` — "Relatedness never proves factual truth." |

## §4 — Dataset requirements — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| BanglaFakeNews2025 v3, DOI, CC BY 4.0, 4,000 → 3,987, 22 domains, 43 sources | DONE | `docs/DATASET_AUDIT.md`; `ml/reports/dataset_audit.json`; `data/raw/*.xlsx` (SHA-256 recorded) |
| `docs/DATASET_AUDIT.md` | DONE | Exists, with file hashes, label reconciliation, duplicates, relation/F-Type coverage |
| `docs/DATA_DICTIONARY.md` | MISSING | No such file; column semantics only inside `docs/DATASET_AUDIT.md` and `backend/app/services/sample_loader.py` |
| `docs/DATASET_LIMITATIONS.md` | DONE | Exists |
| Real data only; no invented records/labels; originals never overwritten | DONE | `data/raw/` originals intact with recorded SHA-256; dedup applied to a copy, not the originals (`ml/experiments.py`: `dedup`, `load_dataset`) |
| Reproducible preprocessing; cleaning decisions recorded | DONE | `ml/preprocess.py`; `docs/DATASET_AUDIT.md` (category noise, future-dated row, duplicate stats) |
| No train/test leakage; leakage fields excluded from features | DONE | `tests/test_calibration_and_leakage.py` (per `docs/TEST-REPORT.md`: metadata-column exclusion asserted); `ml/experiments.py`: `splits` |
| CSV and Excel input support | PARTIAL | Excel loading verified (`ml/experiments.py`, `backend/app/services/sample_loader.py` read `.xlsx`); **no CSV dataset loading path was found** — UNVERIFIED |

## §5 — ML architecture — DONE

| Requirement | Status | Evidence |
|---|---|---|
| TF-IDF + LogReg; word TF-IDF; char TF-IDF comparison; Linear SVM; word+char combination | DONE | `ml/experiments.py`: `make_logreg`, `make_svc`, `make_word_char_pipeline`; `ml/features.py`: `make_word_char_pipeline` (word 20,000 + char 15,000) |
| Reference config: word (1,2), max 20,000, LogReg C=3.0, seed 42 | DONE | `ml/features.py`: `ngram_range=(1, 2)`; production metadata `C: 3.0`; seed 42 in reports |
| Calibration with separate data / CV; never fit + evaluate on same samples | DONE | 3-way split train_base 1,913 / cal_fit 638 / cal_val 638, `fit_eval_overlap_count: 0` (`ml/reports/calibration_report.json`: `leakage_audit`) |
| Report ECE, Brier, LogLoss, reliability | DONE | `ml/reports/calibration_report.json` (Platt ECE 0.0181 / Brier 0.0364 / LogLoss 0.1276); `docs/results/CALIBRATION_REPORT.md`; reliability bins in the JSON |
| Raw vs calibrated kept distinguishable | DONE | Separate artifacts `fake_real_raw_logreg.joblib` (v2, calib none) vs `fake_real_production.joblib` (v3-sigmoid); `model_calibration_method` in API responses |
| Relation: headline TF-IDF 8k, content 16k, 6 pairwise features, balanced LogReg C=2.0 | DONE | `ml/features.py:315` (`make_separate_hc_pipeline`, 8,000/16,000), `make_paired_relation_features`; relation metadata `C: 2.0`, `model_version: relation-paired-v2` |
| Lexical-overlap baseline comparison | DONE | `ml/reports/headline_matching_analysis.json`; `docs/results/HEADLINE_MATCHING_ANALYSIS.md` |

## §6 — Model evaluation & research validity — DONE (with two number notes)

| Requirement | Status | Evidence |
|---|---|---|
| Random stratified, near-duplicate-grouped, time-based, source-grouped, StratifiedGroupKFold, Leave-One-Publisher-Out, within-Fake, synthetic swapping | DONE | `ml/reports/fake_real_evaluation.json` (4 splits + `publisher_generalization`: GroupKFold(5), StratifiedGroupKFold(5), LOGO, pooled OOF); `relation_evaluation.json` (`within_fake_independent_eval`); `synthetic_stress_report.json` |
| Accuracy, balanced accuracy, precision, recall, Macro-F1, per-class F1, confusion matrix, 95% CI | DONE | Present per model/split in the evaluation JSONs (e.g. `accuracy_ci_95`, `per_class`, `confusion_matrix`) |
| Brier, ECE, LogLoss, reliability diagram | DONE | `calibration_report.json` (+ `reliability_bins`); `docs/figures/calibration_reliability.png` |
| Training time / inference latency / memory | PARTIAL | `latency_ms_per_article` recorded in evaluation JSONs; training time and memory usage not found as reported fields — UNVERIFIED |
| Human-verified external evaluation | MISSING | No such dataset or report in the tree |
| Reference numbers | PARTIAL | Verified: calibrated random 95.24%, ECE 0.0181, Brier 0.0364; relation random 98.62% / Macro-F1 97.04% / bal. acc. 97.23%; within-Fake 94.99% / 96.28% / 93.92%. **Note:** the prompt's "Raw random accuracy: 95.11%" matches the *tuned* LogReg (0.9511); the *raw* LogReg is 0.9461 (`calibration_report.json`). "Time-calibrated accuracy 98.45%" verified (`platt_sigmoid` time_test 0.9845). |
| Honest reporting of poor results | DONE | Source-grouped 29.17%, LOGO pooled OOF 50.01% published in README, Methodology page, and `docs/MODEL_EVALUATION.md` |

## §7 — Generalization & bias analysis — DONE

| Requirement | Status | Evidence |
|---|---|---|
| Publisher-label association measured | DONE | `docs/results/SOURCE_GENERALIZATION.md`, `RELATION_CONFOUNDING_ANALYSIS.md`; Cramér's V 0.9862 (domain) / 0.7553 (source) |
| Article-length bias measured | DONE | `ml/reports/length_bias_evaluation.json` (length-only diagnostic 82.96% random); `docs/results/LENGTH_BIAS_ANALYSIS.md` |
| Random vs grouped comparison; per-publisher results | DONE | `fake_real_evaluation.json`: `publisher_generalization` (LOGO per-publisher: Facebook Page fold 0.0231, Earki.com fold 0.0019); `docs/results/publisher_distribution.csv` |
| Why accuracy misleads; what extra data is needed | DONE | `docs/MODEL_EVALUATION.md`, `docs/PROJECT_LIMITATIONS.md`, `docs/DATASET_LIMITATIONS.md` |
| Poor results not hidden | DONE | Grouped/LOGO numbers shown on the Methodology and Limitations pages, not only in reports |

## §8 — Uncertainty & responsible prediction — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| Uncertainty conditions (conf < 0.55, < 25 words, OOV > 0.50, non-Bangla dominance) | DONE | `ml/explain.py`: `assess_uncertainty`; `calibration_thresholds.json` (`confidence_threshold: 0.55`, `oov_threshold: 0.5`, `short_input_words: 25`) |
| Statuses (Normal / Low Confidence / Insufficient Text / High OOV / Language Mismatch) | DONE | `Uncertainty.prediction_statuses`; `ml/explain.py` |
| Uncertain result never converted into a confirmed label | DONE | Statuses are separate fields; `display_label` stays "সম্ভাব্য…" (likely) wording |
| Confidence ≠ accuracy/precision/recall; no misleading caps | PARTIAL | **A display cap exists:** `frontend/src/components/ui.jsx:107` returns `'99.9%'` for pct ≥ 99.9, bar capped at 99.5 (line 114). It is explicitly labeled — "Model confidence (capped at 99.9%)" (line 124) with an explanatory note (line 204) — and the raw score remains available via the API. The cap is disclosed, but it is still an artificial cap, which §8 says to avoid. |

## §9 — Explainable AI — DONE

| Requirement | Status | Evidence |
|---|---|---|
| Coefficient-based influential words, positive/negative contributions | DONE | `ml/explain.py`: `explain_prediction` (top_features with contribution + direction) |
| Bilingual explanation summaries | DONE | `build_bilingual_explanation_summary` (`ml/explain.py:362`); `explanation_summary_en/bn` in API |
| "Feature importance is not factual evidence" | DONE | `frontend/src/i18n.jsx`: `result.explanationNote`; `frontend/src/pages/Result.jsx:140` |
| Reproducible explanation calculations | DONE | Deterministic coefficient attribution from the saved artifact; `ml/explain.py` |

## §10 — Backend architecture — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| Python + FastAPI, modular (config, dataset access, model loading, prediction, relation, explainability, validation, history, routes, DB models, error handling) | DONE | `backend/app/` — `config.py`, `services/predictor.py`, `services/history.py`, `services/sample_loader.py`, `api/routes.py`, `schemas.py`, `models.py`, `db.py`, `main.py` |
| Suggested layout `backend/app/{api,core,services,database,schemas,models}` | PARTIAL | `api/`, `services/` exist; **no `core/` or `database/` subfolders** (DB code lives in `db.py` + `models.py` at app level; `schemas/` is a single `schemas.py` file) |
| Endpoints: health, Fake/Real, relation, combined, metrics, samples, history, history details | PARTIAL | Health, combined `/analyze`, metrics, samples, history (+details, delete, statistics) exist. **No separate relation-only endpoint** — relation is only inside `/analyze`. No standalone Fake/Real-only endpoint either (combined only). |
| Consistent schemas; no secrets/paths/private content in errors | DONE | Pydantic schemas throughout; generic 500 handler (`backend/app/main.py`); no hardcoded secrets found in a code scan |

## §11 — Database & history — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| SQLite local demo | DONE | `backend/app/db.py` (SQLite via SQLAlchemy); `backend/data/app.db` default |
| Store headline, content, Fake/Real result, model version, score, relation result, relation model version, uncertainty status, explanation data, timestamp | PARTIAL | Stored: headline, content, prediction, display_label, model_score, prob_real/fake, model_version, relation_prediction/display/score, created_at (`backend/app/models.py`). **Not stored: uncertainty status, explanation data, `relation_model_version`.** |
| **Keep headline and content separate; do not concatenate** | PARTIAL | **Schema is separate** (`headline` String(500), `content` Text), **but the value stored in `content` is concatenated**: `backend/app/api/routes.py` — `content = " ".join(part for part in [payload.headline, payload.content] if part)`. The stored `content` therefore duplicates the headline. Direct violation of the §11 rule as written. |
| Save / list / view / delete (with safeguards) | DONE | `backend/app/services/history.py` (save, list, get, delete-one, delete-all); `DELETE /history/{id}` 204, `DELETE /history` returns count |
| Reopened record preserves prediction-time info; no fabricated explanations for old records | DONE | `GET /history/{id}` returns only stored fields; no explanation is synthesized for old records (none is stored) |
| Safe init, non-destructive migrations | DONE | `init_db` + ALTER TABLE migration adding relation columns only if missing (`backend/app/db.py`) |

## §12 — Frontend architecture — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| React + Vite + React Router + Tailwind | DONE | `frontend/package.json` (react 19, vite 8, tailwindcss 4, react-router-dom 7) |
| Pages: Dashboard, News Detection, Headline–Content Analysis, Combined Analysis, Prediction History, Result Details, Methodology, Limitations, About Project, Settings | PARTIAL | Present: Dashboard, Analyzer (news detection, combined), History, Result Details (`/result/:id`), Methodology, Limitations, About. **Missing: Settings page** (no `/settings` route in `frontend/src/App.jsx`). **No separate Headline–Content Analysis page** (relation is shown inside Analyzer/Result). |
| Only features that are actually implemented | DONE | Every page reads live API data (`frontend/src/api/client.js`); About page explicitly refuses to hardcode model status (`frontend/src/pages/About.jsx` header comment) |

## §13 — Professional UI/UX — DONE

| Requirement | Status | Evidence |
|---|---|---|
| Modern, minimal, professional, readable, consistent, accessible, responsive | DONE | Tailwind design system (`frontend/src/index.css` components: `.card`, `.btn-primary`, `.input-field`); `Layout.jsx` (sticky header, max-w-6xl); `aria-label`s on nav/button; `prefers-reduced-motion` respected |
| Dashboard explains purpose and guides to analysis | DONE | `frontend/src/pages/Home.jsx`, `Dashboard.jsx` (live stats + recent analyses + CTA) |
| Clear headline/content fields; clear result presentation | DONE | `frontend/src/pages/Analyzer.jsx`, `Result.jsx` |
| Loading / success / empty / error states; no fake analytics | DONE | Loading spinners (`App.jsx` Suspense), empty states (`analyzer.sampleEmpty`, History), error banners (backend-down state in `About.jsx`, `Result.jsx`); stats from real `/api/statistics` |

## §14 — Dark mode & light mode — MISSING

| Requirement | Status | Evidence |
|---|---|---|
| Light + dark mode, app-wide switcher | MISSING | **0 occurrences of `dark:` in `frontend/src`**; no toggle in `frontend/src/components/Layout.jsx`; `index.css` is light-only (`bg-slate-50`, white surfaces, `text-slate-900`) |
| Persist preference; respect OS preference; no theme flash on load | MISSING | No theme state, no `localStorage` theme key, no `prefers-color-scheme` handling in app code (only the Vite logo SVG contains a `prefers-color-scheme` rule) |
| Consistent contrast across dashboard, forms, cards, tables, nav, modals, alerts, history, about, methodology, footer | MISSING | Nothing to evaluate — no dark styles exist |

## §15 — Bangla/English switcher — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| Bangla + English; centralized dictionaries; persistent preference | DONE | `frontend/src/i18n.jsx` (`STRINGS` bn/en, `localStorage` key `bng-lang`, default `bn`); toggle button in `Layout.jsx` |
| Complete Bangla interface; no partial untranslated UI | PARTIAL | Dictionary covers nav/Home/Analyzer/Result/footer only. `Methodology.jsx` 2 `t()` calls, `Dashboard.jsx` 3, `About.jsx` 2, `History.jsx` 1, `Limitations.jsx` 0, `References.jsx` 0 — those pages are overwhelmingly hardcoded English in both modes. |
| **Page titles and section headings remain in English in both modes** | PARTIAL (violated) | Nav labels and several headings **do translate**: `nav.analyzer` → "বিশ্লেষক", `analyzer.title` → "সংবাদ বিশ্লেষক", `result.*` headings via `t()` (`frontend/src/i18n.jsx`, `frontend/src/components/Layout.jsx`, `frontend/src/pages/Result.jsx:140,149,160`). Headings in Methodology/Limitations/About/References are hardcoded English, so the policy holds there only incidentally. |
| Original news content never translated/rewritten | DONE | Sample loader returns original headline/content verbatim (`backend/app/services/sample_loader.py:292-293`); Result page renders stored values as-is; language switch only swaps `t()` strings |

## §16 — Sample news — DONE

| Requirement | Status | Evidence |
|---|---|---|
| Real dataset records; Fake and Real; original headline/content; marked as dataset examples; no invented samples | DONE | `backend/app/services/sample_loader.py` (loads the two original `.xlsx` files, preserves all 10 columns, returns `ground_truth_label`/`ground_truth_value`); `frontend/src/i18n.jsx`: `analyzer.sampleDemoTitle` — "Automatic Dataset Sample Loader (Fake ↔ Real)"; `tests/test_sample_loader.py` 4/4 |

## §17 — Project branding — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| "BanglaNewsGuard" + "A Machine Learning-Based Bangla Fake News Detection System." | DONE | Header (`Layout.jsx`); `README.md`; About page subtitle |
| "Designed & Developed by Md. Rafiul Karim." | MISSING | Not in UI code |
| "© 2026 Md. Rafiul Karim. All rights reserved." | MISSING | Not in UI code |
| "Version v1.0." | MISSING | UI shows no version; backend reports 0.2.0; README reports 0.2.0-upgrade |
| "Academic Project: Daffodil International University, CSE FYDP." | PARTIAL | In docs (`docs/final-defense/*` cover page) and README; not shown in the UI |
| Dataset and library attribution preserved | DONE | `frontend/src/pages/References.jsx:74-78` (BanglaFakeNews2025 v3, CC BY 4.0, DOI); `docs/DATASET_AUDIT.md` |
| `branding.json` | MISSING | No such file in the tree |

## §18 — Security & privacy (local FYDP) — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| Input validation, ORM/safe SQL, safe file handling, safe errors, no hardcoded secrets, restricted CORS, request limits, safe history ops | DONE | Pydantic validation (`schemas.py`); SQLAlchemy ORM (`models.py`); restricted CORS allow-list + `allow_credentials=False` (`main.py`); 30/min analyze rate limit (`main.py`: `AnalyzeRateLimitMiddleware`); generic 500 handler; code scan found no hardcoded secrets |
| No enterprise auth / Redis / Postgres / cloud multi-user | DONE | None of these exist (SQLite only, single-process) |
| `SECURITY_AND_PRIVACY.md` | MISSING | No such doc (security posture is described only in README backend section and `docs/API_DOCUMENTATION.md`) |

## §19 — Windows 11 & hardware — DONE

| Requirement | Status | Evidence |
|---|---|---|
| Intel i5-1240P / 8 GB RAM / integrated graphics / SSD / Windows 11 | DONE | Target machine per `ml/requirements.txt` header ("Windows 11, 8 GB RAM"); TEST-REPORT.md environment: Windows 11, 7.68 GB RAM, Intel CPU |
| CPU inference, no mandatory CUDA, no large model deps | DONE | scikit-learn pipelines only; no torch/CUDA dependency anywhere in requirements |
| Simple local startup; PowerShell scripts; clear install docs | DONE | `start.bat` (double-click), `scripts/run-backend.bat/.ps1`, `run-frontend.bat/.ps1`, `scripts/cli.mjs` (`setup`/`dev`/`test`/`integration`); `docs/INSTALLATION_GUIDE.md`, `docs/USER_MANUAL.md`, `docs/TROUBLESHOOTING.md` |
| Usable offline after install | DONE | All inference local; no network calls in the app path (Vercel is optional, not required) |
| Transformer experiments optional on Colab | DONE | `ml/colab_banglabert_experiment.py` (Colab T4 script); no GPU required locally |

## §20 — Optional advanced NLP experiments — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| BanglaBERT / multilingual transformers / semantic embeddings as separate experiments | PARTIAL | `ml/colab_banglabert_experiment.py` exists (BanglaBERT / xlm-roberta-base, Colab T4); **no results file exists** in `ml/reports/` and no local transformer code — UNVERIFIED whether it was ever run |
| Compare vs TF-IDF baseline (accuracy, Macro-F1, grouped, time-based, mismatch, latency, memory) | MISSING | No comparison exists in the tree |
| CPU production model kept unless evaluation justifies replacement | DONE | Production remains TF-IDF + LogReg (`fake-real-v3-sigmoid`); LSA benchmark included as a CPU comparison (`logreg_word_char_lsa`: 95.24% random / 92.40% time-based) |

## §21 — Testing & reproducibility — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| Backend tests (preprocessing, loading, prediction, calibration, API, DB, history) | DONE | `backend/tests/test_api.py` (14), `tests/test_ml_pipeline.py` (9), `tests/test_calibration_and_leakage.py` (5), `tests/test_explainability.py` (6), `tests/test_relation_stress.py` (2), `tests/test_sample_loader.py` (4), `tests/test_ultimate_verification.py` (7) — **47 pytest functions counted in the files** |
| Frontend tests (components, validation, language switch, theme persistence, result rendering, navigation) | MISSING | **No frontend test files and no test framework**: no `*.test.*`/`*.spec.*` under `frontend/`, no vitest/jest/testing-library dependency |
| Integration (full Fake/Real + relation + combined + history save/reload + version reporting + errors) | DONE | `tests/integration_live.py` + `scripts/run_integration_tests.py` (44 claimed: 14 no-model + 30 real-model) |
| Bangla/English/short/long/empty/missing-headline/invalid inputs | DONE | Covered in `test_api.py` and `test_explainability.py` per `docs/TEST-REPORT.md` (422 bounds, headline-only, content-only, short-input flags) |
| Actual execution results reported; never claim success without running | PARTIAL | `TEST-REPORT.md` claims 118 passed (47 + 44 + 27). **The 27 Playwright E2E tests are UNVERIFIED — no Playwright files, config, or dependency exist in the tree**, so that part of the claim cannot be reproduced from the repo. The 47 pytest functions were counted in the files but not executed in this audit. Also `scripts/cli.mjs` `test` runs only 6 of the 7 pytest files (it omits `tests/test_calibration_and_leakage.py`), so `npm test` executes 42 pytest tests, not 47. |

## §22 — Dependency & version management — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| Reproducible pins; lockfiles; no blind upgrades | DONE | Exact pins in `ml/requirements.txt`, `backend/requirements.txt`, root `requirements.txt`; `frontend/package-lock.json` (lockfileVersion 3) |
| FastAPI/Starlette/scikit-learn/SciPy/NumPy/joblib compatibility verified; serialized-model compatibility preserved | DONE | scikit-learn 1.5.2 matches artifact metadata (`scikit_learn_version` in metadata); artifacts verified by SHA-256 + round-trip in `tests/test_ultimate_verification.py` (per TEST-REPORT.md) |
| Frontend dependencies pinned | PARTIAL | `frontend/package.json` uses caret ranges (`^19.3.1`, `^8.4.0`, …), not exact pins; the lockfile is the only reproducibility anchor |
| Documented selected versions | DONE | Requirements headers + `docs/INSTALLATION_GUIDE.md` + `README.md` |

## §23 — Project directory structure — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| `backend/app/{api,core,services,database,schemas,models}` | PARTIAL | `api/`, `services/` exist; no `core/` or `database/`; `schemas.py`/`models.py` are files, not folders |
| `frontend/src/{components,pages,hooks,services,i18n,styles}` | PARTIAL | `components/`, `pages/`, `api/` (services), `i18n.jsx` + `i18nContext.js` exist; **no `hooks/` or `styles/` folders** (styles live in `index.css`) |
| `ml/{data,experiments,evaluation,artifacts,reports,scripts}` | PARTIAL | `artifacts/`, `reports/` exist; `data/`, `experiments/`, `evaluation/`, `scripts/` do not — ML code is flat `.py` files in `ml/` |
| `data/{raw,processed,annotations}` | PARTIAL | `data/raw/`, `data/annotations/` exist; **no `data/processed/`** (`.gitignore` mentions it, but the folder is absent) |
| `docs/{architecture,research,methodology,evaluation,limitations,thesis,defense}` | MISSING | None of these subfolders exist. Docs are flat in `docs/` plus `docs/title-defense/`, `docs/final-defense/`, `docs/results/`, `docs/figures/`, `docs/screenshots/` |
| `scripts/`, `audit-output/`, `README.md`, `requirements.txt`, `package.json`, `branding.json`, `.gitignore` | PARTIAL | `scripts/`, `README.md`, `requirements.txt`, `package.json`, `.gitignore` exist. **No `audit-output/` folder and no `branding.json`.** |

## §24 — Academic documentation — PARTIAL

Present: `README.md`, `DATASET_AUDIT.md`, `DATA_DICTIONARY.md` — **MISSING**, `ML_METHODOLOGY.md`, `MODEL_EVALUATION.md`, `TEST-REPORT.md` (`TEST_REPORT.md` equivalent; three synced copies: root, `docs/`, `docs/results/`), `INSTALLATION_GUIDE.md`, `USER_MANUAL.md`, `API_DOCUMENTATION.md`, `CALIBRATION_REPORT.md` (as `docs/results/CALIBRATION_REPORT.md` + `ml/reports/calibration_report.json`).

| Doc (prompt §24) | Status | Evidence |
|---|---|---|
| `README.md` | DONE | Exists; **Tests section is stale** ("103 passed" vs current report's 118) |
| `PROJECT_OVERVIEW.md` | MISSING | No such file (`docs/FINAL_PROJECT_COMPLETION_REPORT.md` covers similar ground but is a different document) |
| `PROBLEM_STATEMENT.md` | PARTIAL | Only as `docs/title-defense/PROBLEM_STATEMENT.md` (title-phase version) |
| `OBJECTIVES.md` | PARTIAL | Only as `docs/title-defense/OBJECTIVES_AND_SCOPE.md` |
| `SCOPE_AND_LIMITATIONS.md` | PARTIAL | Split across `docs/PROJECT_LIMITATIONS.md` + `docs/DATASET_LIMITATIONS.md` (title-defense has `OBJECTIVES_AND_SCOPE.md`) |
| `DATASET_AUDIT.md` | DONE | `docs/DATASET_AUDIT.md` |
| `DATA_DICTIONARY.md` | MISSING | No such file |
| `ML_METHODOLOGY.md` | DONE | `docs/ML_METHODOLOGY.md` |
| `SYSTEM_ARCHITECTURE.md` | PARTIAL | Only as `docs/title-defense/SYSTEM_ARCHITECTURE.md` (title-phase design, not the current implementation) |
| `DATABASE_DESIGN.md` | PARTIAL | Only as `docs/title-defense/DATABASE_ERD.md` (ERD only, title-phase) |
| `API_DOCUMENTATION.md` | DONE | `docs/API_DOCUMENTATION.md` |
| `MODEL_EVALUATION.md` | DONE | `docs/MODEL_EVALUATION.md` |
| `CALIBRATION_REPORT.md` | DONE | `docs/results/CALIBRATION_REPORT.md` |
| `ERROR_ANALYSIS.md` | PARTIAL | No standalone doc; error analysis lives inside `ml/reports/fake_real_evaluation.json` (`error_analysis`) and the Methodology page |
| `SECURITY_AND_PRIVACY.md` | MISSING | No such file |
| `TEST_REPORT.md` | DONE | `TEST-REPORT.md` (root + `docs/` + `docs/results/`) |
| `INSTALLATION_GUIDE.md` | DONE | `docs/INSTALLATION_GUIDE.md` |
| `USER_MANUAL.md` | DONE | `docs/USER_MANUAL.md` |
| `FUTURE_WORK.md` | MISSING | No such file (future work appears only inside Ch. 9 of `docs/final-defense/FINAL_PROJECT_REPORT.md`) |
| Thesis chapters 1–7 (Intro, Lit Review, Dataset & Methodology, System Design, Results, Limitations/Future Work, Conclusion) | PARTIAL | `docs/final-defense/FINAL_PROJECT_REPORT.md` exists but has **9 chapters in a different order**: Ch.1 Introduction, Ch.2 Literature Review, Ch.3 Requirements Analysis, Ch.4 System Design and Architecture, Ch.5 Dataset and Methodology, Ch.6 Implementation, Ch.7 Experimental Results and Discussion, Ch.8 Testing and Validation, Ch.9 Conclusion and Future Work. Content is present; the structure does not match the prompt's 7-chapter outline. No DIU template file exists in the tree — template compliance is UNVERIFIED. |

## §25 — Architecture diagrams — PARTIAL

| Requirement | Status | Evidence |
|---|---|---|
| Overall system architecture, frontend–backend, Fake/Real pipeline, relation pipeline, DB ERD, prediction workflow, training/evaluation workflow (Mermaid/editable, consistent with implementation) | PARTIAL | Mermaid diagrams exist in `docs/title-defense/SYSTEM_ARCHITECTURE.md`, `DATABASE_ERD.md`, `SEQUENCE_DIAGRAM.md`, `USE_CASE_DIAGRAM.md` and in `docs/final-defense/FINAL_PROJECT_REPORT.md` — all title-phase / report-time designs. **No current-implementation diagrams** exist at root `docs/` level, and there is no standalone diagram for the Fake/Real ML pipeline, the relation pipeline, or the training/evaluation workflow. |

## §26 — Execution strategy (Phases A–L) — DONE (as history)

The phases map to work already completed and published (audit → cleaning → ML → evaluation → backend → frontend → DB/history → explainability → testing → docs → demo prep). Phase H (dark/light theme + Bangla/English UI) is the exception: the i18n half is PARTIAL (§15) and the theme half is MISSING (§14). Phase A for v1.0 is this audit (`docs/REFERENCE_PROJECT_AUDIT.md`).

## §27 — Final acceptance criteria

| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | Frontend starts successfully | DONE | `vite build` clean per TEST-REPORT.md; `start.bat` / `npm run dev` (UNVERIFIED — not run in this audit) |
| 2 | Backend starts successfully | DONE | `uvicorn backend.app.main:app` (UNVERIFIED — not run in this audit) |
| 3 | Database works | DONE | SQLite + migrations (`backend/app/db.py`); history CRUD tested per TEST-REPORT.md |
| 4 | Fake/Real analysis works with actual trained models | DONE | Production artifact `fake-real-v3-sigmoid` loaded at startup (`backend/app/services/predictor.py`) |
| 5 | Relation analysis works | DONE | `relation-paired-v2` + triage (`ml/predict_v2.py`) |
| 6 | Explanations available where supported | DONE | Coefficient explanations + bilingual summaries |
| 7 | Uncertainty warnings work | DONE | `assess_uncertainty` + statuses |
| 8 | History can be saved and retrieved | DONE | Save/list/get/delete/clear endpoints + UI |
| 9 | Dark/Light Mode works | MISSING | §14 — no dark mode exists |
| 10 | Bangla/English switching works | PARTIAL | Switcher works and persists, but coverage is incomplete (§15) |
| 11 | Page titles remain English | PARTIAL (violated) | Titles translate in Bangla mode (§15) |
| 12 | Original news headlines remain unchanged | DONE | Sample loader + Result rendering preserve originals verbatim |
| 13 | Works on Windows 11 | DONE | Target platform per requirements + TEST-REPORT.md environment (UNVERIFIED — not run in this audit) |
| 14 | Automated tests executed | PARTIAL | 47 pytest + 44 integration claimed; **Playwright 27 claimed but no suite exists in the tree (UNVERIFIED)**; no frontend tests |
| 15 | Documentation reflects actual implementation | PARTIAL | Mostly yes, except: README Tests section stale (103 vs 118); Playwright claim unreproducible; `DOCUMENTATION.md` v0.1.0 superseded |
| 16 | Metrics reproducible or explicitly marked unavailable | DONE | Reports + artifacts + seed 42 + SHA-256 verification; limits honestly stated |
| 17 | Known limitations documented honestly | DONE | Source-grouped 29.17%, LOGO 50.01%, length bias, satire concentration — in README, Methodology, Limitations pages and docs |

## §28 — Final handover — PARTIAL

| Item | Status |
|---|---|
| Complete source code / project directory | DONE |
| Working frontend / backend | DONE (per TEST-REPORT.md; UNVERIFIED in this audit — not run) |
| ML training & evaluation scripts | DONE (`ml/experiments.py`, `ml/train.py`, `ml/audit_dataset.py`, `ml/generate_charts.py`) |
| Model artifacts from the real dataset + metadata | DONE (8 artifacts + metadata) |
| Dataset audit reports | DONE |
| Evaluation results | DONE |
| Test reports | PARTIAL (Playwright portion unverifiable) |
| Architecture diagrams | PARTIAL (§25) |
| Thesis documentation | PARTIAL (9-chapter report exists; 7-chapter mapping + template compliance outstanding) |
| Windows 11 installation guide | DONE (`docs/INSTALLATION_GUIDE.md` + `start.bat`) |
| PowerShell startup scripts | DONE (`scripts/run-backend.ps1`, `run-frontend.ps1`) |
| Final project limitations report | DONE (`docs/PROJECT_LIMITATIONS.md`, `docs/DATASET_LIMITATIONS.md`) |
| Final-defense preparation material | DONE (`docs/final-defense/` incl. presentation, Q&A, demo script, speaker notes) |
| Summary (features, stack, dataset, models, metrics, tests, limitations, run steps) | PARTIAL — exists across README + `docs/FINAL_PROJECT_COMPLETION_REPORT.md`, but no single current v1.0 handover summary exists yet |

---

## Top 10 gaps (priority order — also reported to the parent agent)

1. **Dark/light mode entirely absent (§14, criterion 9)** — no `dark:` styles, no toggle, no persistence. Largest single missing feature; blocks acceptance criterion 9 outright.
2. **History stores concatenated headline+content (§11)** — `routes.py` joins headline and content into the `content` column despite separate DB columns. Direct violation of a stated rule; also blocks storing uncertainty/explanation/`relation_model_version` (columns don't exist).
3. **Playwright E2E claim is unreproducible (§21)** — TEST-REPORT.md claims 27/27 but no Playwright files, config, or dependency exist in the tree. Either create the suite or correct the report; the current state is a thesis-integrity risk.
4. **No frontend tests at all (§21)** — no framework, no component/language/theme/result tests.
5. **v1.0 identity missing (§2, §17)** — version strings say 0.2.0 / 0.2.0-upgrade (frontend `0.0.0`); no developer credit or copyright line in the UI; no `branding.json`.
6. **English-title policy violated + incomplete Bangla coverage (§15, criterion 11)** — nav labels and Analyzer/Result headings translate in Bangla mode; Methodology/Limitations/References/Dashboard/History/About are mostly hardcoded English (0–3 `t()` calls each).
7. **No Settings page; no standalone relation endpoint (§12, §10)** — routes and pages promised by the prompt that don't exist.
8. **Missing root docs (§24)** — `DATA_DICTIONARY.md`, `PROJECT_OVERVIEW.md`, `OBJECTIVES.md`, `SCOPE_AND_LIMITATIONS.md`, `SYSTEM_ARCHITECTURE.md`, `DATABASE_DESIGN.md`, `ERROR_ANALYSIS.md`, `SECURITY_AND_PRIVACY.md`, `FUTURE_WORK.md`; stale README test total (103 vs 118).
9. **No current-implementation architecture diagrams (§25)** — only title-phase Mermaid diagrams; no ML-pipeline / prediction-workflow / training-workflow diagrams for the shipped code.
10. **Thesis chapter mapping + template compliance (§24)** — the final report has 9 chapters in a different order than the prompt's 7-chapter outline, and no DIU template file exists in the tree to verify against.

---

## v1.0 gap-closure status (2026-12-03, coordinator verification)

Worked in five tracks against this audit; verified by the coordinator with real runs where noted. Nothing was pushed to GitHub.

- **Gap 1 — Dark/light mode (§14): CLOSED.** Class-based dark mode across the app (toggle, `localStorage` `bng-theme`, OS fallback, no-flash script); `npm run build` passes and the built CSS contains dark rules.
- **Gap 2 — History concatenation (§11): CLOSED.** API and MCP server now store headline and content separately; 6 new columns (uncertainty, explanation summaries/data, `relation_model_version`) with a non-destructive migration; old NULL-column records read back fine. Verified by new pytest file (11 tests) and a coordinator MCP smoke check that read the stored row back from SQLite.
- **Gap 3 — Playwright claim (§21): PARTIALLY CLOSED.** A real suite now exists (`tests/e2e/`, 8 tests) and the unverified `27 / 27` claim is withdrawn from all TEST-REPORT.md copies and README — but **0 Playwright tests have been executed** (no Chromium in the verification environment; browser install approval timed out). Do not claim an E2E result until `cd tests/e2e && npm test` is actually run.
- **Gap 4 — No frontend tests (§21): CLOSED.** Vitest suite added; **32 / 32 passed** (4 files), re-run by the coordinator.
- **Gap 5 — v1.0 identity (§2, §17): CLOSED.** Version `1.0.0` in root + frontend `package.json`, backend `main.py`, README, and `branding.json` (new); developer credit, copyright, and version now shown in the UI footer and About page.
- **Gap 6 — English-title policy + Bangla coverage (§15): CLOSED with one scope note.** Titles/headings frozen to English in both modes; supporting text translated via the centralized dictionary (~90 new keys). Scope note: Methodology metric tables and three relation callout boxes remain English (model names / code tokens / numbers).
- **Gap 7 — Settings page + relation endpoint (§12, §10): CLOSED.** Settings page (`/settings`, theme + language + live model status) and standalone `POST /api/relation` (same validation as `/api/analyze`), both tested.
- **Gap 8 — Missing root docs (§24): CLOSED.** All nine docs written from the actual implementation; README Tests section updated to verified totals (135 passed).
- **Gap 9 — Current-implementation diagrams (§25): CLOSED.** Seven Mermaid diagrams in `docs/SYSTEM_ARCHITECTURE.md` for the shipped code.
- **Gap 10 — Thesis chapter mapping (§24): CLOSED as a mapping note.** `docs/THESIS_CHAPTER_MAPPING.md` maps the prompt's 7 chapters to the report's real 9 chapters; template compliance remains **unverified** (no DIU template in the tree).

Environment caveat (verified by the coordinator): the pytest `58 / 58` result requires the pinned scikit-learn 1.5.2. The development venv currently has 1.9.1, under which one calibration test fails (`57 passed, 1 failed`); recorded in `docs/TEST-REPORT.md` §1.
