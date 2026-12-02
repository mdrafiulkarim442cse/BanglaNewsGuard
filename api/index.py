"""Vercel serverless entrypoint for the BanglaNewsGuard FastAPI backend.

Vercel's Python runtime supports ASGI apps natively: a file at
``api/index.py`` that exports ``app`` handles requests to ``/api/*``,
so no adapter (e.g. Mangum) is needed. This reuses the exact same
FastAPI app as the local uvicorn server -- same routes, same
validation, same fail-closed behaviour when no model is loaded.

Serving dependencies only (see api/requirements.txt): pandas,
matplotlib and openpyxl are training-only and are deliberately NOT
included, which keeps the function bundle (~215 MB) under Vercel's
500 MB Python bundle limit.
"""
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[1]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.app.main import app  # noqa: E402,F401  (Vercel imports `app`)
