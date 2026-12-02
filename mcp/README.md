# BanglaNewsGuard MCP server

Exposes the trained Bangla fake-news models to MCP clients (Claude
Desktop, VS Code, and any other MCP host) as tools. It reuses the
exact same `Predictor`, models, and SQLite history as the FastAPI
backend — no second copy of the prediction logic, and no model
retraining. The server is `mcp_server.py` in the project root.

## Tools

| Tool | What it does |
|---|---|
| `analyze_news` | Fake/Real verdict + headline–content relation, explanations, uncertainty warnings. Args: `headline` (max 500 chars), `content` (max 20,000 chars), at least one required. The analysis is also saved to the local history, like `POST /api/analyze`. |
| `get_model_metrics` | Compact holdout metrics: Module A 95.24% (random, calibrated fake-real-v3-sigmoid), Module B 98.62% (random), plus source-grouped and time-based numbers and the generalization warning. |
| `get_health` | Server/model/database status. Call it first to check the server is ready. |
| `get_history` | Recent analyses from the local SQLite history, newest first (`limit` 1–100, default 10). |
| `get_statistics` | Total analyses, fake-like vs real-like counts, average score, last analysis time. |

Every `analyze_news` result carries the notice that it is an
automated model prediction, not independent verification of the news
claim. When you show a result to a user, always repeat that.

## Install (Windows, PowerShell)

```powershell
# from the project root, in the project venv
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r ml/requirements.txt
pip install -r backend/requirements.txt
pip install -r mcp/requirements.txt
```

The models (`ml/artifacts/*.joblib`) are already in the repo, so no
training step is needed. If a model file is missing the server still
starts, `get_health` reports `"degraded"`, and `analyze_news` fails
with a clear error — it never invents a prediction.

## Run

```powershell
# stdio transport (for Claude Desktop / VS Code) — default
python mcp_server.py

# or over HTTP on localhost:8001
python mcp_server.py --transport streamable-http --port 8001
```

## Connect Claude Desktop

Edit `%APPDATA%\Claude\claude_desktop_config.json` and add:

```json
{
  "mcpServers": {
    "banglanewsguard": {
      "command": "C:\\path\\to\\BanglaNewsGuard\\.venv\\Scripts\\python.exe",
      "args": ["C:\\path\\to\\BanglaNewsGuard\\mcp_server.py"]
    }
  }
}
```

Replace both paths with your real project location, then restart
Claude Desktop. Ask it something like: "Use BanglaNewsGuard to
check this headline and article — is it fake?" It should call
`analyze_news` and show the verdict, relation, and explanation.

## Connect VS Code

Create `.vscode/mcp.json` in the project (or your user settings):

```json
{
  "servers": {
    "banglanewsguard": {
      "type": "stdio",
      "command": "${workspaceFolder}\\.venv\\Scripts\\python.exe",
      "args": ["${workspaceFolder}\\mcp_server.py"]
    }
  }
}
```

## Notes & limits

- Same input limits as the API: headline max 500 characters,
  content max 20,000 characters; empty headline AND content is
  rejected (the tool raises an error, it does not guess).
- History is stored ONLY in the local SQLite file
  (`backend/data/app.db`), exactly like the FastAPI backend. Nothing
  leaves the machine. Set `BNG_HISTORY_ENABLED=0` to disable saving.
- Model paths can be overridden with the same environment variables
  as the backend: `BNG_PRODUCTION_MODEL_PATH`,
  `BNG_RELATION_MODEL_PATH`, `BNG_MODEL_PATH`, `BNG_DB_PATH`.
- `mcp_server.py` logs to stderr only. Nothing may print to stdout
  while using the stdio transport, or the MCP protocol breaks.
- For other people to use the MCP server over the internet it must
  be hosted (e.g. the streamable-http mode behind a server) — that
  is a separate deployment step, not covered here.
