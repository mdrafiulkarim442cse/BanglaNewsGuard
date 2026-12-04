"""SQLite connection / session handling. Kept separate from prediction."""
from __future__ import annotations

from pathlib import Path

from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from .models import Base


def make_engine(db_path: Path):
    db_path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(
        f"sqlite:///{db_path}",
        connect_args={"check_same_thread": False, "timeout": 15.0},
    )

    @event.listens_for(engine, "connect")
    def _configure_sqlite_pragmas(dbapi_connection, _connection_record):
        cursor = dbapi_connection.cursor()
        try:
            cursor.execute("PRAGMA busy_timeout=5000")
            if str(db_path) != ":memory:":
                cursor.execute("PRAGMA journal_mode=WAL")
                cursor.execute("PRAGMA synchronous=NORMAL")
        except Exception:
            # Read-only or ephemeral filesystems fall back safely to SQLite defaults.
            pass
        finally:
            cursor.close()

    return engine


def init_db(engine) -> None:
    Base.metadata.create_all(engine)
    # Safe migration for databases created before the relation columns & indexes
    # existed: add missing columns/indexes cleanly, never drop data.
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

        for idx_ddl in (
            "CREATE INDEX IF NOT EXISTS ix_analyses_created_at_id ON analyses (created_at DESC, id DESC)",
            "CREATE INDEX IF NOT EXISTS ix_analyses_prediction ON analyses (prediction)",
            "CREATE INDEX IF NOT EXISTS ix_analyses_relation_prediction ON analyses (relation_prediction)",
        ):
            conn.execute(text(idx_ddl))


def make_session_factory(engine):
    return sessionmaker(bind=engine, autoflush=False, autocommit=False)
