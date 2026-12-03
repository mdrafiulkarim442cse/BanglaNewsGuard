# BanglaNewsGuard — Playwright E2E tests (`tests/e2e/`)

Real browser end-to-end tests against the locally running backend +
frontend. No mocks: every test drives the real Vite app in Chromium and the
real FastAPI backend with the trained `fake-real-v3-sigmoid` /
`relation-paired-v2` models.

## What is covered (8 tests)

| Spec | Flow |
|---|---|
| `analyze.spec.js` (2) | Load a dataset sample → analyze → result page shows a Fake-like/Real-like verdict, calibrated confidence (capped at 99.9%), `Calibrated: sigmoid` badge, bilingual explanation + in-corpus sample reminder; empty submission shows a validation error. |
| `relation.spec.js` (2) | Sample result shows the Headline–Content Consistency display with a triage (Related / Possibly Unrelated / Insufficient Evidence); a mismatched headline/content pair (verified against the live API: 23% lexical overlap) shows **Possibly Unrelated**, **Unmatched headline terms**, and the mismatch warning. |
| `history.spec.js` (1) | An analysis appears in History (newest first) and reopens with its verdict. |
| `language.spec.js` (1) | Bangla/English toggle changes nav text (বিশ্লেষক ↔ Analyzer) and persists in `localStorage` (`bng-lang`) across reload. |
| `theme.spec.js` (2) | Header theme toggle cycles light → dark → system, applies the `dark` class to `<html>`, and persists (`bng-theme`) across reload; the Settings page theme radios do the same. |

## Run it

Start the servers first (from the project root). The config has no
`webServer` block on purpose: the backend needs the project venv and the
frontend needs `npm run dev`, and both stay up for the whole run.

```bash
# 1. Backend (new terminal, project root)
python -m venv .venv                       # once; Windows: py -m venv .venv
.venv/bin/pip install -r backend/requirements.txt -r ml/requirements.txt
.venv/bin/python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
# Windows: .\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000

# 2. Frontend (new terminal, project root)
cd frontend && npm install && npm run dev   # serves http://127.0.0.1:5173

# 3. E2E suite (new terminal, project root)
cd tests/e2e && npm install                 # installs @playwright/test 1.65.2
npx playwright install chromium             # once per machine
npm test                                    # or: npx playwright test --config=playwright.config.js
```

Wait for `{"status":"ok","model_loaded":true}` from
`http://127.0.0.1:8000/api/health` and the Vite ready message before
step 3. The suite runs with one worker (tests share the backend SQLite
history, the 30/min `/api/analyze` rate limit, and the alternating
sample loader).

## Status

Written 2026-12-03 (v1.0 gap-closing, baseline commit `2d28c2c` plus the
in-progress v1.0 working tree). Selectors and expected API behaviour were
verified against the live backend (`/api/health`, `/api/analyze`,
`/api/samples/random`, `/api/history`) and the current frontend sources
the same day — but the suite had **not yet been executed end-to-end**
when written: no Chromium was installed in the Linux environment used
(`~/.cache/ms-playwright` absent, no system browser) and the
`npx playwright install chromium` download did not complete there
(approval for the download timed out). Run `npm test` once Chromium is
installed and record the real pass/fail counts in `TEST-REPORT.md`;
do not claim a result until then.
