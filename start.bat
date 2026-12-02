@echo off
REM BanglaNewsGuard - one double-click to run everything (Windows 11)
REM First run: creates .venv and installs Python + frontend packages
REM automatically (takes a few minutes once, needs internet). After that,
REM start.bat just starts both servers. Runs in cmd.exe only, so the
REM PowerShell execution-policy error ("npm.ps1 cannot be loaded because
REM running scripts is disabled") can never happen here. No admin needed.
cd /d %~dp0

REM --- Find Python (python, or the py launcher) ---
set "PYCMD=python"
python --version >nul 2>&1
if errorlevel 1 (
  py --version >nul 2>&1
  if errorlevel 1 (
    echo ERROR: Python is not installed or not on PATH.
    echo Install Python 3.12 from python.org, tick "Add python.exe to PATH",
    echo close this window, then double-click start.bat again.
    pause
    exit /b 1
  )
  set "PYCMD=py"
)

REM --- First-time Python setup ---
if not exist .venv\Scripts\python.exe (
  echo First-time setup: creating Python virtual environment...
  %PYCMD% -m venv .venv
  if errorlevel 1 (
    echo ERROR: could not create .venv. Try again, or run manually:
    echo   %PYCMD% -m venv .venv
    pause
    exit /b 1
  )
  echo Installing Python packages (first run only, a few minutes)...
  .venv\Scripts\python.exe -m pip install -q --disable-pip-version-check --upgrade pip
  .venv\Scripts\python.exe -m pip install -r ml\requirements.txt -r backend\requirements.txt
  if errorlevel 1 (
    echo ERROR: pip install failed. Check your internet connection and
    echo double-click start.bat again.
    pause
    exit /b 1
  )
  echo Python setup done.
)

REM --- First-time frontend setup ---
if not exist frontend\node_modules (
  echo Installing frontend dependencies (first run only)...
  call npm.cmd --prefix frontend install
  if errorlevel 1 (
    echo ERROR: npm install failed. Is Node.js installed? Check: node --version
    pause
    exit /b 1
  )
)

REM --- Start both servers ---
echo Starting backend in a new window (http://127.0.0.1:8000) ...
start "BanglaNewsGuard backend" scripts\run-backend.bat
echo Waiting for the backend to load the models (about 15 seconds)...
timeout /t 15 /nobreak >nul

echo Starting frontend on http://127.0.0.1:5173 ...
echo If the page shows "Backend unavailable", wait a few seconds and refresh.
call npm.cmd run dev
