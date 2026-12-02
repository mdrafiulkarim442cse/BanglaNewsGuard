# Release Notes — v0.2.0-upgrade (2026-12-03)

Reliability, leak-free calibration & explainability upgrade of
BanglaNewsGuard, on the `upgrade/thesis-reliability` branch.
Full details: [`docs/UPGRADE_CHANGELOG.md`](docs/UPGRADE_CHANGELOG.md),
[`docs/UPGRADE_AUDIT.md`](docs/UPGRADE_AUDIT.md).

## What changed

- **Leak-free calibration (Module A):** the production model is now
  `fake-real-v3-sigmoid` — a Platt-calibrated (sigmoid, cv=5) Logistic
  Regression trained on a strictly disjoint 3-way split
  (`train_base=1,913 / cal_fit=638 / cal_val=638`, zero overlap).
  Random holdout accuracy **95.24%** (was 95.11% uncalibrated),
  ECE **0.1065 → 0.0181**, Brier 0.0525 → 0.0364, LogLoss 0.1979 → 0.1020.
  The raw LogReg is preserved as `fake_real_raw_logreg.joblib`.
- **CPU semantic features:** `TruncatedSVD(64)` LSA features reach
  95.24% random / 92.40% temporal accuracy and cut temporal Long-Fake
  misses from 35.86% to 14.14%. A standalone Colab T4 BanglaBERT
  script (`ml/colab_banglabert_experiment.py`) is included for GPU
  experiments.
- **Relation triage & bilingual explanations:** 3-way
  `relation_assessment` (Related / Possibly Unrelated / Insufficient
  Evidence) with matched & missing headline terms/digits, plus
  `explanation_summary_en` / `explanation_summary_bn`. Module B is
  unchanged at **98.62%** random / 97.04% Macro-F1.
- **Sample loader:** alternating non-repeating Fake/Real dataset
  sampler (`Load Sample` / `Next Sample`) with Ground Truth card.
- **Tests:** 103 passed, 0 failed (42 unit + 44 live integration +
  17 Playwright), including new calibration/leakage regression tests.
- **Docs:** new `docs/ML_METHODOLOGY.md`, `docs/MODEL_EVALUATION.md`,
  `docs/DATASET_LIMITATIONS.md`, `docs/TEST-REPORT.md`,
  `docs/UPGRADE_AUDIT.md`, `docs/UPGRADE_CHANGELOG.md`.
- **MCP server:** `mcp_server.py` exposes the models to Claude
  Desktop / VS Code (`analyze_news`, `get_model_metrics`,
  `get_health`, `get_history`, `get_statistics`). Metrics updated
  for the calibrated production model.

## Honest limits (unchanged)

Random-split numbers measure same-publisher performance only. On the
canonical source-grouped split Module A falls to **29.17%**; nested
publisher cross-validation pooled OOF is ~50%. See
[`docs/MODEL_EVALUATION.md`](docs/MODEL_EVALUATION.md) and
[`docs/PROJECT_LIMITATIONS.md`](docs/PROJECT_LIMITATIONS.md).

## Run it

```powershell
npm.cmd run setup
npm.cmd run dev
```

App: http://127.0.0.1:5173 — API docs: http://127.0.0.1:8000/docs
