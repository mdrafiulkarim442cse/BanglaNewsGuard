# BanglaNewsGuard v0.2.0 — First public release

**Date:** 3 December 2026
**Status:** Superseded — the current release is [v1.0.0](https://github.com/mdrafiulkarim442cse/BanglaNewsGuard/releases/tag/v1.0.0). Kept here for history.

## What was in this release

- **Module A — Fake/Real classification:** TF-IDF + Logistic Regression on BanglaFakeNews2025 v3 (4,000 rows; 3,987 after dedup). Random holdout: **95.11%** accuracy.
- **Module B — Headline–content relation:** paired Headline/Content TF-IDF + similarity features. Random holdout: **98.62%** accuracy.
- **Full-stack app:** React 19 + Vite frontend, FastAPI backend, SQLite history, word-level explanations and uncertainty warnings.
- **Docs:** dataset audit, limitations, methodology, test report, title-defence and final-defence packages.

## Known limitations

- **Publisher generalisation is poor** — the dataset's publishers almost perfectly predict the label, so results do not generalise to unseen publishers. See `docs/PROJECT_LIMITATIONS.md`.
- Satire is the hardest fake type; long fake articles are the hardest errors.
- The `fake_score` in this version is a ranking score, not a calibrated probability — calibration arrived in v0.2.0-upgrade.

## Run it

```powershell
npm.cmd run setup
npm.cmd run dev
```

App: http://127.0.0.1:5173 — API docs: http://127.0.0.1:8000/docs
