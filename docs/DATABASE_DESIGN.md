# BanglaNewsGuard — Database Design (`docs/DATABASE_DESIGN.md`)

**Baseline:** v0.2.0-upgrade (commit `2d28c2c`, tag `v0.2.0-upgrade`), 2026-12-03.
**Sources:** `backend/app/models.py`, `backend/app/db.py`,
`backend/app/services/history.py`, `backend/app/api/routes.py`,
`backend/app/config.py`, `backend/app/main.py`, `backend/app/schemas.py`.
This document describes the schema **as implemented**. It does not describe
the title-phase ERD in `docs/title-defense/DATABASE_ERD.md` (a design
document from before the build).

**State note:** this doc was written against the baseline code. If the
backend track adds new history columns during the v1.0 program, they are
**not** reflected here unless they are visible in `backend/app/models.py`
and `backend/app/db.py` at the time of writing — at that time, no such
columns existed.

---

## 1. Overview

| Item | Value |
|---|---|
| Engine | SQLite (file-based, serverless) via SQLAlchemy 2.0.36 |
| ORM | SQLAlchemy ORM, declarative mapping (`backend/app/models.py`) |
| Database file (default, local) | `backend/data/app.db` |
| Database file (Vercel) | `/tmp/banglanewsguard.db` (when `VERCEL=1`; ephemeral per function instance) |
| Override | `BNG_DB_PATH` environment variable |
| Tables | **One:** `analyses` |
| Foreign keys | None |
| Indexes | Only the implicit primary-key index on `id` (no other indexes are defined) |
| Migrations | No migration framework (no Alembic). Schema is created by `Base.metadata.create_all(engine)` plus a hand-written, non-destructive `ALTER TABLE` migration in `init_db` (see §4) |
| Access pattern | One SQLAlchemy `sessionmaker` (`autoflush=False, autocommit=False`); a new session per request/operation, created in `backend/app/api/routes.py` via `request.app.state.session_factory()` |
| Concurrency | Single-process local demo. SQLite engine created with `connect_args={"check_same_thread": False"}`. No connection pooling configuration beyond SQLAlchemy defaults for SQLite. |

## 2. Table: `analyses`

SQLAlchemy model `AnalysisRecord` (`backend/app/models.py`), table name
`analyses`. One row per submitted analysis (when history is enabled).

```mermaid
erDiagram
    analyses {
        INTEGER id PK "autoincrement"
        VARCHAR_500 headline "nullable"
        TEXT content "not null"
        VARCHAR_20 prediction "not null"
        VARCHAR_50 display_label "not null"
        FLOAT model_score "nullable"
        FLOAT prob_real "nullable"
        FLOAT prob_fake "nullable"
        VARCHAR_100 model_version "nullable"
        VARCHAR_20 relation_prediction "nullable"
        VARCHAR_50 relation_display_label "nullable"
        FLOAT relation_score "nullable"
        DATETIME created_at "not null, default now (UTC)"
    }
```

### 2.1 Column definitions

| Column | SQLAlchemy type | Nullable | Default | Meaning / source |
|---|---|---|---|---|
| `id` | `Integer`, primary key, autoincrement | No | — | History record id; also the `id` returned in `AnalyzeResponse` and used by `GET /history/{id}` |
| `headline` | `String(500)` | Yes | — | Submitted headline, stored as submitted (stripped by Pydantic validation). `None` when the user submitted content only |
| `content` | `Text` | No | — | Article body as submitted (stripped by Pydantic validation). Since v1.0 the API and the MCP server store `payload.content` as-is; see §2.2 |
| `prediction` | `String(20)` | No | — | Module A verdict: `fake_like` / `real_like` |
| `display_label` | `String(50)` | No | — | Bangla display label: `সম্ভাব্য সত্য` / `সম্ভাব্য ভুয়া` |
| `model_score` | `Float` | Yes | — | Max predicted probability (confidence) from Module A |
| `prob_real` | `Float` | Yes | — | `probabilities["real"]` |
| `prob_fake` | `Float` | Yes | — | `probabilities["fake"]` |
| `model_version` | `String(100)` | Yes | — | e.g. `fake-real-v3-sigmoid` |
| `relation_prediction` | `String(20)` | Yes | — | Module B verdict: `related` / `unrelated`. Added by migration (§4) |
| `relation_display_label` | `String(50)` | Yes | — | `সম্পর্কিত` / `অসম্পর্কিত` |
| `relation_score` | `Float` | Yes | — | Module B confidence |
| `relation_model_version` | `String(100)` | Yes | — | e.g. `relation-paired-v2`. Added in v1.0 by migration (§4); `NULL` for records saved before v1.0 |
| `prediction_status` | `String(100)` | Yes | — | Uncertainty status at prediction time, e.g. `Normal prediction` / `Low Confidence`. Added in v1.0; `NULL` for older records |
| `prediction_statuses` | `Text` | Yes | — | JSON list of uncertainty statuses. Added in v1.0; `NULL` for older records |
| `explanation_summary_en` | `Text` | Yes | — | Plain-language English explanation summary. Added in v1.0; `NULL` for older records |
| `explanation_summary_bn` | `Text` | Yes | — | Plain-language Bangla explanation summary. Added in v1.0; `NULL` for older records |
| `explanation_data` | `Text` | Yes | — | JSON object `{"fake_real": <Explanation>, "relation": <Explanation>}` (top features with contributions). Added in v1.0; `NULL` for older records |
| `created_at` | `DateTime` | No | `lambda: datetime.now(timezone.utc)` | UTC timestamp of the save. Ordering for history lists is `created_at DESC, id DESC` |

