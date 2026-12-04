"""SQLite history operations. No prediction logic lives here."""
from __future__ import annotations

import json
from sqlalchemy import func, or_

from ..models import AnalysisRecord

_SORT_COLUMNS = {
    "created_at_desc": (AnalysisRecord.created_at.desc(), AnalysisRecord.id.desc()),
    "created_at_asc": (AnalysisRecord.created_at.asc(), AnalysisRecord.id.asc()),
    "score_desc": (AnalysisRecord.model_score.desc(), AnalysisRecord.id.desc()),
    "score_asc": (AnalysisRecord.model_score.asc(), AnalysisRecord.id.asc()),
}


def _serialize_details(prediction_result: dict) -> str:
    payload = {
        "model": prediction_result.get("model"),
        "model_calibration_method": prediction_result.get("model_calibration_method"),
        "prediction_status": prediction_result.get("prediction_status"),
        "prediction_statuses": prediction_result.get("prediction_statuses"),
        "disclaimer": prediction_result.get("disclaimer"),
        "relation": prediction_result.get("relation"),
        "relation_model": prediction_result.get("relation_model"),
        "relation_model_version": prediction_result.get("relation_model_version"),
        "relation_model_prediction": prediction_result.get("relation_model_prediction"),
        "lexical_overlap_score": prediction_result.get("lexical_overlap_score"),
        "possible_mismatch_warning": prediction_result.get("possible_mismatch_warning"),
        "explanation_fake_real": prediction_result.get("explanation_fake_real"),
        "explanation_relation": prediction_result.get("explanation_relation"),
        "explanation_summary_en": prediction_result.get("explanation_summary_en"),
        "explanation_summary_bn": prediction_result.get("explanation_summary_bn"),
        "uncertainty": prediction_result.get("uncertainty"),
    }
    return json.dumps(payload, ensure_ascii=False)


def parse_details(record: AnalysisRecord) -> dict:
    raw = getattr(record, "details_json", None)
    if not raw:
        return {}
    try:
        data = json.loads(raw)
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def save_analysis(session, *, headline, content, prediction_result) -> AnalysisRecord:
    relation = prediction_result.get("relation") or {}
    record = AnalysisRecord(
        headline=headline,
        content=content or "",
        prediction=prediction_result["prediction"],
        display_label=prediction_result["display_label"],
        model_score=prediction_result["model_score"],
        prob_real=(prediction_result["probabilities"] or {}).get("real"),
        prob_fake=(prediction_result["probabilities"] or {}).get("fake"),
        model_version=prediction_result.get("model_version"),
        relation_prediction=relation.get("prediction"),
        relation_display_label=relation.get("display_label"),
        relation_score=relation.get("model_score"),
        details_json=_serialize_details(prediction_result),
    )
    session.add(record)
    session.commit()
    session.refresh(record)
    return record


def _escape_like(term: str) -> str:
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def _apply_filters(query, *, q: str | None = None, prediction: str | None = None):
    if prediction in ("fake_like", "real_like"):
        query = query.filter(AnalysisRecord.prediction == prediction)
    cleaned_q = (q or "").strip()
    if cleaned_q:
        pattern = f"%{_escape_like(cleaned_q.lower())}%"
        query = query.filter(
            or_(
                func.lower(func.coalesce(AnalysisRecord.headline, "")).like(pattern, escape="\\"),
                func.lower(func.coalesce(AnalysisRecord.content, "")).like(pattern, escape="\\"),
                func.lower(func.coalesce(AnalysisRecord.display_label, "")).like(pattern, escape="\\"),
            )
        )
    return query


def list_history(
    session,
    limit: int = 20,
    offset: int = 0,
    *,
    q: str | None = None,
    prediction: str | None = None,
    sort: str = "created_at_desc",
):
    filtered = _apply_filters(session.query(AnalysisRecord), q=q, prediction=prediction)
    total = filtered.with_entities(func.count(AnalysisRecord.id)).scalar() or 0
    order_clauses = _SORT_COLUMNS.get(sort, _SORT_COLUMNS["created_at_desc"])
    rows = filtered.order_by(*order_clauses).offset(offset).limit(limit).all()
    return int(total), rows


def export_history_rows(
    session,
    *,
    q: str | None = None,
    prediction: str | None = None,
    sort: str = "created_at_desc",
    limit: int | None = None,
    offset: int = 0,
):
    filtered = _apply_filters(session.query(AnalysisRecord), q=q, prediction=prediction)
    order_clauses = _SORT_COLUMNS.get(sort, _SORT_COLUMNS["created_at_desc"])
    query = filtered.order_by(*order_clauses)
    if offset:
        query = query.offset(offset)
    if limit is not None:
        query = query.limit(limit)
    return query.all()


def get_history_item(session, record_id: int):
    return session.get(AnalysisRecord, record_id)


def delete_history_item(session, record_id: int) -> bool:
    record = session.get(AnalysisRecord, record_id)
    if record is None:
        return False
    session.delete(record)
    session.commit()
    return True


def delete_all_history(session) -> int:
    count = session.query(func.count(AnalysisRecord.id)).scalar() or 0
    session.query(AnalysisRecord).delete()
    session.commit()
    return int(count)


def get_statistics(session) -> dict:
    total = session.query(func.count(AnalysisRecord.id)).scalar() or 0
    fake_like = session.query(func.count(AnalysisRecord.id)).filter(
        AnalysisRecord.prediction == "fake_like").scalar() or 0
    real_like = session.query(func.count(AnalysisRecord.id)).filter(
        AnalysisRecord.prediction == "real_like").scalar() or 0
    avg_score = session.query(func.avg(AnalysisRecord.model_score)).scalar()
    last = session.query(func.max(AnalysisRecord.created_at)).scalar()
    return {
        "total_analyses": int(total),
        "fake_like": int(fake_like),
        "real_like": int(real_like),
        "average_model_score": float(avg_score) if avg_score is not None else None,
        "last_analyzed_at": last,
    }
