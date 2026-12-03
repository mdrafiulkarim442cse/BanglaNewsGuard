# BanglaNewsGuard v1.0 — Handover Summary

**Date:** 2026-12-03
**Version:** 1.0.0 (`branding.json`, root + frontend `package.json`)
**Developer:** Md. Rafiul Karim — "Designed & Developed by Md. Rafiul Karim",
© 2026 Md. Rafiul Karim. All rights reserved.
**Academic context:** Daffodil International University — CSE Final Year
Design Project (Batch-66 Title Phase Evaluation, 8–14 December 2026).

## What is complete

- **Module A (Fake/Real):** TF-IDF + Logistic Regression, Platt-calibrated
  production model `fake-real-v3-sigmoid` (C=3.0, cv=5), leak-free 3-way
  calibration split. Word + character TF-IDF + LSA (`TruncatedSVD(64)`)
  benchmark included; BanglaBERT Colab script for GPU experiments.
- **Module B (Headline–Content Relation):** separate paired TF-IDF model
  `relation-paired-v2` + 3-way triage (Related / Possibly Unrelated /
  Insufficient Evidence), matched/missing headline terms and digits,
  bilingual explanation summaries.
- **Backend (FastAPI):** health, metrics, combined `POST /api/analyze`,
  standalone `POST /api/relation`, samples (alternating Fake/Real),
  history CRUD, statistics; 30 analyze/min/IP rate limit; restricted CORS.
  History stores headline and content in **separate** columns, plus
  uncertainty status, explanation data, and relation model version.
- **Frontend (React 19 + Vite + Tailwind):** 10 pages incl. Dashboard,
  Analyzer, Result, Methodology, Limitations, History, About, Settings.
  Dark/light mode app-wide (toggle, persisted, OS fallback, no flash).
  Bangla/English switcher with page titles frozen to English in both
  modes. Sample loader with Ground Truth card.
- **MCP server:** `mcp_server.py` (FastMCP) — `analyze_news`,
  `get_model_metrics`, `get_health`, `get_history`, `get_statistics`;
  one-click Windows setup via `setup_mcp.bat` + `mcp/setup_mcp.py`.
- **Docs:** dataset audit, data dictionary, methodology, model evaluation,
  calibration/bias analysis, system architecture (7 Mermaid diagrams),
  database design, API docs, error analysis, security & privacy,
  installation guide, user manual, test report, thesis chapter mapping,
  reference project audit + v1.0 gap analysis.

## Technology stack

Python 3.12, FastAPI, scikit-learn **1.5.2 (pinned)**, SQLAlchemy, SQLite;
React 19, Vite 8, Tailwind v4, React Router 7, Recharts; Vitest + Testing
Library; Playwright 1.65.2. CPU-only inference; no CUDA required.

## Dataset

BanglaFakeNews2025 v3 (Mendeley Data, DOI 10.17632/c6hf7g5f3t.3,
CC BY 4.0). 4,000 rows (2,000 Real / 2,000 Fake) → **3,987 deduplicated**;
22 canonical domains, 43 canonical sources. Originals preserved
unmodified in `data/raw/`.

## Actual evaluation metrics (holdout, seed 42)

- Module A calibrated (`fake-real-v3-sigmoid`): **95.24%** random accuracy
  (n=798), Macro-F1 95.24%, ECE **0.0181**, Brier 0.0364, LogLoss 0.1276.
  Raw tuned LogReg: 95.11% random; raw (uncalibrated) LogReg: 94.61%.
- Module B (`relation-paired-v2`): **98.62%** random accuracy (n=798),
  Macro-F1 97.04%.
- Honest limits: source-grouped split Module A **29.17%**; nested
  publisher CV pooled OOF ~50%. See `docs/MODEL_EVALUATION.md`.

## Test results (2026-12-03, verified this day)

**135 passed, 0 failed** — 58 pytest + 45 live integration
(14 no-model + 31 real-model) + 32 Vitest. `oxlint` 0 warnings/errors.
`vite build` clean. Full breakdown: `TEST-REPORT.md`.

**Not yet run:** Playwright E2E — 8 tests written in `tests/e2e/`,
0 executed (no Chromium in the verification environment). The earlier
`27/27` claim was withdrawn as unverifiable. Run per
`tests/e2e/README.md` and record the real counts.

## Remaining limitations (honest)

- Publisher generalization is poor (see metrics above); dataset-intrinsic
  bias cannot be fixed by code alone.
- Article-length bias persists (Real median ~253 words vs Fake ~53).
- Playwright E2E unexecuted (above).
- The project venv on the verification machine has scikit-learn 1.9.1
  (pinned: 1.5.2); one calibration test fails there
  (`test_calibration_split_disjoint_zero_overlap` — `CalibratedClassifierCV`
  `cv='prefit'` removed in newer scikit-learn). Recreate the venv from
  the pinned requirements before the demo.
- Unresolved numbers for the author/supervisor to reconcile: LOGO
  per-publisher figures differ between the final report (Facebook Page
  2.59% / Earki.com 0.38%) and `MODEL_EVALUATION.md` + evaluation JSON
  (2.31% / 0.19%); the final report's "94/94 QA checks" vs the verified
  135 total. No DIU thesis template was supplied, so template compliance
  is unverified.

## How to run (Windows 11)

```powershell
npm.cmd run setup
npm.cmd run dev
```

App: http://127.0.0.1:5173 — API docs: http://127.0.0.1:8000/docs.
MCP: double-click `setup_mcp.bat`, restart Claude Desktop.

## GitHub state (2026-12-03)

Published: `v0.2.0` and `v0.2.0-upgrade` (release titled
"banglanewsguard (1) — 2nd version", commit `2d28c2c`).
**The v1.0 changes in this working tree are NOT yet committed or
pushed** — commit, tag `v1.0.0`, and publish the release with the user.
