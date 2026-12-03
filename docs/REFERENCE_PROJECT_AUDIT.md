# BanglaNewsGuard — Reference Project Audit (`docs/REFERENCE_PROJECT_AUDIT.md`)

**Audit date:** 2026-12-03
**Audited tree:** `~/workspace/banglanewsguard-v020` (the published v0.2.0-upgrade tree)
**Git state at audit time:** `main` — `eeb94c7` (v0.2.0) → `2d28c2c` (v0.2.0-upgrade, tag `v0.2.0-upgrade`)
**Method:** read-only file inspection (source, reports, docs). No code was executed, no tests were run, no files were modified except this audit and `docs/V1_GAP_ANALYSIS.md`.
**Scope:** 216 files (excluding `.git`, `node_modules`, `.venv`, `frontend/dist`, `__pycache__`).

This audit answers master-prompt §1: what exists, what the numbers are, what is missing, and what can be reused for the v1.0 build. Every number below is quoted from a file in the tree; anything not verified from a file is marked **UNVERIFIED**.

---

## 1. Existing implementation (at a glance)

| Layer | Implementation | Evidence |
|---|---|---|
| Backend | FastAPI (`backend/app/`), SQLAlchemy + SQLite, in-memory rate limit (30 analyze/min/IP), restricted CORS, generic error handler | `backend/app/main.py`, `backend/app/api/routes.py` |
| ML | scikit-learn pipelines in `ml/` (TF-IDF + LogReg / LinearSVC, Platt calibration, LSA, paired relation model) | `ml/experiments.py`, `ml/features.py`, `ml/predict_v2.py`, `ml/explain.py` |
| Frontend | React 19 + Vite 8 + Tailwind v4 + React Router 7, 9 pages + 404 | `frontend/src/App.jsx`, `frontend/package.json` |
| Database | SQLite, single table `analyses`, SQLAlchemy ORM, non-destructive migration for relation columns | `backend/app/models.py`, `backend/app/db.py` |
| History | Save / list / get / delete-one / delete-all / statistics | `backend/app/services/history.py` |
| Samples | Alternating non-repeating Fake ↔ Real sampler from the original datasets | `backend/app/services/sample_loader.py` |
| MCP | FastMCP server (`mcp_server.py` + `mcp/`): `analyze_news`, `get_model_metrics`, `get_health`, `get_history`, `get_statistics`; one-click Windows setup (`setup_mcp.bat`, `mcp/setup_mcp.py`) | `mcp_server.py`, `mcp/README.md` |
| Deployment | Vercel prepared (`api/index.py`, `vercel.json`) — **not deployed, no live URL** | `README.md` ("Vercel: prepared but not deployed"), `api/index.py` |
| Windows demo | `start.bat` (double-click, creates `.venv`, installs, starts both servers), `scripts/run-backend.bat/.ps1`, `run-frontend.bat/.ps1` | `start.bat`, `scripts/` |

### Backend endpoints (all under `/api`, `backend/app/api/routes.py`)

| Endpoint | Method | Notes |
|---|---|---|
| `/health` | GET | `ok` / `degraded`, model version |
| `/model/metrics` | GET | Full evaluation JSONs (fake_real, relation, length_bias, synthetic_stress, calibration, headline_matching, thresholds, model_selection) |
| `/analyze` | POST → 201 | Combined Fake/Real + relation + explanations + uncertainty; saves to history when `BNG_HISTORY_ENABLED=1` |
| `/history` | GET | Paginated list (excerpt only) |
| `/history/{id}` | GET | Full stored record |
| `/history/{id}` | DELETE → 204 | Delete one |
| `/history` | DELETE | Clear all, returns `{"deleted": n}` |
| `/statistics` | GET | Totals, fake/real counts, average score, last analysis |
| `/samples/status`, `/samples/info` | GET | Dataset pool status |
| `/samples/random` | GET | Random non-repeating sample |
| `/samples/next` | POST | Next alternating sample (client-tracked seen indices) |

There is **no separate relation-only endpoint** — relation analysis is only available inside the combined `/analyze` response. There is no `/settings` or admin endpoint.

