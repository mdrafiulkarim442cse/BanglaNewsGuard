"""Model loading + prediction. No database code lives here.

Loads the Milestone-2 production artifacts when present:
  - ml/artifacts/fake_real_production.joblib (Fake/Real, LogReg)
  - ml/artifacts/relation.joblib            (Related/Unrelated, LogReg)
and falls back to the legacy ml/artifacts/model.joblib for Fake/Real
when the production artifact is absent (relation is then unavailable).

If no model file exists at all, the predictor stays unloaded and the
API answers 503 -- it never invents a prediction.
"""
from __future__ import annotations

import json
import logging
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[3]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from ml.predict_v2 import predict_all  # noqa: E402

logger = logging.getLogger("banglanewsguard.predictor")

DISCLAIMER = "This is an automated ML prediction, not independent fact verification."


class ModelNotLoadedError(RuntimeError):
    pass


def _load_joblib(path: Path):
    import joblib

    return joblib.load(path)


def _read_metadata(path: Path) -> dict:
    try:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    except Exception:
        return {}


class Predictor:
    def __init__(self, production_path: Path, relation_path: Path, legacy_path: Path | None = None):
        self.production_path = Path(production_path)
        self.relation_path = Path(relation_path)
        self.legacy_path = Path(legacy_path) if legacy_path else None
        self.fake_real_model = None
        self.relation_model = None
        self.model_name = "Logistic Regression"
        self.model_version: str | None = None
        self.relation_model_version: str | None = None
        self.fake_real_meta: dict = {}
        self.relation_meta: dict = {}
        self.loaded_artifact_name: str | None = None
        self.loaded_relation_artifact_name: str | None = None
        self.loaded = False
        self.relation_loaded = False
        self.error: str | None = None

    def load(self) -> bool:
        """Load both models. Returns True if Fake/Real loaded (relation optional)."""
        loaded_fr = False
        for path in (self.production_path, self.legacy_path):
            if path is None or not path.exists():
                continue
            try:
                self.fake_real_model = _load_joblib(path)
                if path.name == "model.joblib":
                    meta = _read_metadata(path.parent / "model_metadata.json")
                else:
                    meta = _read_metadata(path.parent / (path.stem + ".metadata.json"))
                self.fake_real_meta = meta
                self.model_version = meta.get("model_version") or meta.get("version")
                self.loaded_artifact_name = path.name
                loaded_fr = True
                logger.info("Fake/Real model loaded from %s", path.name)
                break
            except Exception as exc:
                logger.warning("Failed to load %s: %s", path, type(exc).__name__)
        if not loaded_fr:
            self.error = "model file not found"
            logger.warning("No Fake/Real model found; running degraded (no predictions).")
            return False
        self.loaded = True
        try:
            rel_candidates = [self.relation_path]
            if self.relation_path.name == "relation.joblib":
                alt = self.relation_path.parent / "headline_consistency.joblib"
                rel_candidates = [self.relation_path, alt]
            for rpath in rel_candidates:
                if rpath.exists():
                    self.relation_model = _load_joblib(rpath)
                    meta = _read_metadata(rpath.parent / (rpath.stem + ".metadata.json"))
                    self.relation_meta = meta
                    self.relation_model_version = meta.get("model_version") or meta.get("version")
                    self.loaded_relation_artifact_name = rpath.name
                    self.relation_loaded = True
                    logger.info("Relation model loaded from %s.", rpath.name)
                    break
            if not self.relation_loaded:
                logger.warning("Relation model not found; /api/analyze will return Fake/Real only.")
        except Exception as exc:
            logger.warning("Relation model failed to load: %s", type(exc).__name__)
        self.error = None
        return True

    def predict(self, headline: str | None, content: str | None) -> dict:
        """Return the full dual-model prediction dict. Raises ModelNotLoadedError / ValueError."""
        if not self.loaded or self.fake_real_model is None:
            raise ModelNotLoadedError(
                "The trained model is not available. Train the model "
                "first (python -m ml.experiments) and restart the backend."
            )
        result = predict_all(headline, content, self.fake_real_model, self.relation_model)
        result["model"] = self.model_name
        result["model_version"] = self.model_version
        hp = (self.fake_real_meta or {}).get("hyperparameters", {})
        result["model_calibration_method"] = hp.get("calibration_method", "none")
        if self.relation_model is not None:
            result["relation_model"] = self.model_name
            result["relation_model_version"] = self.relation_model_version
        return result