### 2.2 The `content` column — fixed in v1.0 (was a known defect at baseline)

At baseline the schema already had **separate** `headline` (`String(500)`) and `content`
(`Text`) columns, which is the correct design — but the value stored in
`content` was **not** the body alone. In `backend/app/api/routes.py`
(`analyze` handler) the baseline code was:

```python
content = " ".join(
    part for part in [payload.headline, payload.content] if part)
record = save_analysis(
    session, headline=payload.headline, content=content,
    prediction_result=result)
```

So the stored `content` duplicated the headline, which directly violated
the brief's §11 rule ("keep headline and content separate; do not
concatenate"). **Fixed in v1.0:** `routes.py` now stores
`headline=payload.headline` and `content=payload.content or ""`, and
`mcp_server.py` does the same. Records saved before v1.0 still contain
the concatenated value in `content` — they are readable as-is and are
not rewritten (no migration rewrites stored text).

### 2.3 What is NOT stored (no columns exist)

The first three rows below were gaps at baseline and are **stored since v1.0** (see §2.1); they are listed here so the change is traceable. The last two rows are still not stored.

| Data | Status |
|---|---|
| Uncertainty status (`prediction_status`, `prediction_statuses`, `uncertain`, reasons) | Stored since v1.0 (`prediction_status`, `prediction_statuses` columns). Older records have `NULL` and read back as `null` / `[]` |
| Explanation data (`explanation_fake_real`, `explanation_relation`, bilingual summaries) | Stored since v1.0 (`explanation_data`, `explanation_summary_en`, `explanation_summary_bn`). No explanation is synthesised for old records (by design — the API returns only stored fields), so the Result page for a pre-v1.0 history item has no explanation section |
| `relation_model_version` | Stored since v1.0. Older records have `NULL` |
| Raw probabilities for Module B | Still not stored: `GET /history/{id}` returns `relation.probabilities: None` always (hardcoded in `routes.py`) |
| Input metadata (e.g. token count, OOV rate, Bangla ratio) | Still not persisted |

### 2.4 Column-type notes

- `String(500)` on `headline` mirrors the API's 500-char headline limit,
  but SQLite does not enforce `VARCHAR` lengths — the limit is enforced
  by Pydantic, not the database.
- `content` is `Text` (unbounded at the DB level); the 20,000-char limit
  is enforced by Pydantic.
- `created_at` is a naive/aware `DateTime` storing UTC datetimes from
  `datetime.now(timezone.utc)`; SQLite stores it as a string. No timezone
  column exists.
- There is **no `updated_at`** column and no soft-delete flag; deletion is
  a hard `DELETE`.

## 3. CRUD operations (`backend/app/services/history.py`)

All functions take a SQLAlchemy session; no prediction logic lives here.

| Operation | Function | SQL behaviour |
|---|---|---|
| Create | `save_analysis(session, *, headline, content, prediction_result)` | Builds an `AnalysisRecord` from the prediction dict (relation fields from `prediction_result["relation"]` or `{}`), `session.add`, `commit`, `refresh`, returns the record. `prob_real`/`prob_fake` read from `prediction_result["probabilities"]`. |
| List | `list_history(session, limit=20, offset=0)` | `SELECT count(*)` for the total, then rows ordered by `created_at DESC, id DESC`, with `OFFSET`/`LIMIT`. Returns `(total, rows)`. |
| Read one | `get_history_item(session, record_id)` | `session.get(AnalysisRecord, record_id)` (PK lookup); returns `None` when absent → API 404. |
| Delete one | `delete_history_item(session, record_id)` | PK lookup; `None` → returns `False` (API 404); otherwise `session.delete` + `commit` → `True` (API 204). |
| Delete all | `delete_all_history(session)` | Counts rows, `query.delete()` (bulk delete, no per-row load), `commit`, returns the count. API returns `{"deleted": n}`. |
| Statistics | `get_statistics(session)` | Four aggregate queries: `count(*)` total, `count(*)` filtered `prediction == "fake_like"`, `count(*)` filtered `prediction == "real_like"`, `avg(model_score)`, `max(created_at)`. Returns dict for `StatisticsResponse`. `average_model_score` / `last_analyzed_at` are `None` when the table is empty. |