### Frontend pages (`frontend/src/App.jsx`)

`/` Home, `/analyze` Analyzer, `/result/:id` Result, `/methodology` Methodology, `/limitations` Limitations, `/references` References, `/dashboard` Dashboard, `/history` History, `/about` About, `*` NotFound. There is **no Settings page**. There is no separate Headline–Content Analysis page and no separate Combined Analysis page — `/analyze` is the combined flow.

---

## 2. Existing features (verified in code)

### Module A — Fake/Real detection
- TF-IDF (word 1–2g) + Logistic Regression, Platt-sigmoid calibrated production model; content-only, word+char, LSA and LinearSVC variants trained for comparison (`ml/experiments.py`: `make_logreg`, `make_svc`, `make_word_char_pipeline`, `make_length_diagnostic`).
- Response carries prediction, display label, model score, `probabilities` (real/fake), model name/version, `model_calibration_method`, `prediction_status` / `prediction_statuses`, bilingual explanation summaries, uncertainty block, disclaimer, `requires_verification: true`, headline echo, `created_at` (`backend/app/schemas.py`: `AnalyzeResponse`; `ml/predict_v2.py`).
- Input validation: headline ≤ 500 chars, content ≤ 20,000 chars, at least one non-empty (422 on empty); missing model → 503, never a fabricated prediction (`backend/app/schemas.py`, `backend/app/api/routes.py`, `backend/app/services/predictor.py`).
- Uncertainty: confidence < 0.55, < 25 words, OOV > 0.50, non-Bangla dominance — statuses "Normal prediction" / "Low Confidence" / "Insufficient Text" / "High OOV" / "Language Mismatch" (`ml/explain.py`: `assess_uncertainty`; `backend/app/schemas.py`: `Uncertainty`).

### Module B — Headline–Content relation
- Separate paired model: headline TF-IDF (8,000) + content TF-IDF (16,000) + 6 pairwise similarity features, balanced LogReg (`ml/features.py`: `make_paired_relation_features`, docstring "6 Pairwise Similarity features"; `make_paired_relation_pipeline`, C default 1.0; production artifact C=2.0 per metadata).
- 3-way user-facing triage — Related / Possibly Unrelated / Insufficient Evidence (`relation_assessment`, `relation_assessment_bn`) — computed by `assess_relation_triage` and **merged into the relation block without overwriting** `relation_model_prediction` (`ml/predict_v2.py:98-101`, `ml/explain.py:283-344`).
- Lexical overlap: `word_overlap`, `stem_overlap`, `char3_overlap`, `bigram_overlap`, `lexical_overlap_score`, `matched_terms`, `missing_terms`, `matched_digits`, `missing_digits` (`ml/features.py`: `compute_lexical_overlap_metrics`).
- Bilingual explanation summaries: `explanation_summary_en`, `explanation_summary_bn` (`ml/predict_v2.py:121-122`).

### Explainability
- Coefficient-based word-level explanations (`top_features` with contribution + direction) for both models (`ml/explain.py`: `explain_prediction`); bilingual summaries; explicit note in the UI that influential words are not factual evidence (`frontend/src/i18n.jsx`: `result.explanationNote`).

### History & samples
- History: SQLite `analyses` table with **separate `headline` (String 500) and `content` (Text) columns** (`backend/app/models.py`). **However**, `/analyze` stores `content = " ".join([headline, content])` — i.e. the `content` column contains headline + content concatenated (`backend/app/api/routes.py`, analyze handler). The master prompt §11 forbids exactly this.
- History does **not** store uncertainty status, explanation data, or `relation_model_version` — no such columns exist in `AnalysisRecord` (`backend/app/models.py`). Reopened records return only the stored fields (no explanation is fabricated for old records).
- Sample loader preserves all 10 dataset columns and ground-truth labels, alternating Fake → Real without repetition (`backend/app/services/sample_loader.py`, `tests/test_sample_loader.py` 4/4).

