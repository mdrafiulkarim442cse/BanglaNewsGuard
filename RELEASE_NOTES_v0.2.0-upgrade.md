# BanglaNewsGuard v0.2.0-upgrade — Calibrated release

**Date:** 3 December 2026
**Status:** Superseded — the current release is [v1.0.0](https://github.com/mdrafiulkarim442cse/BanglaNewsGuard/releases/tag/v1.0.0). Kept here for history.

## What changed

- **Leak-free calibration (Module A):** the production model is now `fake-real-v3-sigmoid` — a Platt-calibrated Logistic Regression (sigmoid, cv = 5) trained on a strictly disjoint 3-way split. Random holdout **95.24%** (was 95.11% uncalibrated), ECE 0.1065 → **0.0181**, Brier 0.0525 → 0.0364.
- **CPU semantic features:** TruncatedSVD(64) LSA reaches 95.24% random / 92.40% temporal accuracy and cuts temporal Long-Fake misses from 35.86% to 14.14%. A BanglaBERT Colab script is included for GPU experiments.
- **Relation triage & bilingual explanations:** 3-way assessment (Related / Possibly Unrelated / Insufficient Evidence) with matched and missing headline terms/digits, plus English and Bangla summaries. Module B unchanged: **98.62%** accuracy, 97.04% Macro-F1.
- **Sample loader:** alternating, non-repeating Fake/Real dataset sampler with a Ground Truth card.
- **Tests:** 47 pytest + 44 live integration verified in this tree. No browser E2E count is claimed for this version.
- **Docs:** `ML_METHODOLOGY.md`, `MODEL_EVALUATION.md`, `DATASET_LIMITATIONS.md`, `TEST-REPORT.md`, `UPGRADE_AUDIT.md`, `UPGRADE_CHANGELOG.md`.
- **MCP server:** `mcp_server.py` exposes the models to Claude Desktop / VS Code (5 tools).

## Honest limits

Random-split numbers measure same-publisher performance only. On the canonical source-grouped split the production model falls to **30.70%** (Macro-F1 25.31%); nested publisher cross-validation pooled OOF is ~50%. See `docs/MODEL_EVALUATION.md` and `docs/PROJECT_LIMITATIONS.md`.

## Run it

```powershell
npm.cmd run setup
npm.cmd run dev
```

App: http://127.0.0.1:5173 — API docs: http://127.0.0.1:8000/docs
