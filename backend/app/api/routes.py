"""API endpoints: /api/health, /api/model/metrics, /api/analyze,
/api/history, /api/statistics.

No file paths, environment values or secrets appear in any response.
"""
from __future__ import annotations

import csv
import io
import json
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal, Optional

from fastapi import APIRouter, HTTPException, Query, Request, Response

from ..config import BRANDING, DISPLAY_VERSION
from ..schemas import (
    AnalyzeRequest,
    AnalyzeResponse,
    DatasetSampleResponse,
    HealthResponse,
    HistoryItem,
    HistoryResponse,
    ModelMetricsResponse,
    NextSampleRequest,
    RelationResponse,
    SampleStatusResponse,
    StatisticsResponse,
)
from ..services.history import (
    delete_all_history,
    delete_history_item,
    export_history_rows,
    get_history_item,
    get_statistics,
    list_history,
    parse_details,
    save_analysis,
)
from ..services.predictor import ModelNotLoadedError
from ..services.sample_loader import EmptyDatasetError

router = APIRouter()


def _excerpt(text: str, limit: int = 200) -> str:
    text = (text or "").strip()
    return text if len(text) <= limit else text[:limit] + "…"


@router.get("/health", response_model=HealthResponse)
def health(request: Request):
    predictor = request.app.state.predictor
    return HealthResponse(
        status="ok" if predictor.loaded else "degraded",
        app_version=DISPLAY_VERSION,
        model_loaded=predictor.loaded,
        model=predictor.model_name if predictor.loaded else None,
        model_version=predictor.model_version if predictor.loaded else None,
        database="ok",
    )


@router.get("/status")
def service_status(request: Request):
    """Service metadata & readiness summary (previously served at root /)."""
    predictor = request.app.state.predictor
    return {
        "service": BRANDING["projectName"],
        "description": BRANDING["projectDescription"],
        "version": DISPLAY_VERSION,
        "developer": BRANDING["developerName"],
        "copyright": BRANDING["copyrightNotice"],
        "status": "ok" if predictor.loaded else "degraded",
        "model_loaded": predictor.loaded,
    }


def _load_evaluation_json(name: str):
    path = Path(__file__).resolve().parents[3] / "ml" / "reports" / name
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return None


@router.get("/model/metrics", response_model=ModelMetricsResponse)
def model_metrics(request: Request):
    """Real holdout, calibration, length-bias, matching & selection metrics (never invented)."""
    predictor = request.app.state.predictor
    fake_real = _load_evaluation_json("fake_real_evaluation.json")
    relation = _load_evaluation_json("relation_evaluation.json")
    length_bias = _load_evaluation_json("length_bias_evaluation.json")
    synthetic_stress = _load_evaluation_json("synthetic_stress_report.json")
    calibration = _load_evaluation_json("calibration_report.json")
    headline_matching = _load_evaluation_json("headline_matching_analysis.json")
    thresholds = _load_evaluation_json("calibration_thresholds.json")
    model_selection = _load_evaluation_json("model_selection_report.json")
    dataset_audit = _load_evaluation_json("dataset_audit.json")
    if not predictor.loaded or fake_real is None:
        return ModelMetricsResponse(
            status="no_model",
            models={
                "fake_real": {"loaded": predictor.loaded, "model": predictor.model_name,
                              "version": predictor.model_version, "prediction_status": "Model unavailable"},
                "relation": {"loaded": predictor.relation_loaded,
                             "version": predictor.relation_model_version},
            },
            evaluation={},
            notes=["Model unavailable: no trained model or evaluation report is available yet. "
                   "Train with: python -m ml.experiments (needs the dataset in data/raw/)."],
        )
    fr_sha = (getattr(predictor, "fake_real_meta", {}) or {}).get("artifact_sha256", "")
    rel_sha = (getattr(predictor, "relation_meta", {}) or {}).get("artifact_sha256", "")
    return ModelMetricsResponse(
        status="ok",
        models={
            "fake_real": {"loaded": True, "model": predictor.model_name,
                          "version": predictor.model_version,
                          "production_artifact": getattr(predictor, "loaded_artifact_name", None) or "fake_real_production.joblib",
                          "calibration_method": ((predictor.fake_real_meta or {}).get("hyperparameters") or {}).get("calibration_method", "none"),
                          "artifact_sha256_prefix": fr_sha[:16] if fr_sha else None},
            "relation": {"loaded": predictor.relation_loaded,
                         "version": predictor.relation_model_version,
                         "production_artifact": getattr(predictor, "loaded_relation_artifact_name", None) or "headline_consistency.joblib",
                         "artifact_sha256_prefix": rel_sha[:16] if rel_sha else None},
        },
        evaluation={
            "fake_real": fake_real,
            "relation": relation,
            "length_bias": length_bias,
            "synthetic_stress": synthetic_stress,
            "calibration": calibration,
            "headline_matching": headline_matching,
            "thresholds": thresholds,
            "model_selection": model_selection,
            "dataset_audit": dataset_audit,
        },
        notes=[
            "Metrics are holdout metrics (seed 42). Random-split numbers measure "
            "same-publisher performance only; see canonical source-grouped, StratifiedGroupKFold, "
            "LOGO, and length-bias evaluations for generalization limits.",
            "Validation splits selected hyperparameters, calibration methods, and uncertainty/overlap thresholds — never test splits.",
        ],
    )


