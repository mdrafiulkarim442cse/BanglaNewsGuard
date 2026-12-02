"""SQLite history operations. No prediction logic lives here."""
from __future__ import annotations

from sqlalchemy import func

from ..models import AnalysisRecord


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
    )
    session.add(record)
    session.commit()
    session.refresh(record)
    return record


def list_history(session, limit: int = 20, offset: int = 0):
    total = session.query(func.count(AnalysisRecord.id)).scalar() or 0
    rows = (
        session.query(AnalysisRecord)
        .order_by(AnalysisRecord.created_at.desc(), AnalysisRecord.id.desc())
        .offset(offset).limit(limit).all()
    )
    return total, rows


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