### UI / i18n / theme
- Bangla-first language switcher, persisted in `localStorage` key `bng-lang` (`frontend/src/i18n.jsx`: `LanguageProvider`). Dictionary covers nav, Home, Analyzer, Result, footer (~60 keys).
- **Coverage is partial:** `Methodology.jsx` has 2 `t()` calls, `Dashboard.jsx` 3, `About.jsx` 2, `History.jsx` 1, `Limitations.jsx` 0, `References.jsx` 0 — those pages are mostly hardcoded English.
- **Page titles translate in Bangla mode** (nav labels `nav.analyzer` → "বিশ্লেষক", `analyzer.title` → "সংবাদ বিশ্লেষক", `result.*` headings via `t()`), which contradicts the master prompt's English-title policy. Headings in Methodology/Limitations/About/References are hardcoded English, so the policy holds there only by accident.
- **No dark mode exists:** 0 occurrences of `dark:` classes in `frontend/src`; no theme toggle, no theme persistence, no `prefers-color-scheme` handling (only `prefers-reduced-motion` in `index.css`). `index.css` is light-only (`bg-slate-50`, white cards).
- **No developer credit / copyright / version in the UI:** no "Designed & Developed by", "© 2026", "v1.0" or "v0.2.0" string exists in `frontend/src`, `backend/app` or `mcp/` code. `About.jsx` shows only the *live* model version from `/api/health`. Credit exists only in docs (`docs/final-defense/*`: "Md. Rafiul Karim, ID 241-15-442, Batch 66"; supervisor Nazia Nuzhat, co-supervisor Chayti Saha, `docs/final-defense/FINAL_PROJECT_REPORT.md`).
- **Confidence display cap:** `frontend/src/components/ui.jsx:107` — `if (pct >= 99.9) return '99.9%'`; bar width capped at 99.5 (line 114); label reads "Model confidence (capped at 99.9%)" (line 124) with an explanatory note (line 204). The cap is disclosed, not hidden; the underlying score remains available via the API.
- Dashboard and Home statistics come from the real `/api/statistics` and `/api/history` endpoints (`frontend/src/pages/Dashboard.jsx:20,57-58`; `frontend/src/api/client.js`). No fake statistics in the client.

---

## 3. Dataset structure

Source: BanglaFakeNews2025 v3, Mendeley Data, DOI `10.17632/c6hf7g5f3t.3`, CC BY 4.0 (`docs/DATASET_AUDIT.md`, `README.md`).

| Item | Value | Evidence |
|---|---|---|
| Files | `data/raw/Bangla_Real_News_Dataset.xlsx` (2,000 rows, 3,506,810 bytes, SHA-256 `e0cc6d5a…`), `data/raw/Bangla_Fake_News_Dataset.xlsx` (2,000 rows, 1,297,305 bytes, SHA-256 `95d6cf37…`) | `docs/DATASET_AUDIT.md` |
| Total / dedup | 4,000 → **3,987** (13 normalized duplicates dropped; 3 exact headline+content dups; 35 high-similarity pairs ≥ 0.90; 3,946 near-dup clusters) | `ml/reports/fake_real_evaluation.json`: `dedup`; `ml/reports/dataset_audit.json` |
| Columns | Article ID, Domain, Date, Category, Headline, Content, Label, Source, Relation, F-Type (10) | `docs/DATASET_AUDIT.md`; `backend/app/services/sample_loader.py` |
| Labels | Label 1 = Real (2,000), Label 0 = Fake (2,000); label matches filename in every row | `docs/DATASET_AUDIT.md` |
| Relation | Related 3,464 / Unrelated 536 in the audit; **all 536 Unrelated are in the Fake file** (Real file is 100% Related) | `docs/DATASET_AUDIT.md` |
| F-Type | Fabricated 1,418; Satire 524; Altered 30; Clickbaits 28; Not Applicable 2,000 (Real) | `docs/DATASET_AUDIT.md` |
| Domains / sources | 22 canonical domains; 43 canonical sources; Domain Cramér's V 0.9862; Source Cramér's V 0.7553 | `ml/reports/fake_real_evaluation.json`: `canonical_domains` (22); `README.md` |
| Length disparity | Median content 250 words (Real) vs 53 words (Fake) | `ml/reports/dataset_audit.json`: `length_note` |
| Anomalies | 1 future-dated row (Article ID 1417, 2026-12-18), kept and flagged; Article IDs restart per file; Category has 24 raw strings (whitespace/tabs/truncation) collapsing to 12 after stripping | `ml/reports/dataset_audit.json` |
| English translations | `data/raw/english/` (Translated_English_*) — **not used in any production model** | `docs/DATASET_AUDIT.md` |
| Leakage fields | Domain, Source, Relation, F-Type excluded from predictive features (test asserts exclusion) | `tests/test_calibration_and_leakage.py` (per `docs/TEST-REPORT.md`) |

