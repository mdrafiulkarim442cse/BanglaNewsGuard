# BanglaNewsGuard — Installation Guide

This guide explains how to install and run BanglaNewsGuard on your own computer. No Docker. No GPU. No paid API keys.

## What you need

- **Python 3.12**
- **Node.js 20 or newer** (Node v24.22.1 was used during development)
- The project folder (the extracted `banglanewsguard` folder)

## Step 1: Get the project folder

Extract the project zip file. Open a terminal inside the `banglanewsguard` folder. All commands below run from this folder.

## Step 2: Fast 2-Command Setup & Run (Recommended on Windows 11 PowerShell)

Open PowerShell inside the extracted `banglanewsguard` folder and run just two commands:

```powershell
npm.cmd run setup
npm.cmd run dev
```

`npm.cmd run setup` automatically creates `.venv`, installs `ml\requirements.txt` and `backend\requirements.txt`, and installs `frontend\node_modules`.
`npm.cmd run dev` automatically starts the FastAPI backend (`http://127.0.0.1:8000`), waits for the models to load, and launches the Vite frontend (`http://127.0.0.1:5173`). Press `Ctrl+C` to stop both.

*(Or double-click `start.bat` in the project root.)*

## Manual Install (Linux / macOS / Step-by-Step)

Run these commands in Bash:

```bash
npm run setup   # creates .venv + installs Python & frontend packages
npm run dev     # starts backend :8000 + frontend :5173 together
```

Or run the Python and frontend steps manually:

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r ml/requirements.txt
pip install -r backend/requirements.txt
npm run setup
```

`npm run setup` installs the frontend dependencies.

## Step 2: Install (Windows 11 PowerShell)

Run these commands in PowerShell:

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r ml\requirements.txt
pip install -r backend\requirements.txt
npm run setup
```

> Verified on Windows 11 PowerShell using `.venv\Scripts\python.exe` and `npm.cmd` (see `TEST-REPORT.md`). If a command fails on another machine, see TROUBLESHOOTING.md.

### Windows: the `npm.ps1` error

If PowerShell shows this error:

```
npm.ps1 cannot be loaded because running scripts is disabled on this system
```

Use `npm.cmd` instead of `npm`:

```powershell
npm.cmd run setup
npm.cmd run dev
```

Or allow local scripts for your user (no admin rights needed), then restart PowerShell:

```powershell
Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
```

Or skip PowerShell completely: double-click `start.bat` in the project root. It creates the Python virtual environment and installs all packages on the first run, starts the backend in its own window, waits for the models to load, and then starts the frontend.

## Step 3: Start the backend

```bash
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

On Windows you can also double-click `scripts\run-backend.bat`.

The backend runs at `http://127.0.0.1:8000`. The API documentation is at `http://127.0.0.1:8000/docs`.

## Step 4: Start the frontend

Open a second terminal in the project folder and run:

```bash
npm run dev
```

The app runs at `http://127.0.0.1:5173` (or `http://localhost:5173`).

## Step 5: Check that it works

1. Open `http://127.0.0.1:5173` in your browser. The home page should load.
2. Open `http://127.0.0.1:8000/api/health` in your browser. It should show the model status.
3. Open `http://127.0.0.1:8000/api/model/metrics`. It should show the model evaluation numbers.

## Do I need to train the models?

No. The trained models are already included in `ml/artifacts/`:

- `fake_real_production.joblib` — the production Fake/Real model (headline + content)
- `fake_real_content_only.joblib` — the content-only Fake/Real baseline
- `fake_real_svc.joblib` — the Linear SVC comparison model
- `relation.joblib` — the headline–content consistency model

A fresh install does **not** need retraining.

## Retraining (only if you want to)

To retrain all models from scratch, the dataset must be in `data/raw/`. Then run:

```bash
python -m ml.experiments
```

This takes about 2 minutes on a laptop. To check the dataset first, run:

```bash
python -m ml.audit_dataset
```

## One-click start on Windows

Double-click `start.bat` in the project root. It creates the Python virtual environment and installs all packages on the first run, starts the backend in its own window, waits for the models to load, and then starts the frontend.
