# Test Plan

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Date | December 2026 |
| Version | 1.0 |

---

## 1. Purpose

This plan defines what is tested, how, and what counts as a pass, so
that no test is ever reported as passed unless it actually ran and
passed. It covers the ML experiments, the backend, the frontend and
the integrated system.

## 2. Test levels

| Level | What | Tooling | Where |
|---|---|---|---|
| Unit (ML) | Preprocessing, labelling, split integrity, prediction function | pytest | `tests/test_ml_pipeline.py` |
| Unit (API) | Endpoints, validation, error mapping, history CRUD | pytest + FastAPI TestClient | `backend/tests/test_api.py` |
| Integration (live) | Real HTTP calls: frontend proxy → backend → model | `scripts/run_integration_tests.py` | live servers on 127.0.0.1 |
| Browser | Rendering, form submit, responsiveness, no horizontal overflow | Playwright Chromium | `tests/` scripts |
| Frontend static | Lint, production build | oxlint, `npm run build` | `frontend/` |
| Manual | Visual review, accessibility spot-checks | Human | Browser |

## 3. ML test cases (Milestone 2)

| ID | Case | Expected |
|---|---|---|
| ML-01 | Preprocessing preserves Bangla, digits, dates, negations; strips URLs/HTML | Unit tests pass |
| ML-02 | Filename labelling: last token wins ("FakeNews" in the real filename must not label it fake); explicit label column takes priority | Unit tests pass |
| ML-03 | Exact + normalised duplicates removed **before** splitting; zero cleaned-text hash overlap across train/val/test | Assertion in `ml/train.py` passes |
| ML-04 | Stratified 70/15/15 split, seed 42, class balance preserved per split | Counts match the split report |
| ML-05 | Content-only baseline trains and evaluates; metrics recorded | Report written |
| ML-06 | Headline+content candidate trains and evaluates; metrics recorded | Report written |
| ML-07 | Linear SVM comparison trains and evaluates on identical splits | Report written |
| ML-08 | Relation model trains only on valid Relation labels; missing-label count = 0 reported | Report written |
| ML-09 | Both headline and content reach the production pipeline (test with headline-only, content-only, both) | Predictions differ appropriately; test passes |
| ML-10 | Metadata fields (Domain, Source, F-Type, Relation, Article ID) are never model features | Feature-name inspection passes |
| ML-11 | Grouped evaluation: source-grouped and time-based splits reported separately from the random split | Separate tables in the report |

**Results (measured 2026-12-02, seed 42).** Module A random split: production LogReg 94.74% accuracy / 94.73 macro-F1; content-only 94.99% / 94.98; SVC 95.99% / 95.99. Source-grouped: LogReg 24.51% (limitation — model does not generalise to unseen publishers). Time-based: LogReg 83.17% / SVC 89.99%. Module B random split: 98.12% / 96.06 macro-F1; grouped split unreliable (5 Unrelated in test); time-based 96.98% / 94.08. Full tables: `ml/reports/EXPERIMENTS.md`.

## 4. Backend test cases

| ID | Case | Expected |
|---|---|---|
| BE-01 | `GET /api/health` with no model → `degraded`, `model_loaded: false` | Pass |
| BE-02 | `GET /api/health` with model → `ok`, `model_loaded: true` | Pass |
| BE-03 | `POST /api/analyze` valid input → 201, both models' outputs present | Pass |
| BE-04 | `POST /api/analyze` headline-only → 201 | Pass |
| BE-05 | `POST /api/analyze` content-only → 201 | Pass |
| BE-06 | `POST /api/analyze` empty input → 422 | Pass |
| BE-07 | `POST /api/analyze` over-long headline/content → 422 | Pass |
| BE-08 | `POST /api/analyze` wrong types → 422 | Pass |
| BE-09 | `POST /api/analyze` with no model → 503, no fabricated prediction | Pass |
| BE-10 | `GET /api/history` → 200, paginated, newest first | Pass |
| BE-11 | `GET /api/history/{id}` existing → 200; unknown → 404 | Pass |
| BE-12 | `DELETE /api/history/{id}` → 204; record gone afterwards | Pass |
| BE-13 | `DELETE /api/history` → 200; history empty afterwards | Pass |
| BE-14 | `GET /api/statistics` consistent with history rows | Pass |
| BE-15 | `GET /api/model/metrics` → 200 with Milestone 2 metrics (M3) | Pass |
| BE-16 | CORS preflight from the configured origin allowed; other origins rejected | Pass |
| BE-17 | Error responses contain no filesystem paths or tracebacks | Pass (response inspection) |
| BE-18 | Rate limiting on analyze (M3) — excessive rapid requests throttled | Pass |