**Note on a number mismatch:** the master prompt §4 cites "3,451 Related … in the refitted artifact" while the audit counts 3,464 Related. The difference is 13 — exactly the number of deduplicated rows — so the audit (pre-dedup, 4,000 rows) and the refitted artifact (post-dedup, 3,987 rows) are consistent once dedup is accounted for. No fabrication; the two numbers describe different row counts.

**No `docs/DATA_DICTIONARY.md` exists.** Column semantics are documented only inside `docs/DATASET_AUDIT.md` and the sample-loader code.

---

## 4. Model artifacts (`ml/artifacts/`)

8 `.joblib` files, each with a `.metadata.json` (SHA-256, hyperparameters, train/test counts). All metadata report `training_count = 3189`, `test_count = 798`, seed 42.

| Artifact | `model_version` | Calibration | C | Role |
|---|---|---|---|---|
| `fake_real_production.joblib` (1,816,390 B) | `fake-real-v3-sigmoid` | sigmoid (Platt, cv=5) | 3.0 | **Production Module A** |
| `fake_real_raw_logreg.joblib` (1,173,569 B) | `fake-real-raw-v2` | none | 3.0 | Raw LogReg, preserved for comparison |
| `fake_real_calibrated.joblib` (1,816,390 B) | `fake-real-calibrated-v1` | sigmoid | 3.0 | Earlier calibrated artifact |
| `fake_real_content_only.joblib` | `fake-real-content-only-v1` | — | 1.0 | Ablation |
| `fake_real_svc.joblib` / `fake_real_svm.joblib` | `fake-real-svm-v2` | — | 2.0 | LinearSVC variant (two filenames, same version) |
| `relation.joblib` (2,747,117 B) | `relation-paired-v2` | — | 2.0 | **Production Module B** |
| `headline_consistency.joblib` (2,747,117 B) | `relation-paired-v2` | — | 2.0 | Same model, alternate filename (predictor falls back to it) |

Backend loads `fake_real_production.joblib` + `relation.joblib` at startup, with legacy `model.joblib` fallback (no `model.joblib` exists in the tree). If no model loads, the app starts degraded and `/analyze` returns 503 (`backend/app/services/predictor.py`, `backend/app/main.py`).

---

## 5. Reported metrics (from `ml/reports/`, seed 42)

### Module A — Fake/Real

| Split / model | Accuracy | Macro-F1 | Bal. acc. | n_test | Source |
|---|---|---|---|---|---|
| Random, calibrated production (`platt_sigmoid`) | **0.9524** | 0.9524 | 0.9524 | 798 | `calibration_report.json` + production metadata `evaluation_metrics.random_calibrated_holdout` |
| Random, tuned LogReg (`logreg_reg_tuned`) | 0.9511 | 0.9511 | 0.9511 | 798 | `fake_real_evaluation.json` |
| Random, raw LogReg (`raw_logreg`) | 0.9461 | — | — | 798 | `calibration_report.json` |
| Random, LSA (`logreg_word_char_lsa`) | 0.9524 | 0.9524 | 0.9524 | 798 | `fake_real_evaluation.json` |
| Random, LinearSVC | 0.9561 | 0.9561 | 0.9561 | 798 | `fake_real_evaluation.json` |
| Near-duplicate grouped, tuned LogReg | 0.9649 | 0.9647 | 0.9640 | 797 | `fake_real_evaluation.json` |
| Source-grouped (domain), tuned LogReg | **0.2917** | 0.2292 | 0.4957 | 2,036 | `fake_real_evaluation.json` |
| Time-based, tuned LogReg | 0.8741 | 0.8741 | 0.8849 | 2,447 | `fake_real_evaluation.json` |
| Time-based, LSA | 0.9240 | 0.9239 | 0.9292 | 2,447 | `fake_real_evaluation.json` |
| Time-based, calibrated (`platt_sigmoid`) | **0.9845** | — | — | 2,447 | `calibration_report.json` `time_test` |