@router.post("/analyze", response_model=AnalyzeResponse, status_code=201)
def analyze(payload: AnalyzeRequest, request: Request):
    predictor = request.app.state.predictor
    try:
        result = predictor.predict(payload.headline, payload.content)
    except ModelNotLoadedError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    settings = request.app.state.settings
    record = None
    if settings.history_enabled:
        session_factory = request.app.state.session_factory
        with session_factory() as session:
            record = save_analysis(
                session,
                headline=payload.headline,
                content=payload.content or "",
                prediction_result=result,
            )
    return AnalyzeResponse(
        id=record.id if record else 0,
        prediction=result["prediction"],
        display_label=result["display_label"],
        model_score=result["model_score"],
        probabilities=result["probabilities"],
        model=result["model"],
        model_version=result["model_version"],
        model_calibration_method=result.get("model_calibration_method"),
        prediction_status=result.get("prediction_status", "Normal prediction"),
        prediction_statuses=result.get("prediction_statuses", ["Normal prediction"]),
        requires_verification=True,
        disclaimer=result["disclaimer"],
        headline=payload.headline,
        created_at=record.created_at if record else datetime.now(timezone.utc),
        relation=result.get("relation"),
        relation_model=result.get("relation_model"),
        relation_model_version=result.get("relation_model_version"),
        relation_model_prediction=result.get("relation_model_prediction"),
        lexical_overlap_score=result.get("lexical_overlap_score"),
        possible_mismatch_warning=result.get("possible_mismatch_warning"),
        explanation_fake_real=result.get("explanation_fake_real"),
        explanation_relation=result.get("explanation_relation"),
        explanation_summary_en=result.get("explanation_summary_en"),
        explanation_summary_bn=result.get("explanation_summary_bn"),
        uncertainty=result.get("uncertainty"),
        uncertainty_warning=result.get("uncertainty_warning"),
    )


@router.post("/relation", response_model=RelationResponse)
def relation(payload: AnalyzeRequest, request: Request):
    """Standalone headline-content relation analysis (v1.0 gap §10).

    Same input validation as /api/analyze (AnalyzeRequest: headline
    <= 500 chars, content <= 20,000, at least one non-empty; empty
    input -> 422). Runs only the relation model (+ lexical overlap /
    triage) and returns the RelationResult block. No Fake/Real
    prediction is made and nothing is written to history. Missing
    relation model -> 503, never a fabricated verdict.
    """
    predictor = request.app.state.predictor
    try:
        result = predictor.predict_relation(payload.headline, payload.content)
    except ModelNotLoadedError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
    return RelationResponse(
        relation=result["relation"],
        relation_model=result.get("relation_model"),
        relation_model_version=result.get("relation_model_version"),
        relation_model_prediction=result.get("relation_model_prediction"),
        lexical_overlap_score=result.get("lexical_overlap_score"),
        possible_mismatch_warning=result.get("possible_mismatch_warning"),
        explanation_relation=result.get("explanation_relation"),
        requires_verification=True,
        disclaimer=result["disclaimer"],
        headline=payload.headline,
    )


