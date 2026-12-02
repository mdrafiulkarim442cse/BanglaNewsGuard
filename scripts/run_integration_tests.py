"""Orchestrate live integration tests in both modes (Windows & Linux).

Starts the real backend + real Vite dev frontend, waits for them,
runs tests/integration_live.py cases, stops both servers, prints a
summary. Usage (from the project root, in the venv):
    python scripts/run_integration_tests.py

Modes:
  no-model    -- backend pointed at missing model files (env overrides)
  real-model  -- backend with the real Milestone 2 production models
                 trained on BanglaFakeNews2025 v3
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT))
sys.path.insert(0, str(PROJECT_ROOT / "tests"))

from integration_live import run_cases  # noqa: E402

BACKEND = "http://127.0.0.1:8000"
FRONTEND = "http://127.0.0.1:5173"
TMP_DIR = Path(tempfile.gettempdir())


def _venv_python() -> Path:
    if os.name == "nt":
        cand = PROJECT_ROOT / ".venv" / "Scripts" / "python.exe"
    else:
        cand = PROJECT_ROOT / ".venv" / "bin" / "python"
    return cand if cand.exists() else Path(sys.executable)


def _npm_exe() -> str:
    return "npm.cmd" if os.name == "nt" else "npm"


def wait_up(url, timeout=30):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=3) as r:
                if r.status == 200:
                    return True
        except Exception:
            time.sleep(1)
    return False


def run_mode(mode):
    print(f"\n===== MODE: {mode} =====")
    env = dict(os.environ)
    db_path = TMP_DIR / f"bng-int-{mode}.db"
    try:
        db_path.unlink()
    except FileNotFoundError:
        pass
    env["BNG_DB_PATH"] = str(db_path)
    if mode == "no-model":
        missing = str(TMP_DIR / "bng-int-no-such-model.joblib")
        env["BNG_PRODUCTION_MODEL_PATH"] = missing
        env["BNG_RELATION_MODEL_PATH"] = missing
        env["BNG_MODEL_PATH"] = missing
    venv_python = _venv_python()
    be_log = open(TMP_DIR / f"bng-int-{mode}-be.log", "w", encoding="utf-8")
    fe_log = open(TMP_DIR / f"bng-int-{mode}-fe.log", "w", encoding="utf-8")
    backend = subprocess.Popen(
        [str(venv_python), "-m", "uvicorn", "backend.app.main:app",
         "--host", "127.0.0.1", "--port", "8000"],
        cwd=PROJECT_ROOT, env=env,
        stdout=be_log, stderr=subprocess.STDOUT)
    frontend = subprocess.Popen(
        [_npm_exe(), "run", "dev", "--", "--port", "5173", "--host", "127.0.0.1"],
        cwd=PROJECT_ROOT / "frontend",
        stdout=fe_log, stderr=subprocess.STDOUT)
    try:
        if not wait_up(BACKEND + "/api/health", timeout=35):
            print("Backend did not come up; see log.")
            return [{"name": "backend startup", "mode": mode, "result": "FAIL", "detail": "no health response in 35s"}]
        if not wait_up(FRONTEND + "/", timeout=35):
            print("Frontend did not come up; see log.")
            return [{"name": "frontend startup", "mode": mode, "result": "FAIL", "detail": "no response in 35s"}]
        return run_cases(FRONTEND, BACKEND, mode)
    finally:
        for proc in (frontend, backend):
            proc.terminate()
            try:
                proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                proc.kill()
        be_log.close()
        fe_log.close()


def main():
    all_results = []
    for mode in ("no-model", "real-model"):
        all_results.extend(run_mode(mode))
    passed = sum(1 for r in all_results if r["result"] == "PASS")
    failed = [r for r in all_results if r["result"] != "PASS"]
    print(f"\n===== SUMMARY: {passed} passed, {len(failed)} failed, {len(all_results)} total =====")
    for r in failed:
        print(f"  FAILED: [{r['mode']}] {r['name']} -- {r['detail']}")
    (TMP_DIR / "bng-integration-results.json").write_text(
        json.dumps(all_results, ensure_ascii=False, indent=2), encoding="utf-8")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