Calibration (random holdout, n=798): raw ECE 0.1065 / Brier 0.0525 / LogLoss 0.2094 → Platt sigmoid ECE **0.0181** / Brier 0.0364 / LogLoss 0.1276; isotonic ECE 0.0146; LinearSVC+Platt ECE 0.0135. Time ECE: raw 0.1242 → Platt 0.0161. Calibration used a strictly disjoint 3-way split inside training data (train_base 1,913 / cal_fit 638 / cal_val 638, `fit_eval_overlap_count: 0`, `leakage_audit.leakage_fixed: true`).

Publisher generalization (`fake_real_evaluation.json`: `publisher_generalization`): 22-domain Leave-One-Publisher-Out pooled OOF accuracy **0.5001** (Macro-F1 0.35, n=3,987); Facebook Page fold (n=1,426) accuracy 0.0231; Earki.com fold (n=527) accuracy 0.0019. GroupKFold(5) fold-accuracy mean 0.5194; StratifiedGroupKFold(5) results present in the same report section.

Length-only diagnostic (`length_bias_evaluation.json`): random accuracy **0.8296** (Macro-F1 0.8292, n=798); source-grouped 0.5840; time-based 0.8300. Median lengths and subgroup error rates are in the same file.

**Number check vs the master prompt §6:** the prompt cites "Raw random accuracy: 95.11%". In the reports, 0.9511 is the *tuned* LogReg (`logreg_reg_tuned`); the *raw* (uncalibrated, pre-tuning) LogReg is 0.9461. The prompt's "time-calibrated accuracy: 98.45%" is verified (`platt_sigmoid` time_test 0.9845).

### Module B — Headline–Content relation

| Split / model | Accuracy | Macro-F1 | Bal. acc. | n_test | Source |
|---|---|---|---|---|---|
| Random, `logreg_relation` | **0.9862** | 0.9704 | 0.9723 | 798 | `relation_evaluation.json` |
| Random, LSA-paired | 0.9875 | 0.9732 | 0.9770 | 798 | `relation_evaluation.json` |
| Source-grouped, `logreg_relation` | 0.7146 | 0.4185 | 0.5243 | 2,036 | `relation_evaluation.json` |
| Time-based, `logreg_relation` | 0.9571 | 0.9142 | 0.8903 | 2,447 | `relation_evaluation.json` |
| Within-Fake only | 0.9499 | 0.9392 | 0.9628 | 399 | `relation_evaluation.json`: `within_fake_independent_eval` (95% CI 0.9238–0.9673) |

Error analysis (FP/FN breakdown per split) is inside `fake_real_evaluation.json`: `error_analysis` (random / source-grouped / time-based). Synthetic headline-swapping stress results are in `ml/reports/synthetic_stress_report.json` and `headline_matching_analysis.json`.

### Latency (reported, not re-measured)
Per-article latency figures are recorded inside the evaluation JSONs (e.g. relation within-fake 1.212 ms; calibrated random 0.388 ms). **UNVERIFIED** — not re-measured during this audit.

---

## 6. Dependencies

Pinned (exact `==`) in `ml/requirements.txt` and `backend/requirements.txt`: scikit-learn 1.5.2, pandas 2.2.3, numpy 1.26.4, joblib 1.4.2, openpyxl 3.1.5, matplotlib 3.9.2, pytest 8.3.4, fastapi 0.115.6, uvicorn[standard] 0.34.0, sqlalchemy 2.0.36, httpx 0.28.1. Root `requirements.txt` = serving-only set for Vercel. Frontend (`frontend/package.json`) uses caret ranges, not pins: react 19.3.1, react-dom 19.3.1, react-router-dom 7.18.7, recharts 3.11.3, vite 8.4.0, tailwindcss 4.3.5, oxlint 1.94.0 — with `package-lock.json` (lockfileVersion 3) present. Python declared 3.11/3.12; `.python-version` exists. No `branding.json` exists (master prompt §23 lists one).

