# BanglaNewsGuard backend - Windows 11 (PowerShell)
# Run from the project root:  powershell -ExecutionPolicy Bypass -File scripts\run-backend.ps1
# First-time setup (once):  python -m venv .venv ; .venv\Scripts\Activate.ps1 ; pip install -r ml\requirements.txt ; pip install -r backend\requirements.txt
Set-Location (Split-Path -Parent $PSScriptRoot)
if (-not (Test-Path .venv\Scripts\Activate.ps1)) {
  Write-Host "ERROR: .venv not found. Create it first: python -m venv .venv ; .venv\Scripts\Activate.ps1 ; pip install -r ml\requirements.txt ; pip install -r backend\requirements.txt" -ForegroundColor Red
  exit 1
}
.venv\Scripts\Activate.ps1
uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
