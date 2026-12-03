@echo off
REM BanglaNewsGuard MCP — one-click setup (Windows).
REM Double-click this file in the project root. It creates .venv if
REM needed, installs the requirements, and writes the MCP server into
REM the Claude Desktop config (other servers are kept).
REM After it finishes: restart Claude Desktop.
cd /d %~dp0
python --version >nul 2>&1
if errorlevel 1 (
    echo Python paini. Python 3.11 ba 3.12 install kore abar chalao.
    pause
    exit /b 1
)
if not exist .venv\Scripts\python.exe (
    echo Creating .venv ...
    python -m venv .venv
)
echo Installing requirements ...
.venv\Scripts\python.exe -m pip install --upgrade pip
.venv\Scripts\python.exe -m pip install -r ml\requirements.txt -r backend\requirements.txt -r mcp\requirements.txt
if errorlevel 1 (
    echo Install-e somossa hoyeche. Uporer error-ta dekhe abar chalao.
    pause
    exit /b 1
)
echo Writing Claude Desktop config ...
.venv\Scripts\python.exe mcp\setup_mcp.py
pause