---

## 7. Tests (reported, not run)

| Suite | Claimed | Evidence in tree |
|---|---|---|
| pytest (7 files) | 47 / 47 | Function counts verified by inspection: `backend/tests/test_api.py` 14, `tests/test_ml_pipeline.py` 9, `tests/test_explainability.py` 6, `tests/test_calibration_and_leakage.py` 5, `tests/test_sample_loader.py` 4, `tests/test_relation_stress.py` 2, `tests/test_ultimate_verification.py` 7 = **47** |
| Live integration (`scripts/run_integration_tests.py` + `tests/integration_live.py`) | 44 / 44 (14 no-model + 30 real-model) | `tests/integration_live.py` exists (urllib-based, real servers); `scripts/run_integration_tests.py` exists |
| Playwright E2E | 27 / 27 | **UNVERIFIED — no Playwright files, config, or dependency exist anywhere in the tree** (no `*.spec.*`, no `playwright` in any `package.json`, no `playwright.config.*`). The claim appears only in `TEST-REPORT.md` / `docs/TEST-REPORT.md`. It cannot be reproduced from this repo as-is. |
| Lint/build | oxlint 0 warnings/errors; `vite build` clean | `frontend/package.json` scripts; **UNVERIFIED** (not run) |

`TEST-REPORT.md` (root, `docs/`, `docs/results/` — three synced copies) claims **118 passed, 0 failed** (47 + 44 + 27), dated 2026-12-03, Windows 11, Python 3.12.10, pytest 8.3.4.

**Doc inconsistency:** `README.md` ("Tests" section) still says "**Total: 103 passed, 0 failed**" (42 unit + 44 integration + 17 Playwright) — the pre-upgrade counts. It was not updated when the test report moved to 118.

**Minor inconsistency:** `scripts/cli.mjs` `test` subcommand lists 6 pytest files (it does not list `tests/test_calibration_and_leakage.py`), so `npm test` runs 42 pytest tests, not the 47 the report claims for a full `pytest` run.

**No frontend tests exist:** no `*.test.*` / `*.spec.*` files, no vitest/jest/testing-library dependency. Component, language-switch, theme-persistence, and result-rendering tests required by master prompt §21 do not exist.

---

## 8. Documentation inventory

### Root docs
`README.md`, `DOCUMENTATION.md` (v0.1.0, 30 Nov 2026 — README notes it is "pre-dataset era — superseded by the completion report where it conflicts"), `TEST-REPORT.md`, `RELEASE_NOTES_v0.2.0.md`, `RELEASE_NOTES_v0.2.0-upgrade.md`.

### `docs/` (17 files)
`ANNOTATION_WORKFLOW.md`, `API_DOCUMENTATION.md`, `DATASET_AUDIT.md`, `DATASET_LIMITATIONS.md`, `DEPLOYMENT_GUIDE.md`, `FINAL_PROJECT_COMPLETION_REPORT.md`, `INSTALLATION_GUIDE.md`, `ML_METHODOLOGY.md`, `MODEL_EVALUATION.md`, `PROJECT_LIMITATIONS.md`, `REPOSITORY_AUDIT.md`, `TEST-REPORT.md`, `TROUBLESHOOTING.md`, `ULTIMATE_PROJECT_AUDIT.md`, `UPGRADE_AUDIT.md`, `UPGRADE_CHANGELOG.md`, `USER_MANUAL.md`.

### `docs/results/` (10 files)
`BIAS_ANALYSIS.md`, `CALIBRATION_REPORT.md`, `EXPERIMENTS.md`, `HEADLINE_MATCHING_ANALYSIS.md`, `LENGTH_BIAS_ANALYSIS.md`, `MODEL_COMPARISON.md`, `RELATION_CONFOUNDING_ANALYSIS.md`, `SOURCE_GENERALIZATION.md`, `TEST-REPORT.md`, plus CSVs (`experiment_summary.csv`, `publisher_distribution.csv`, `reliability_comparison.csv`).

