"""Backend settings.

All settings come from the environment with safe local defaults.
No secret is read here, and no setting value is ever returned in
an API response -- error messages stay generic.
"""
from __future__ import annotations

import json
import os
from dataclasses import dataclass, field
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]


def load_branding() -> dict:
    """Load canonical project branding/version metadata from branding.json."""
    defaults = {
        "projectName": "BanglaNewsGuard",
        "projectDescription": "An Explainable Machine Learning-Based Bangla Fake News Detection System",
        "developerName": "Md. Rafiul Karim",
        "developerRole": "Student & Project Developer",
        "developerCredit": "Designed & Developed by Md. Rafiul Karim",
        "version": "1.0.0",
        "displayVersion": "v1.0",
        "copyrightNotice": "© 2026 Md. Rafiul Karim. All rights reserved.",
        "projectType": "Final Year Design Project (FYDP)",
    }
    try:
        path = PROJECT_ROOT / "branding.json"
        if path.exists():
            data = json.loads(path.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                defaults.update({k: v for k, v in data.items() if v})
    except Exception:
        pass
    return defaults


BRANDING = load_branding()
APP_VERSION = str(BRANDING.get("version", "1.0.0"))
DISPLAY_VERSION = str(BRANDING.get("displayVersion", "v1.0"))
# Milestone-2/3 production artifacts (preferred).
DEFAULT_PRODUCTION_PATH = PROJECT_ROOT / "ml" / "artifacts" / "fake_real_production.joblib"
DEFAULT_RELATION_PATH = PROJECT_ROOT / "ml" / "artifacts" / "relation.joblib"
# Legacy single-model artifact (fallback for Fake/Real only).
DEFAULT_MODEL_PATH = PROJECT_ROOT / "ml" / "artifacts" / "model.joblib"
# Fallback location some setups call "models/".
FALLBACK_MODEL_PATH = PROJECT_ROOT / "ml" / "models" / "model.joblib"
# On Vercel the filesystem is read-only except /tmp, so the SQLite
# file must live there. History on Vercel is therefore ephemeral:
# each function instance has its own /tmp, and nothing persists
# between deployments. Set BNG_DB_PATH explicitly to override.
DEFAULT_DB_PATH = (
    Path("/tmp/banglanewsguard.db")
    if os.environ.get("VERCEL") == "1"
    else PROJECT_ROOT / "backend" / "data" / "app.db"
)


def _optional_path_env(name: str) -> Path | None:
    raw = os.environ.get(name, "").strip()
    return Path(raw) if raw else None


@dataclass
class Settings:
    production_path: Path = field(default_factory=lambda: Path(
        os.environ.get("BNG_PRODUCTION_MODEL_PATH", str(DEFAULT_PRODUCTION_PATH))))
    relation_path: Path = field(default_factory=lambda: Path(
        os.environ.get("BNG_RELATION_MODEL_PATH", str(DEFAULT_RELATION_PATH))))
    model_path: Path = field(default_factory=lambda: Path(
        os.environ.get("BNG_MODEL_PATH", str(DEFAULT_MODEL_PATH))))
    fallback_model_path: Path = FALLBACK_MODEL_PATH
    fake_dataset_path: Path | None = field(default_factory=lambda: _optional_path_env("BNG_FAKE_DATASET_PATH"))
    real_dataset_path: Path | None = field(default_factory=lambda: _optional_path_env("BNG_REAL_DATASET_PATH"))
    rate_limit_per_minute: int = int(os.environ.get("BNG_RATE_LIMIT_PER_MINUTE", "30"))
    db_path: Path = field(default_factory=lambda: Path(
        os.environ.get("BNG_DB_PATH", str(DEFAULT_DB_PATH))))
    frontend_dist_dir: Path = field(default_factory=lambda: Path(
        os.environ.get("BNG_FRONTEND_DIST_DIR", str(PROJECT_ROOT / "frontend" / "dist"))))
    frontend_origin: str = os.environ.get(
        "BNG_FRONTEND_ORIGIN",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:8000,http://127.0.0.1:8000",
    )
    host: str = os.environ.get("BNG_HOST", "127.0.0.1")
    port: int = int(os.environ.get("BNG_PORT", "8000"))
    max_headline_chars: int = 500
    max_content_chars: int = 20000
    # History is stored ONLY in the local SQLite file (see the history
    # policy in the project README). No data leaves the machine.
    history_enabled: bool = os.environ.get("BNG_HISTORY_ENABLED", "1") == "1"

    def resolve_model_path(self) -> Path | None:
        """Return the first existing model path, else the primary path.

        The returned path is used internally only -- never in responses.
        """
        if self.model_path.exists():
            return self.model_path
        if self.fallback_model_path.exists():
            return self.fallback_model_path
        return self.model_path
