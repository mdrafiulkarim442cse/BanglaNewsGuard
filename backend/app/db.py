"""SQLite connection / session handling. Kept separate from prediction."""
from __future__ import annotations

from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from .models import Base


def make_engine(db_path: Path):
    db_path.parent.mkdir(parents=True, exist_ok=True)
    return create_engine(
        f"sqlite:///{db_path}", connect_args={"check_same_thread": False})


def init_db(engine) -> None:
    Base.metadata.create_all(engine)
    # Safe migration for databases created before the relation columns
    # existed (Milestone 3): add them if missing, never drop data.
    from sqlalchemy import inspect, text

    with engine.begin() as conn:
        cols = {c["name"] for c in inspect(conn).get_columns("analyses")}
        for name, ddl in (
            ("relation_prediction", "VARCHAR(20)"),
            ("relation_display_label", "VARCHAR(50)"),
            ("relation_score", "FLOAT"),
            ("details_json", "TEXT"),
        ):
            if name not in cols:
                conn.execute(text(f"ALTER TABLE analyses ADD COLUMN {name} {ddl}"))


def make_session_factory(engine):
    return sessionmaker(bind=engine, autoflush=False, autocommit=False)