### `docs/title-defense/` (17 files)
Proposal, problem statement, objectives & scope, preliminary literature review, proposed methodology, requirements specification, system architecture, database ERD, sequence diagram, use-case diagram, test plan, research gap & contribution, references, title-phase evaluation report, defense Q&A, presentation outline + speaker notes, and `.docx`/`.pdf`/`.pptx` title-phase artifacts.

### `docs/final-defense/` (incl. `presentation/`)
`FINAL_PROJECT_REPORT.md` (9 chapters: Ch.1 Introduction, Ch.2 Literature Review, Ch.3 Requirements Analysis, Ch.4 System Design and Architecture, Ch.5 Dataset and Methodology, Ch.6 Implementation, Ch.7 Experimental Results and Discussion, Ch.8 Testing and Validation, Ch.9 Conclusion and Future Work; DIU cover page, Md. Rafiul Karim, ID 241-15-442, Batch 66, supervisor Nazia Nuzhat, co-supervisor Chayti Saha), `FINAL_DEFENSE_QA.md`, `PROJECT_EXPLANATION_IN_BANGLA.md`, presentation outline/slide content/speaker notes/checklist/demo script, `BanglaNewsGuard_Final_Project_Report.docx/.pdf`, `BanglaNewsGuard_Final_Defense_Presentation.pptx/.pdf`.

### Diagrams
Mermaid diagrams exist in `docs/title-defense/SYSTEM_ARCHITECTURE.md`, `DATABASE_ERD.md`, `SEQUENCE_DIAGRAM.md`, `USE_CASE_DIAGRAM.md` and in `docs/final-defense/FINAL_PROJECT_REPORT.md`. They describe the title-phase / final-report design. There are **no** `docs/architecture/`, `docs/research/`, `docs/methodology/`, `docs/evaluation/`, `docs/limitations/`, `docs/thesis/`, or `docs/defense/` folders, and no standalone current-implementation diagrams for the ML pipelines, prediction workflow, or training/evaluation workflow at the root `docs/` level.

### Missing vs master prompt §24 (see `docs/V1_GAP_ANALYSIS.md` for the full map)
`PROJECT_OVERVIEW.md`, `OBJECTIVES.md`, `SCOPE_AND_LIMITATIONS.md`, `DATA_DICTIONARY.md`, `SYSTEM_ARCHITECTURE.md` (root), `DATABASE_DESIGN.md`, `ERROR_ANALYSIS.md`, `SECURITY_AND_PRIVACY.md`, `FUTURE_WORK.md`, `branding.json`. Partial equivalents exist in `docs/title-defense/` (problem statement, objectives & scope, system architecture, database ERD) and in `docs/results/` (calibration, bias, length-bias analyses).

---

## 9. Version & identity strings (where the project disagrees with "v1.0")

| Location | String |
|---|---|
| `backend/app/main.py:102` | FastAPI `version="0.2.0"` |
| `package.json:14` | `"version": "0.2.0"` |
| `README.md:26` | "Status — 2026-12-03 (version 0.2.0-upgrade, …)" |
| `docs/FINAL_PROJECT_COMPLETION_REPORT.md:12` | "**Version:** 0.2.0" |
| `frontend/package.json` | `"version": "0.0.0"` (default, never set) |
| `docs/title-defense/REQUIREMENTS_SPECIFICATION.md:10`, `TEST_PLAN.md:10` | "Version 1.0" — document versions, not the application version |
| UI (all of `frontend/src`, `backend/app`, `mcp/`) | **No "v1.0", no version string, no "Designed & Developed by Md. Rafiul Karim", no "© 2026" anywhere** |

The application has never been branded v1.0. The v1.0 identity (version string, developer credit, copyright line, "Daffodil International University, CSE FYDP" branding) must be introduced by the v1.0 build.

---

