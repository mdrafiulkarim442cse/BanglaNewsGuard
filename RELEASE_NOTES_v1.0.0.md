# BanglaNewsGuard v1.0.0 — Release Notes

**Date:** 2026-12-03
**Developer:** Md. Rafiul Karim — Designed & Developed by Md. Rafiul Karim, © 2026 Md. Rafiul Karim. All rights reserved.
**Academic context:** Daffodil International University — CSE Final Year Design Project (Batch-66 Title Phase Evaluation, 8–14 December 2026).

## What is new in v1.0.0

- **Dark/light mode, app-wide** — toggle, persisted preference, OS fallback, no flash.
- **History stores headline and content in separate columns**, plus uncertainty status, explanation data, and relation model version.
- **v1.0.0 branding** — version 1.0.0 in `branding.json` and both `package.json` files; credit and © 2026 in footer and About.
- **Settings page** and standalone `POST /api/relation` endpoint.
- **10 new docs and 7 Mermaid diagrams**, including thesis chapter mapping, system architecture, database design, data dictionary, error analysis, security & privacy, and the reference-project audit + v1.0 gap analysis.
- **Frontend tests (Vitest)** — 32/32 passed; **Playwright E2E suite** — 8 tests written in `tests/e2e/` (not yet executed — no Chromium in the verification environment).
- **Merged with the author's v1.0-Final package** (Google Drive, `BanglaNewsGuard-v1.0-Final.zip`) — supervisor credits (Nazia Nuzhat, Supervisor; Chayti Saha, Co-Supervisor), `audit-output/` audit set, FYDP finalization docs, footer + branding config, confidence formatting, and 13 frontend JS unit/navigation tests.
- **Page titles frozen to English** in both Bangla and English modes, per project policy.

## Verified results (2026-12-03)

- **150 tests passed, 0 failed** — 60 pytest + 13 frontend JS unit/navigation + 45 live integration + 32 Vitest. `npm run build` passes; MCP server smoke-tested. Playwright: 8 tests written, 0 executed — no result claimed (the earlier `44/44` claim was withdrawn: no Playwright evidence existed in the v1.0-Final tree).
- **Module A (Fake/Real):** calibrated `fake-real-v3-sigmoid`, **95.24%** accuracy (n=798), Macro-F1 95.24%, ECE 0.0181.
- **Module B (Headline–Content Relation):** `relation-paired-v2`, **98.62%** accuracy (n=798), Macro-F1 97.04%.
- Dataset: BanglaFakeNews2025 v3 (Mendeley Data, DOI 10.17632/c6hf7g5f3t.3, CC BY 4.0) — 3,987 deduplicated rows.

## Honest limitations

- Publisher generalization is poor (source-grouped split Module A 29.17%); dataset-intrinsic bias cannot be fixed by code alone.
- Article-length bias persists (Real median ~253 words vs Fake ~53).
- Playwright E2E unexecuted — run per `tests/e2e/README.md` and record the real counts.
- The earlier `27/27` Playwright claim was withdrawn as unverifiable.

Full handover: `docs/V1_HANDOVER.md`. Full test breakdown: `TEST-REPORT.md`.
