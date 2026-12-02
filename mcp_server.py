"""BanglaNewsGuard MCP server.

Exposes the trained Bangla fake-news models to MCP clients (Claude
Desktop, VS Code, and any other MCP host) as tools, reusing the exact
same Predictor, models, and SQLite history as the FastAPI backend —
no second copy of the prediction logic, and no model retraining.

Tools:
    analyze_news   — Fake/Real verdict + headline-content relation,
                      explanations and uncertainty warnings.
    get_model_metrics — holdout metrics for both modules (compact).
    get_health     — server/model/database status.
    get_history    — recent analyses from the local SQLite history.
    get_statistics — counts from the local SQLite history.

Run from the project root (in the project venv):
    python mcp_server.py                      # stdio (Claude Desktop)
    python mcp_server.py --transport streamable-http --port 8001

The server loads both .joblib models once at startup. If a model
file is missing it still starts, get_health reports "degraded", and
analyze_news fails with a clear error — it never invents a
prediction. History is stored ONLY in the local SQLite file, exactly
like the FastAPI backend; nothing leaves the machine.

Input limits mirror the API: headline <= 500 chars, content <=
20,000 chars. Empty headline AND content is rejected.
"""
from __future__ import annotations

import argparse
import json
import logging
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

# stdio transport speaks MCP on stdout: nothing may print there.
# All logs go to stderr.
logging.basicConfig(level=logging.INFO, stream=sys.stderr)
logger = logging.getLogger("banglanewsguard.mcp")

from mcp.server.fastmcp import FastMCP  # noqa: E402

from backend.app.config import Settings  # noqa: E402
from backend.app.db import init_db, make_engine, make_session_factory  # noqa: E402
from backend.app.services.history import (  # noqa: E402
    get_statistics as _history_statistics,
    list_history,
    save_analysis,
)
from backend.app.services.predictor import (  # noqa: E402
    ModelNotLoadedError,
    Predictor,
)

MAX_HEADLINE_CHARS = 500
MAX_CONTENT_CHARS = 20_000
DISCLAIMER = "This is an automated ML prediction, not independent fact verification."

settings = Settings()
predictor = Predictor(
    settings.production_path, settings.relation_path, settings.model_path
)
engine = make_engine(settings.db_path)
session_factory = make_session_factory(engine)
init_db(engine)
if predictor.load():
    logger.info("MCP server: models loaded.")
else:
    logger.warning(
        "MCP server: starting without a trained model. "
        "Train it with: python -m ml.experiments (needs the dataset in data/raw/)."
    )

mcp = FastMCP("BanglaNewsGuard")


def _jsonable(value):
    """Guarantee JSON-serializable tool output (no numpy types leak)."""
    return json.loads(json.dumps(value, default=str, ensure_ascii=False))


def _excerpt(text: str, limit: int = 200) -> str:
    text = (text or "").strip()
    return text if len(text) <= limit else text[:limit] + "…"


def _load_evaluation_json(name: str):
    path = PROJECT_ROOT / "ml" / "reports" / name
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return None


def _load_metadata_json(name: str):
    path = PROJECT_ROOT / "ml" / "artifacts" / name
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return None


def _split_number(report: dict | None, split: str, model: str, key: str):
    try:
        return report["splits"][split][model][key]
    except Exception:
        return None