## 10. Missing information (could not be verified from the tree)

1. **Playwright E2E suite** — claimed 27/27 in TEST-REPORT.md; no files, config, or dependency in the tree. **UNVERIFIED.**
2. **Live deployment** — Vercel is prepared, not deployed; no live URL exists (stated in README). **UNVERIFIED** (no deployment to check).
3. **Per-article latency / memory usage** — figures exist inside evaluation JSONs but were not re-measured here. **UNVERIFIED.**
4. **BanglaBERT / transformer results** — `ml/colab_banglabert_experiment.py` exists (Colab T4 script, not run locally); no BanglaBERT result file exists in `ml/reports/` (only a mention in `ml/reports/model_selection_report.json`). **UNVERIFIED** (no measured results).
5. **Human-verified external evaluation** (§6 item 9) — no such dataset or report exists in the tree.
6. **DIU thesis template** — the final report is structured as a DIU report (cover page, chapters) but no official DIU template file is in the tree; whether it matches the required template is **UNVERIFIED**.
7. **Test execution** — all test counts in §7 are as *reported* in TEST-REPORT.md; nothing was executed during this audit.

---

## 11. Reusable vs must-recreate (for the v1.0 build)

### Reuse as-is (verified working design; re-test, don't rewrite)
- ML training/evaluation pipeline (`ml/experiments.py`, `ml/features.py`, `ml/preprocess.py`, `ml/explain.py`, `ml/predict_v2.py`) and all 8 artifacts + reports — the calibrated production model and its evaluation are the strongest part of the project.
- FastAPI backend structure (`backend/app/`: config, predictor, history, routes, schemas, db, main) — modular and clean; needs only targeted fixes (§11 history concatenation, relation-only endpoint).
- Sample loader, rate limiting, CORS, error handling, Vercel entrypoint.
- Frontend pages, components, API client, Dashboard/History/Result flows (all real-data driven).
- Docs: dataset audit, ML methodology, model evaluation, calibration/bias/length-bias analyses, API docs, installation/user guides, final-defense report and presentation.
- MCP server (`mcp_server.py`, `mcp/`) — extra beyond the master prompt; keep, it is tested and published.

### Modify / extend
- `backend/app/models.py` + `routes.py` — stop concatenating headline+content into `content`; add stored uncertainty status, explanation snapshot, `relation_model_version`.
- `frontend/src/i18n.jsx` + pages — extend the dictionary to full coverage (Methodology, Limitations, References, Dashboard, History, About) **and** freeze page titles/nav labels in English in both modes.
- `frontend/src/index.css` + `Layout.jsx` — add a full dark theme (CSS variables / `dark:` variants), toggle, `localStorage` persistence, OS-preference default, no-flash on load.
- Version/identity — introduce v1.0 consistently (backend version, `package.json`, README, UI footer/About) plus developer credit and copyright lines.
- `README.md` Tests section — update stale "103 passed" to the current 118 (and re-verify the Playwright claim first).
- `scripts/cli.mjs` `test` — include `tests/test_calibration_and_leakage.py` so `npm test` matches the reported 47 pytest tests.

### Must create (missing)
- Dark/light theme system (§14) — entirely absent.
- Settings page (§12) — entirely absent.
- Standalone relation-only API endpoint (§10) — entirely absent.
- Missing docs: `DATA_DICTIONARY.md`, `PROJECT_OVERVIEW.md`, `OBJECTIVES.md`, `SCOPE_AND_LIMITATIONS.md`, `SYSTEM_ARCHITECTURE.md` (root, current implementation), `DATABASE_DESIGN.md` (root), `ERROR_ANALYSIS.md`, `SECURITY_AND_PRIVACY.md`, `FUTURE_WORK.md`, `branding.json`.
- Frontend test suite (§21) — no test framework, no test files at all.
- Playwright E2E suite — either create it or correct TEST-REPORT.md (the 27-test claim cannot be reproduced from the repo today).
- Thesis chapter restructure (optional) — the existing 9-chapter final report vs the prompt's 7-chapter outline (Ch.1–7); content exists, mapping is needed.
