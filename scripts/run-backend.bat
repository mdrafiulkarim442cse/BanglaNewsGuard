@echo off
REM BanglaNewsGuard backend - Windows 11
REM First-time setup (once): python -m venv .venv ^& .venv\Scripts\activate.bat ^& pip install -r ml\requirements.txt ^& pip install -r backend\requirements.txt
cd /d %~dp0..
if not exist .venv\Scripts\activate.bat (
  echo ERROR: .venv not found. Create it first: python -m venv .venv
  exit /b 1
)
call .venv\Scripts\activate.bat
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