@mcp.tool()
def analyze_news(headline: str = "", content: str = "") -> dict:
    """Analyze a Bangla news article.

    Returns a Fake/Real verdict (fake_like / real_like) with the model
    score and probabilities, the headline-content relation
    (related / unrelated) with its own score and mismatch warning,
    word-level explanations for both models, and uncertainty warnings.

    Provide a headline, article content, or both. Headline max 500
    characters, content max 20,000 characters. The result is an
    automated model prediction, not independent verification of the
    news claim — always say so when you show it to a user.
    """
    headline = (headline or "").strip()
    content = (content or "").strip()
    if not headline and not content:
        raise ValueError("Provide a headline or article content (or both).")
    if len(headline) > MAX_HEADLINE_CHARS:
        raise ValueError(
            f"Headline is {len(headline)} characters; the limit is {MAX_HEADLINE_CHARS}."
        )
    if len(content) > MAX_CONTENT_CHARS:
        raise ValueError(
            f"Content is {len(content)} characters; the limit is {MAX_CONTENT_CHARS}."
        )
    try:
        result = predictor.predict(headline or None, content or None)
    except ModelNotLoadedError as exc:
        raise RuntimeError(str(exc))
    except ValueError as exc:
        raise ValueError(str(exc))

    history_id = None
    if settings.history_enabled:
        try:
            with session_factory() as session:
                record = save_analysis(
                    session,
                    headline=headline or None,
                    content=" ".join(p for p in [headline, content] if p),
                    prediction_result=result,
                )
                history_id = record.id
        except Exception as exc:  # history must never block a prediction
            logger.warning("Could not save analysis to history: %s", type(exc).__name__)

    out = {
        "prediction": result["prediction"],
        "display_label": result["display_label"],
        "model_score": result.get("model_score"),
        "probabilities": result.get("probabilities"),
        "model": result.get("model"),
        "model_version": result.get("model_version"),
        "model_calibration_method": result.get("model_calibration_method"),
        "prediction_status": result.get("prediction_status", "Normal prediction"),
        "prediction_statuses": result.get("prediction_statuses", ["Normal prediction"]),
        "relation": result.get("relation"),
        "relation_model": result.get("relation_model"),
        "relation_model_version": result.get("relation_model_version"),
        "relation_model_prediction": result.get("relation_model_prediction"),
        "lexical_overlap_score": result.get("lexical_overlap_score"),
        "possible_mismatch_warning": result.get("possible_mismatch_warning"),
        "explanation_fake_real": result.get("explanation_fake_real"),
        "explanation_relation": result.get("explanation_relation"),
        "explanation_summary_en": result.get("explanation_summary_en"),
        "explanation_summary_bn": result.get("explanation_summary_bn"),
        "uncertainty": result.get("uncertainty"),
        "uncertainty_warning": result.get("uncertainty_warning"),
        "history_id": history_id,
        "requires_verification": True,
        "disclaimer": result.get("disclaimer", DISCLAIMER),
    }
    return _jsonable(out)


@mcp.tool()
def get_model_metrics() -> dict:
    """Real holdout metrics for both models (compact summary).

    Module A (Fake/Real, fake-real-v3-sigmoid, Platt-calibrated
    LogReg): 95.24% accuracy on the random stratified holdout
    (n=798), ECE 0.0181. Module B (headline-content relation,
    relation-paired-v2 LogReg): 98.62% accuracy (n=798).
    Random-split numbers measure same-publisher performance only:
    on the canonical source-grouped split Module A falls to 29.17%,
    so these numbers do not generalise to unseen publishers.
    """
    fake_real = _load_evaluation_json("fake_real_evaluation.json")
    relation = _load_evaluation_json("relation_evaluation.json")
    prod_meta = _load_metadata_json("fake_real_production.metadata.json")
    calibration = _load_evaluation_json("calibration_report.json")
    if fake_real is None:
        return {
            "status": "no_model",
            "notes": [
                "No evaluation report is available yet. Train with: "
                "python -m ml.experiments (needs the dataset in data/raw/)."
            ],
        }
    prod_eval = (prod_meta or {}).get("evaluation_metrics", {}).get(
        "random_calibrated_holdout", {})
    cal_platt = ((calibration or {}).get("calibration_comparison", {})
                 .get("platt_sigmoid", {}))
    return _jsonable({
        "status": "ok",
        "models": {
            "fake_real": {
                "loaded": predictor.loaded,
                "model": predictor.model_name,
                "version": predictor.model_version,
                "calibration_method": (
                    (prod_meta or {}).get("hyperparameters", {})
                    .get("calibration_method")
                ),
                "production_artifact": "fake_real_production.joblib",
            },
            "relation": {
                "loaded": predictor.relation_loaded,
                "version": predictor.relation_model_version,
                "production_artifact": "headline_consistency.joblib",
            },
        },
        "fake_real_accuracy": {
            # Promoted calibrated production model (fake-real-v3-sigmoid).
            "random_stratified_calibrated": prod_eval.get("accuracy"),
            "random_stratified_calibrated_ece": prod_eval.get("ece"),
            "random_stratified_calibrated_brier": prod_eval.get("brier_score"),
            "random_stratified_calibrated_log_loss": prod_eval.get("log_loss"),
            "time_ece_calibrated": (
                cal_platt.get("time_test", {}).get("ece")),
            # Uncalibrated tuned LogReg, for reference.
            "random_stratified_logreg_tuned": _split_number(
                fake_real, "random_stratified", "logreg_reg_tuned", "accuracy"),
            "near_duplicate_grouped": _split_number(
                fake_real, "near_duplicate_grouped", "logreg_reg_tuned", "accuracy"),
            "source_grouped_domain": _split_number(
                fake_real, "source_grouped_domain", "logreg_reg_tuned", "accuracy"),
            "time_based": _split_number(
                fake_real, "time_based", "logreg_reg_tuned", "accuracy"),
            "n_test_random": _split_number(
                fake_real, "random_stratified", "logreg_reg_tuned", "n_test"),
        },
        "relation_accuracy": {
            "random_stratified": _split_number(
                relation, "random_stratified", "logreg_relation", "accuracy"),
            "source_grouped_domain": _split_number(
                relation, "source_grouped_domain", "logreg_relation", "accuracy"),
            "time_based": _split_number(
                relation, "time_based", "logreg_relation", "accuracy"),
            "n_test_random": _split_number(
                relation, "random_stratified", "logreg_relation", "n_test"),
        },
        "notes": [
            "Metrics are holdout metrics (seed 42). Random-split numbers "
            "measure same-publisher performance only; see the canonical "
            "source-grouped split for generalization limits.",
            "Full reports: ml/reports/fake_real_evaluation.json, "
            "ml/reports/relation_evaluation.json and "
            "ml/reports/calibration_report.json.",
        ],
    })


