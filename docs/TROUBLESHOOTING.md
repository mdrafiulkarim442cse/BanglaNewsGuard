# BanglaNewsGuard — Troubleshooting

Common problems and their fixes. If a problem is not listed here, check the error message in the terminal where the backend or frontend is running.

## 1. PowerShell: "npm.ps1 cannot be loaded because running scripts is disabled"

**Cause:** Windows blocks PowerShell scripts when the execution policy is Restricted. PowerShell resolves plain `npm` to `npm.ps1`, so it is blocked.

**Fix — pick one:**

- Use `npm.cmd` instead of `npm` (no settings changed):
  ```powershell
  npm.cmd run setup
  npm.cmd run dev
  ```
- Or allow local scripts for your user (no admin rights needed), then restart PowerShell:
  ```powershell
  Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
  ```
- Or skip PowerShell completely: double-click `start.bat` in the project root.

## 2. "Model not loaded" banner, or Analyze returns 503

**Cause:** the backend started but could not load a model. The model files live in `ml/artifacts/`.

**Fix:**

1. Check that `ml/artifacts/` contains the model files (`fake_real_production.joblib`, `relation.joblib`, and the others).
2. If the files are missing, retrain them. The dataset must be in `data/raw/` first. Then run:
   ```bash
   python -m ml.experiments
   ```
3. Restart the backend.

## 3. "Could not reach the backend"

**Cause:** the frontend is running, but the backend is not running on port 8000.

**Fix:**

1. Open a terminal in the project folder.
2. Start the backend:
   ```bash
   uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
   ```
3. Open `http://127.0.0.1:8000/api/health` in your browser. If it loads, the backend is running. Then reload the app page.

## 4. Port already in use

**Symptom:** an error like "address already in use" when starting the backend (port 8000) or the frontend (port 5173).

**Cause:** another program is already using that port. Often it is an old copy of the same server that was never stopped.

**Fix:**

- Stop the other program that uses the port, then start the server again.
- Or start the server on a different port with `--port`, for example `uvicorn backend.app.main:app --host 127.0.0.1 --port 8001`. Note: the frontend development proxy expects the backend on port 8000, so stopping the other program is the safer fix.

## 5. 429 "Too many requests"

**Cause:** the backend limits analyze requests to 30 per minute per IP by default.

**Fix:** wait one minute and try again. To change the limit, set the environment variable `BNG_RATE_LIMIT_PER_MINUTE` before starting the backend.

## 6. History looks empty on a fresh install

**This is normal.** History is stored in a local SQLite database on your computer. It is empty until you analyze something. Analyze an article, then check the History page again.

## 7. Google Fonts not loading

**Symptom:** the app text looks plain, or the browser shows font-loading errors. This happens in offline or sandbox environments where Google Fonts cannot be reached.

**This is not a bug.** The interface falls back to system fonts. The app still works normally.

## 8. The app page does not load at all

1. Check that the frontend terminal shows the dev server running on `http://127.0.0.1:5173`.
2. Check that the backend terminal shows uvicorn running on port 8000.
3. Try `http://localhost:5173` instead of `http://127.0.0.1:5173`.
4. If the page loads but analysis fails, see problem 3 above.

## 9. Python or Node is not found

**Symptom:** `python: command not found` or `node: command not found`.

**Fix:** install Python 3.12 and Node.js 20 or newer, then close and reopen the terminal so the new commands are found. Check with:

```bash
python --version
node --version
```

## 10. "Request failed (502)" on Home, Dashboard or History

**Symptom:** red banners saying "Backend unavailable. Request failed (502)."

**Cause:** the frontend is running, but the backend on port 8000 is not.
The 502 comes from the frontend's proxy: it tried to forward your request
to the backend and found nothing there. This is the most common first-run
problem — it happens when the frontend was started on its own (for example
`npm run dev` alone) without the backend.

**Fix:**

1. Stop the frontend (Ctrl+C in its terminal).
2. Double-click `start.bat` in the project root. On the first run it creates
   the Python virtual environment and installs all packages automatically
   (a few minutes, needs internet). On later runs it just starts both
   servers and waits for the backend to load the models before starting
   the frontend.
3. Wait until you see the frontend on `http://127.0.0.1:5173`, then refresh
   the page. If a banner still shows, wait a few more seconds (the backend
   needs about 10 seconds to load the models) and refresh again.
4. To check the backend directly, open `http://127.0.0.1:8000/api/health`
   in your browser — it should show `{"status":"ok","model_loaded":true,...}`.
   If that page does not load, the backend is not running: check the
   "BanglaNewsGuard backend" window for its error message.
