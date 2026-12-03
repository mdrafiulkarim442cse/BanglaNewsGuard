"""SQLite table for analysis history (SQLAlchemy ORM)."""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import DateTime, Float, Integer, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class AnalysisRecord(Base):
    __tablename__ = "analyses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    headline: Mapped[str | None] = mapped_column(String(500), nullable=True)
    # Full submitted text, stored locally only -- see the history
    # policy in the README. The list endpoint returns an excerpt.
    content: Mapped[str] = mapped_column(Text, nullable=False)
    prediction: Mapped[str] = mapped_column(String(20), nullable=False)  # fake_like | real_like
    display_label: Mapped[str] = mapped_column(String(50), nullable=False)
    model_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    prob_real: Mapped[float | None] = mapped_column(Float, nullable=True)
    prob_fake: Mapped[float | None] = mapped_column(Float, nullable=True)
    model_version: Mapped[str | None] = mapped_column(String(100), nullable=True)
    relation_prediction: Mapped[str | None] = mapped_column(String(20), nullable=True)  # related | unrelated
    relation_display_label: Mapped[str | None] = mapped_column(String(50), nullable=True)
    relation_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    relation_model_version: Mapped[str | None] = mapped_column(String(100), nullable=True)
    # Uncertainty status at prediction time (v1.0 gap §11). Single primary
    # status plus the full list, stored as a JSON array string.
    prediction_status: Mapped[str | None] = mapped_column(String(100), nullable=True)
    prediction_statuses: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Explanation data at prediction time (v1.0 gap §11). Summaries as
    # plain text; explanation_data is a JSON object
    # {"fake_real": <Explanation dict>, "relation": <Explanation dict>}.
    # Rows written before these columns existed have NULL here: readers
    # must treat NULL as "no explanation stored", never synthesize one.
    explanation_summary_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    explanation_summary_bn: Mapped[str | None] = mapped_column(Text, nullable=True)
    explanation_data: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