@mcp.tool()
def get_health() -> dict:
    """Server, model, and database status. Use it to check the MCP server is ready before analyzing."""
    return {
        "status": "ok" if predictor.loaded else "degraded",
        "service": "BanglaNewsGuard",
        "model_loaded": predictor.loaded,
        "relation_loaded": predictor.relation_loaded,
        "model": predictor.model_name if predictor.loaded else None,
        "model_version": predictor.model_version if predictor.loaded else None,
        "relation_model_version": (
            predictor.relation_model_version if predictor.relation_loaded else None
        ),
        "database": "ok",
    }


@mcp.tool()
def get_history(limit: int = 10, offset: int = 0) -> dict:
    """Recent BanglaNewsGuard analyses from the local SQLite history (newest first).

    Each item has an id, headline, a 200-character excerpt, prediction,
    display label, model score, and creation time. History lives only
    on this machine; nothing is uploaded anywhere.
    """
    if limit < 1 or limit > 100:
        raise ValueError("limit must be between 1 and 100.")
    if offset < 0:
        raise ValueError("offset must be 0 or more.")
    with session_factory() as session:
        total, rows = list_history(session, limit=limit, offset=offset)
        return _jsonable({
            "total": total,
            "items": [
                {
                    "id": r.id,
                    "headline": r.headline,
                    "text_excerpt": _excerpt(r.content),
                    "prediction": r.prediction,
                    "display_label": r.display_label,
                    "model_score": r.model_score,
                    "model_version": r.model_version,
                    "created_at": r.created_at.isoformat() if r.created_at else None,
                }
                for r in rows
            ],
        })


@mcp.tool()
def get_statistics() -> dict:
    """Counts from the local analysis history: total analyses, fake-like vs real-like, average score, last analysis time."""
    with session_factory() as session:
        stats = _history_statistics(session)
    if stats.get("last_analyzed_at") is not None:
        stats["last_analyzed_at"] = stats["last_analyzed_at"].isoformat()
    return _jsonable(stats)


def main() -> None:
    parser = argparse.ArgumentParser(description="BanglaNewsGuard MCP server")
    parser.add_argument(
        "--transport",
        choices=["stdio", "streamable-http"],
        default="stdio",
        help="stdio for Claude Desktop / VS Code (default); "
             "streamable-http to serve over HTTP.",
    )
    parser.add_argument("--host", default="127.0.0.1",
                        help="Host for streamable-http (default 127.0.0.1).")
    parser.add_argument("--port", type=int, default=8001,
                        help="Port for streamable-http (default 8001).")
    args = parser.parse_args()
    if args.transport == "stdio":
        mcp.run(transport="stdio")
    else:
        mcp.run(transport="streamable-http", host=args.host, port=args.port)


if __name__ == "__main__":
    main()
