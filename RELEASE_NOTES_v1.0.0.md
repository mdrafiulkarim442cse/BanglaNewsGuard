# BanglaNewsGuard v1.0.0 — Release Notes

**Date:** 2026-12-03 (updated 2026-12-04 — Dec 4 package)
**Developer:** Md. Rafiul Karim — Designed & Developed by Md. Rafiul Karim, © 2026 Md. Rafiul Karim. All rights reserved.
**Academic context:** Daffodil International University — CSE Final Year Design Project (Batch-66 Title Phase Evaluation, 8–14 December 2026).

## What is new in v1.0.0

- **Dark/light mode, app-wide** — toggle, persisted preference, OS fallback, no flash.
- **History stores headline and content in separate columns**, plus uncertainty status, explanation data, and relation model version.
- **v1.0.0 branding** — version 1.0.0 in `branding.json` and both `package.json` files; credit and © 2026 in footer and About.
- **Settings page** and standalone `POST /api/relation` endpoint.
- **10 new docs and 7 Mermaid diagrams**, including thesis chapter mapping, system architecture, database design, data dictionary, error analysis, security & privacy, and the reference-project audit + v1.0 gap analysis.
- **Frontend tests (Vitest)** — 47/47 passed; **Playwright E2E suite** — 14 tests in `tests/e2e/`, 14 passed on Microsoft Edge (Windows) per `TEST-REPORT.md`.
- **Dec 4 update** — SignalLens / HighlightedBanglaText / MethodologyVisuals components, Bangla news-translator utility, experimental LSA model candidate (`fake_real_word_char_lsa`), and new design, methodology, model-card and reproducibility docs; all ML artifacts re-saved.
- **Merged with the author's v1.0-Final package** (Google Drive, `BanglaNewsGuard-v1.0-Final.zip`) — supervisor credits (Nazia Nuzhat, Supervisor; Chayti Saha, Co-Supervisor), `audit-output/` audit set, FYDP finalization docs, footer + branding config, confidence formatting, and 13 frontend JS unit/navigation tests.
- **Page titles frozen to English** in both Bangla and English modes, per project policy.

## Verified results (2026-12-04)

- **184 tests passed, 0 failed** — 65 pytest + 13 frontend JS unit/navigation + 45 live integration + 47 Vitest + 14 Playwright (Microsoft Edge, Windows). `npm run build` passes; MCP server smoke-tested (5 tools, health ok, metrics `0.9524` / ECE `0.0181`).
- **Module A (Fake/Real):** calibrated `fake-real-v3-sigmoid`, **95.24%** accuracy (n=798), Macro-F1 95.24%, ECE 0.0181.
- **Module B (Headline–Content Relation):** `relation-paired-v2`, **98.62%** accuracy (n=798), Macro-F1 97.04%.
- Dataset: BanglaFakeNews2025 v3 (Mendeley Data, DOI 10.17632/c6hf7g5f3t.3, CC BY 4.0) — 3,987 deduplicated rows.

## Honest limitations

- Publisher generalization is poor (canonical domain-grouped split, `n=2,036`: production model `30.70%`, Macro-F1 `25.31%`); dataset-intrinsic bias cannot be fixed by code alone.
- Article-length bias persists (Real median ~253 words vs Fake ~53).
- Playwright E2E: 14 tests, 14 passed on Microsoft Edge (Windows) per `TEST-REPORT.md`; count verified (14 `test()` calls in the specs), execution not re-verified on Linux.
- The earlier `27/27` Playwright claim was withdrawn as unverifiable.

Full handover: `docs/V1_HANDOVER.md`. Full test breakdown: `TEST-REPORT.md`.
