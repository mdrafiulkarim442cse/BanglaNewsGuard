# BanglaNewsGuard frontend - Windows 11 (PowerShell)
# Run from the project root:  powershell -ExecutionPolicy Bypass -File scripts\run-frontend.ps1
# Start the backend first (scripts\run-backend.ps1). First-time setup (once):  cd frontend ; npm install
Set-Location (Join-Path (Split-Path -Parent $PSScriptRoot) 'frontend')
if (-not (Test-Path node_modules)) {
  Write-Host "node_modules not found - installing first (once)..." -ForegroundColor Yellow
  npm.cmd install
  if ($LASTEXITCODE -ne 0) { Write-Host "ERROR: npm install failed. Is Node.js installed?" -ForegroundColor Red; exit 1 }
}
npm.cmd run dev