def _history_item(record) -> HistoryItem:
    """History list entry: stored fields as-is, never fabricated.

    Rows written before details_json existed read back with None / []
    new fields (v1.0 gap \u00a711).
    """
    details = parse_details(record)
    explanation = None
    if details.get("explanation_fake_real") is not None or details.get("explanation_relation") is not None:
        explanation = {
            "fake_real": details.get("explanation_fake_real"),
            "relation": details.get("explanation_relation"),
        }
    return HistoryItem(
        id=record.id, headline=record.headline,
        text_excerpt=_excerpt(record.content),
        prediction=record.prediction, display_label=record.display_label,
        model_score=record.model_score, model_version=record.model_version,
        created_at=record.created_at,
        prediction_status=details.get("prediction_status"),
        prediction_statuses=details.get("prediction_statuses") or [],
        relation_model_version=details.get("relation_model_version"),
        explanation_summary_en=details.get("explanation_summary_en"),
        explanation_summary_bn=details.get("explanation_summary_bn"),
        explanation=explanation,
    )


def _safe_csv_cell(val) -> str:
    if val is None:
        return ""
    s = str(val)
    if s and s[0] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + s
    return s


@router.get("/history", response_model=HistoryResponse)
def history(
    request: Request,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    q: Optional[str] = Query(default=None, max_length=200),
    prediction: Optional[Literal["fake_like", "real_like"]] = Query(default=None),
    sort: Literal["created_at_desc", "created_at_asc", "score_desc", "score_asc"] = Query(default="created_at_desc"),
):
    with request.app.state.session_factory() as session:
        total, rows = list_history(session, limit=limit, offset=offset, q=q, prediction=prediction, sort=sort)
        return HistoryResponse(total=total, items=[_history_item(r) for r in rows])


