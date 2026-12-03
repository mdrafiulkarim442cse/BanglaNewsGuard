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

from ml.explain import (  # noqa: E402
    assess_relation_triage,
    compute_headline_content_overlap,
    explain_prediction,
)
from ml.predict_v2 import _is_paired_pipeline, _label_block, predict_all  # noqa: E402
from ml.preprocess import clean_bangla_text, combine_text  # noqa: E402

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

    def predict_relation(self, headline: str | None, content: str | None) -> dict:
        """Return the relation-only analysis for POST /api/relation.

        Runs only the headline-content relation model plus the lexical
        overlap / triage logic from ml.predict_v2, so it works even
        when the Fake/Real model is unavailable. Raises
        ModelNotLoadedError when no relation model is loaded and
        ValueError on empty input -- never fabricates a verdict.
        """
        if not self.relation_loaded or self.relation_model is None:
            raise ModelNotLoadedError(
                "The relation model is not available. Train the model "
                "first (python -m ml.experiments) and restart the backend."
            )
        text = combine_text(headline, content)
        if not text:
            raise ValueError("Provide a headline or article content (or both).")

        overlap = compute_headline_content_overlap(headline, content)
        lexical_overlap_score = overlap.get("lexical_overlap_score")
        mismatch_warning_obj = {
            "triggered": bool(overlap.get("possible_mismatch_warning")),
            "lexical_overlap_score": lexical_overlap_score,
            "overlap_threshold": overlap.get("overlap_threshold"),
            "word_overlap": overlap.get("word_overlap"),
            "stem_overlap": overlap.get("stem_overlap"),
            "char3_overlap": overlap.get("char3_overlap"),
            "matched_terms": overlap.get("matched_terms", []),
            "missing_terms": overlap.get("missing_terms", []),
            "matched_digits": overlap.get("matched_digits", []),
            "missing_digits": overlap.get("missing_digits", []),
            "message": overlap.get("warning_message", ""),
            "message_bn": overlap.get("warning_message_bn", ""),
        }

        rel_input = (
            {"headline": clean_bangla_text(headline or ""), "content": clean_bangla_text(content or "")}
            if _is_paired_pipeline(self.relation_model)
            else text
        )
        relation = _label_block(
            self.relation_model,
            rel_input,
            {1: "related", 0: "unrelated"},
            {1: "related", 0: "unrelated"},
        )
        relation_model_prediction = relation["prediction"]
        relation["display_label"] = "সম্পর্কিত" if relation["label"] == 1 else "অসম্পর্কিত"
        relation["relation_model_prediction"] = relation_model_prediction
        relation["lexical_overlap_score"] = lexical_overlap_score
        relation["possible_mismatch_warning"] = bool(overlap.get("possible_mismatch_warning"))
        relation["overlap"] = overlap
        relation["mismatch_guard_triggered"] = bool(overlap.get("possible_mismatch_warning"))
        explanation_rel = explain_prediction(self.relation_model, rel_input)

        triage = assess_relation_triage(relation, overlap)
        relation.update(triage)

        return {
            "relation": relation,
            "relation_model": self.model_name,
            "relation_model_version": self.relation_model_version,
            "relation_model_prediction": relation_model_prediction,
            "lexical_overlap_score": lexical_overlap_score,
            "possible_mismatch_warning": mismatch_warning_obj,
            "explanation_relation": explanation_rel,
            "requires_verification": True,
            "disclaimer": DISCLAIMER,
            "headline": headline,
        }