### 3.1 API mapping (`backend/app/api/routes.py`)

| Endpoint | Service call | Response shaping |
|---|---|---|
| `POST /api/analyze` → 201 | `save_analysis` (only when `settings.history_enabled`, i.e. `BNG_HISTORY_ENABLED=1`) | `id` = `record.id`, `created_at` = `record.created_at`; when history is disabled, `id: 0` and `created_at` = request time |
| `GET /api/history` (`limit` 1–100 default 20, `offset` ≥ 0) | `list_history` | `HistoryItem`: `text_excerpt` = first 200 chars of stored `content` + `…` if longer (`_excerpt` helper) |
| `GET /api/history/{id}` | `get_history_item` | Plain dict: full `content`, `probabilities: {"real": prob_real, "fake": prob_fake}`, `relation` block or `null`, `created_at` |
| `DELETE /api/history/{id}` → 204 | `delete_history_item` | 404 `"History item not found."` when absent |
| `DELETE /api/history` → 200 | `delete_all_history` | `{"deleted": n}` |
| `GET /api/statistics` | `get_statistics` | `StatisticsResponse` |

### 3.2 Retention / deletion behaviour

- **Retention:** there is **no retention policy, no expiry, no automatic
  cleanup**. Rows accumulate indefinitely in the local SQLite file until
  the user deletes them.
- **Deletion safeguards:** delete-one returns 404 when the id does not
  exist (no silent success); clear-all returns the deleted count so the
  UI can confirm what happened. There is **no confirmation step in the
  API** — a `DELETE /api/history` call permanently removes all rows; any
  confirmation dialog is a frontend concern.
- **Irreversibility:** deletions are hard deletes with no backup, no
  trash, no audit log. There is no "undo".
- **Disabling history:** setting `BNG_HISTORY_ENABLED=0` stops new saves
  (and returns `id: 0`); it does **not** delete existing rows and does not
  hide the history endpoints — `GET /api/history` still returns whatever
  is stored.
- **Privacy note:** history is stored only in the local SQLite file; no
  data leaves the machine (see `docs/SECURITY_AND_PRIVACY.md`). The file
  itself is not encrypted; anyone with filesystem access to
  `backend/data/app.db` can read the stored headlines and article text.

## 4. Initialisation and migration (`backend/app/db.py`)

```python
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
        ):
            if name not in cols:
                conn.execute(text(f"ALTER TABLE analyses ADD COLUMN {name} {ddl}"))
```

Properties of this approach, as implemented:

- **Idempotent:** `create_all` creates missing tables only; the migration
  inspects the live columns and adds each relation column only if absent.
  Running `init_db` twice is safe.
- **Non-destructive:** the migration only ever `ADD COLUMN`s; it never
  drops a column, renames anything, or deletes data. Columns added this
  way are nullable (no `NOT NULL` without a default), so pre-existing rows
  get `NULL` for the new relation fields — which the API already handles
  (`relation: null` when `relation_prediction` is empty).
- **No version tracking:** there is no migration-version table and no
  Alembic. If a future change needs anything beyond "add a nullable
  column", this pattern will need extending (or a migration tool).
- **When it runs:** `init_db(engine)` is called inside the FastAPI
  lifespan handler at startup (`main.py`), before the sample loader loads
  and the models load. Every backend start therefore ensures the schema.
- **Failure mode:** if the DB file is corrupt or its directory is not
  writable, startup fails at `make_engine`/`init_db` time (no graceful
  degraded-DB mode exists in the code — `HealthResponse.database` is
  hardcoded `"ok"` in the health endpoint and is never set to `"error"`
  by any code path found).

## 5. What the title-phase ERD got wrong / right

`docs/title-defense/DATABASE_ERD.md` is a design document. Compared with
the shipped schema: the single-table shape and the headline/content
separation are as designed; the shipped table additionally carries
`prob_real` / `prob_fake` / `model_version` / `relation_*` /
`display_label` columns that a minimal ERD may not show, and it does **not**
store uncertainty or explanation data that the brief's §11 asks for.
Do not use the title-phase ERD as the schema reference — this document is
the reference for the shipped database.

## 6. Open items for the backend track

1. Stop concatenating headline + content into the `content` column
   (store `payload.content` as-is). Note: existing rows already contain
   concatenated text; a data migration for old rows is a separate
   decision (not specified anywhere in the tree).
2. Add columns for uncertainty status, explanation snapshot, and
   `relation_model_version` if history is to preserve prediction-time
   information (brief §11). If added, update this document with the exact
   column names, types, and migration DDL.
3. Consider an index on `created_at` if history lists grow large (list
   ordering is `created_at DESC, id DESC`; currently only the PK index
   exists). **UNVERIFIED** whether this matters at demo scale — no
   performance measurement exists in the tree.
4. `HealthResponse.database` is hardcoded `"ok"`; a real DB health check
   (e.g. `SELECT 1`) does not exist in the code.
