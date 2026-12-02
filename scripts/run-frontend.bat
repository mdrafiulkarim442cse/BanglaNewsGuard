@echo off
REM BanglaNewsGuard frontend - Windows 11
REM Start the backend first (scripts\run-backend.bat).
REM NOTE: uses npm.cmd on purpose - plain "npm" in PowerShell resolves to
REM npm.ps1, which Windows blocks when the execution policy is Restricted.
REM cmd.exe never has that problem, and neither does npm.cmd in PowerShell.
cd /d %~dp0..\frontend
if not exist node_modules (
  echo node_modules not found - installing first (once)...
  call npm.cmd install
  if errorlevel 1 (
    echo ERROR: npm install failed. Is Node.js installed? Check: node --version
    pause
    exit /b 1
  )
)
call npm.cmd run dev