**Already-run results (pre-M2 baseline, verified 2026-11-30).**
Unit tests: **17 passed, 0 failed** (9 ML + 8 API). Live integration:
**35/35 passed** (13 no-model cases, 22 with a synthetic smoke model
only — the smoke results are not real performance). These baselines
must be re-run after Milestone 2/3 and the numbers updated here.

## 5. Frontend test cases

| ID | Case | Expected |
|---|---|---|
| FE-01 | `npm run build` succeeds (production build) | Pass |
| FE-02 | Lint: 0 errors | Pass (2 benign pre-existing warnings documented) |
| FE-03 | Home renders; stats load from the real API | Pass |
| FE-04 | Analyzer form validation: empty submit shows an error, no request sent | Pass |
| FE-05 | Analyzer: Analyze disabled while the model is not loaded, with the banner shown | Pass |
| FE-06 | Analyzer submit → navigates to `/result/:id` and renders both verdict cards | Pass |
| FE-07 | Result page reload (direct URL) loads the record from `GET /api/history/{id}` | Pass |
| FE-08 | Backend down → connection-error banner (not a crash) | Pass |
| FE-09 | Dashboard renders statistics + chart from the real API only | Pass |
| FE-10 | Mobile 390×844: no horizontal overflow (`scrollWidth == innerWidth`, `scrollX == 0`) | Pass |
| FE-11 | Desktop 1280×800: no horizontal overflow; no console errors (excluding the known sandbox Google Fonts tunnel failure) | Pass |
| FE-12 | "Try a sample" fills the form with the sample article | Pass |

**Already-run results (verified 2026-11-30).** Build passed;
lint 0 errors; Playwright browser checks **6/6 passed** (390×844
mobile + 1280×800 desktop, including a real form submit). These are
re-run after the M4 changes.

## 6. Integration test cases

| ID | Case | Expected |
|---|---|---|
| IN-01 | Frontend proxy `/api` → backend works in dev and preview | Pass |
| IN-02 | Full flow: submit via UI → 201 → Result page shows both verdicts + explanation | Pass |
| IN-03 | History written by an analysis appears in History page and Dashboard counts | Pass |
| IN-04 | Delete from UI removes the record from the backend | Pass |
| IN-05 | No-model mode: UI shows degraded state everywhere; analyze 503 | Pass |

## 7. Entry / exit criteria

- **Entry:** code for the milestone is complete; dependencies installed;
  dataset files present (for M2).
- **Exit:** all Must-priority cases in scope pass; every failure is
  either fixed or recorded as a known limitation with a reason; test
  evidence (command output) is saved, not summarised from memory.

## 8. Known issues (recorded honestly)

1. One transient HTTP 500 was observed once (2026-11-30) against a
   stale backend left by a crashed script; never reproduced on clean
   restarts — root cause unproven, recorded as such.
2. Google Fonts is unreachable from the sandbox VM (tunnel failure);
   the UI falls back to system fonts. Environment issue, not a product
   bug.
3. `id: 0` result-reload edge case when `BNG_HISTORY_ENABLED=0`
   (documented in the main documentation, §10).
4. Frontend bundle ~651–664 kB JS with a chunk-size warning
   (Recharts); accepted for this project.

## 9. Test data

- **ML tests:** 24 hand-written Bangla sentences (fixture only —
  never training data).
- **Integration tests:** a synthetic smoke model built from templated
  sentences in `/tmp` (code verification only; its scores are never
  reported as performance).
- **Real evaluation:** only the BanglaFakeNews2025 v3 dataset, via
  `python -m ml.train` (Milestone 2).

---

*No test is reported as passed in this document unless its row above
records an actual run. Empty result slots are filled only after the
corresponding milestone executes.*
