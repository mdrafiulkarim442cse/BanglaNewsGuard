# BanglaNewsGuard v0.2.0 — First public release

**Date:** 2026-12-03
**Status:** Complete for local use. Not yet deployed (no live URL).

## What is in this release

- **Module A — Fake/Real classification:** TF-IDF + Logistic Regression, trained on BanglaFakeNews2025 v3 (4,000 rows; 3,987 after dedup). Random stratified holdout: 95.11% accuracy.
- **Module B — Headline–Content relation:** Paired Headline/Content TF-IDF + similarity features. Random holdout: 98.62% accuracy.
- **Full-stack app:** React 19 + Vite frontend, FastAPI backend with SQLite history, explanations and uncertainty warnings.
- **Docs:** Dataset audit, limitations, methodology, test report (94 automated checks passed), title-defense and final-defense packages.

## Honest limitations (see docs/PROJECT_LIMITATIONS.md)

- Source-grouped evaluation drops sharply (29.17% accuracy) — the dataset's publishers almost perfectly predict the label, so results do not generalise to unseen publishers.
- Satire is the hardest fake type; long fake articles are the hardest errors.
- `fake_score` is a ranking score, not a calibrated probability.

## Run it

```powershell
npm.cmd run setup
npm.cmd run dev
```

App: http://127.0.0.1:5173 — API docs: http://127.0.0.1:8000/docs
