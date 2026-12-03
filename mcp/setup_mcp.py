"""One-click MCP setup for BanglaNewsGuard (Windows).

Run by setup_mcp.bat (double-click it in the project root). It writes
the BanglaNewsGuard MCP server into the Claude Desktop config, keeping
any other MCP servers already configured there.

It never deletes anything: the existing config is backed up to
claude_desktop_config.json.bak first. If the config is broken JSON,
it is backed up and a fresh one is written.

After this runs: restart Claude Desktop, then ask it to check a
Bangla news article with BanglaNewsGuard.
"""
from __future__ import annotations

import json
import os
import shutil
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
VENV_PYTHON = PROJECT_ROOT / ".venv" / "Scripts" / "python.exe"
MCP_SERVER = PROJECT_ROOT / "mcp_server.py"


def main() -> int:
    appdata = os.environ.get("APPDATA")
    if not appdata:
        print("ERROR: %APPDATA% not found. Run this on Windows.")
        return 1
    config_path = Path(appdata) / "Claude" / "claude_desktop_config.json"
    config_path.parent.mkdir(parents=True, exist_ok=True)

    config: dict = {}
    if config_path.exists():
        try:
            config = json.loads(config_path.read_text(encoding="utf-8"))
            if not isinstance(config, dict):
                raise ValueError("config is not a JSON object")
        except Exception:
            backup = config_path.with_suffix(".json.bak")
            shutil.copy2(config_path, backup)
            print(f"Existing config was broken JSON; backed up to {backup}")
            config = {}
        else:
            shutil.copy2(config_path, config_path.with_suffix(".json.bak"))

    servers = config.setdefault("mcpServers", {})
    if not isinstance(servers, dict):
        servers = config["mcpServers"] = {}
    servers["banglanewsguard"] = {
        "command": str(VENV_PYTHON),
        "args": [str(MCP_SERVER)],
    }
    config_path.write_text(
        json.dumps(config, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print(f"Project: {PROJECT_ROOT}")
    print(f"Python:  {VENV_PYTHON}")
    print(f"Server:  {MCP_SERVER}")
    if not VENV_PYTHON.exists():
        print("WARNING: .venv python not found yet — run setup_mcp.bat "
              "(it creates the venv first).")
    print(f"Config written: {config_path}")
    print("Done! Restart Claude Desktop, then ask it to check a Bangla "
          "news article with BanglaNewsGuard.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