@router.get("/history/export")
def export_history(
    request: Request,
    format: Literal["json", "csv"] = Query(default="json"),
    q: Optional[str] = Query(default=None, max_length=200),
    prediction: Optional[Literal["fake_like", "real_like"]] = Query(default=None),
    sort: Literal["created_at_desc", "created_at_asc", "score_desc", "score_asc"] = Query(default="created_at_desc"),
    include_content: bool = Query(default=False),
    scope: Literal["all", "page"] = Query(default="all"),
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    """Export filtered analysis history as JSON or CSV across all matching DB rows or current page.

    Article body content is excluded unless ``include_content=true`` is explicitly requested.
    """
    with request.app.state.session_factory() as session:
        rows = export_history_rows(
            session,
            q=q,
            prediction=prediction,
            sort=sort,
            limit=limit if scope == "page" else None,
            offset=offset if scope == "page" else 0,
        )

    records = []
    for r in rows:
        details = parse_details(r)
        item = {
            "id": r.id,
            "created_at": r.created_at.isoformat() if r.created_at else None,
            "headline": r.headline or "",
            "text_excerpt": _excerpt(r.content),
            "prediction": r.prediction,
            "display_label": r.display_label,
            "model_score": r.model_score,
            "prob_real": r.prob_real,
            "prob_fake": r.prob_fake,
            "model_version": r.model_version,
            "prediction_status": details.get("prediction_status"),
            "relation_prediction": r.relation_prediction,
            "relation_display_label": r.relation_display_label,
            "relation_model_version": details.get("relation_model_version"),
            "lexical_overlap_score": details.get("lexical_overlap_score"),
            "disclaimer": details.get("disclaimer") or "This is an automated ML prediction, not independent fact verification.",
        }
        if include_content:
            item["content"] = r.content or ""
        records.append(item)

    if format == "csv":
        buf = io.StringIO()
        headers = [
            "id", "created_at", "headline", "text_excerpt",
            *(["content"] if include_content else []),
            "prediction", "display_label", "model_score", "prob_real", "prob_fake",
            "model_version", "prediction_status", "relation_prediction",
            "relation_display_label", "relation_model_version", "lexical_overlap_score", "disclaimer",
        ]
        writer = csv.writer(buf)
        writer.writerow(headers)
        for rec in records:
            writer.writerow([_safe_csv_cell(rec.get(h)) for h in headers])
        csv_bytes = ("\ufeff" + buf.getvalue()).encode("utf-8")
        return Response(
            content=csv_bytes,
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": 'attachment; filename="banglanewsguard-history.csv"'},
        )

    payload = {
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "scope": scope,
        "filters": {"q": q, "prediction": prediction, "sort": sort},
        "include_content": include_content,
        "total_exported": len(records),
        "records": records,
    }
    return Response(
        content=json.dumps(payload, indent=2, ensure_ascii=False).encode("utf-8"),
        media_type="application/json; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="banglanewsguard-history.json"'},
    )


@router.get("/history/{record_id}")
def history_item(record_id: int, request: Request):
    with request.app.state.session_factory() as session:
        record = get_history_item(session, record_id)
        if record is None:
            raise HTTPException(status_code=404, detail="History item not found.")
        details = parse_details(record)
        relation_fallback = (
            {
                "prediction": record.relation_prediction,
                "display_label": record.relation_display_label,
                "model_score": record.relation_score,
                "probabilities": None,
            }
            if record.relation_prediction
            else None
        )
        stored_relation = details.get("relation") if details.get("relation") is not None else relation_fallback
        relation_out = None
        if stored_relation is not None:
            relation_out = dict(stored_relation)
            # Stored relation blocks predate the version field; inject it
            # from the stored details (None for legacy rows, never guessed).
            relation_out["model_version"] = details.get("relation_model_version")
        explanation = None
        if details.get("explanation_fake_real") is not None or details.get("explanation_relation") is not None:
            explanation = {
                "fake_real": details.get("explanation_fake_real"),
                "relation": details.get("explanation_relation"),
            }
        uncertainty = details.get("uncertainty")
        return {
            "id": record.id,
            "headline": record.headline,
            "content": record.content,
            "prediction": record.prediction,
            "display_label": record.display_label,
            "model_score": record.model_score,
            "probabilities": {"real": record.prob_real, "fake": record.prob_fake},
            "model": details.get("model") or "Logistic Regression",
            "model_version": record.model_version,
            "model_calibration_method": details.get("model_calibration_method"),
            "prediction_status": details.get("prediction_status"),
            "prediction_statuses": details.get("prediction_statuses") or [],
            "requires_verification": True,
            "disclaimer": details.get("disclaimer"),
            "relation": relation_out,
            "relation_model": details.get("relation_model"),
            "relation_model_version": details.get("relation_model_version"),
            "relation_model_prediction": details.get("relation_model_prediction"),
            "lexical_overlap_score": details.get("lexical_overlap_score"),
            "possible_mismatch_warning": details.get("possible_mismatch_warning"),
            "explanation_fake_real": details.get("explanation_fake_real"),
            "explanation_relation": details.get("explanation_relation"),
            "explanation_summary_en": details.get("explanation_summary_en"),
            "explanation_summary_bn": details.get("explanation_summary_bn"),
            "explanation": explanation,
            "uncertainty": uncertainty,
            "uncertainty_warning": uncertainty,
            "created_at": record.created_at,
        }


@router.delete("/history/{record_id}", status_code=204)
def delete_history(record_id: int, request: Request):
    with request.app.state.session_factory() as session:
        if not delete_history_item(session, record_id):
            raise HTTPException(status_code=404, detail="History item not found.")
    return None


@router.delete("/history", status_code=200)
def clear_history(request: Request):
    with request.app.state.session_factory() as session:
        count = delete_all_history(session)
    return {"deleted": count}


@router.get("/statistics", response_model=StatisticsResponse)
def statistics(request: Request):
    with request.app.state.session_factory() as session:
        return StatisticsResponse(**get_statistics(session))


@router.get("/samples/info", response_model=SampleStatusResponse)
@router.get("/samples/status", response_model=SampleStatusResponse)
def samples_status(request: Request):
    loader = request.app.state.sample_loader
    return SampleStatusResponse(**loader.status())


@router.get("/samples/random", response_model=DatasetSampleResponse)
def random_dataset_sample(
    request: Request,
    dataset_type: Optional[Literal["fake", "real"]] = Query(default=None),
    last_type: Optional[Literal["fake", "real"]] = Query(default=None),
    reset: bool = Query(default=False),
):
    """Return one random non-repeating sample, alternating Fake -> Real by default."""
    loader = request.app.state.sample_loader
    if reset:
        loader.reset_server_cycle()
    try:
        sample = loader.select_sample(
            dataset_type=dataset_type,
            last_type=last_type,
            use_server_state=True,
        )
    except EmptyDatasetError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return DatasetSampleResponse(**sample)


@router.post("/samples/next", response_model=DatasetSampleResponse)
def next_alternating_sample(payload: NextSampleRequest, request: Request):
    """Return the next random alternating dataset sample using caller's seen indices."""
    loader = request.app.state.sample_loader
    try:
        sample = loader.select_sample(
            dataset_type=payload.dataset_type,
            last_type=payload.last_type,
            seen_fake_indices=payload.seen_fake_indices,
            seen_real_indices=payload.seen_real_indices,
            use_server_state=False,
        )
    except EmptyDatasetError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return DatasetSampleResponse(**sample)
