# Database ERD

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Date | December 2026 |

---

## 1. Design summary

The system uses a single SQLite database (SQLAlchemy ORM) with one
table, `analyses`. This is a deliberate, minimal design: the application
is single-user and local, the only persistent data is the history of
analyses the user has run, and there are no user accounts, roles or
sessions to model. There are no foreign keys because there is only one
entity. The dataset itself is **not** stored in this database — the
original Excel files stay in `data/raw/` and are read by the training
code, never copied into SQLite.

## 2. Diagram (Mermaid)

```mermaid
erDiagram
    ANALYSES {
        int id PK "autoincrement"
        string headline "nullable, max 500 chars"
        string content "nullable, max 20000 chars"
        string prediction "fake_like | real_like"
        string display_label "Bangla label, e.g. সম্ভাব্য ভুয়া"
        float model_score "top-class probability, 0..1"
        string probabilities "JSON: {real, fake}"
        string relation "related | unrelated, nullable until M2"
        float relation_score "nullable until M2"
        string explanation "JSON: top words per model, nullable until M3"
        boolean uncertainty_warning "default false"
        string model_version "nullable"
        datetime created_at "server time"
    }
```

## 3. Plain-text description

One table, `analyses`, one row per analysis the user runs:

- `id` — autoincrement primary key, used in the URL
  (`/result/:id`) and in `GET /api/history/{id}`.
- `headline` and `content` — exactly what the user submitted
  (nullable in the database because the API allows headline-only or
  content-only input; at least one must be non-empty, enforced by
  Pydantic).
- `prediction` — `fake_like` or `real_like` (Module A output).
- `display_label` — the Bangla label shown in the UI
  (সম্ভাব্য ভুয়া / সম্ভাব্য সত্য).
- `model_score` — the top-class probability (0–1). Displayed as a
  model score, never as a guarantee of truth.
- `probabilities` — JSON object with the per-class probabilities
  (`{real, fake}`).
- `relation` / `relation_score` — Module B output
  (`related` / `unrelated` + score). Nullable until Milestone 2/3
  adds the consistency model; existing rows keep NULL here.
- `explanation` — JSON with the top influential words per model.
  Nullable until Milestone 3 adds the explanation builder.
- `uncertainty_warning` — boolean, true when a low-confidence or
  out-of-distribution warning was shown.
- `model_version` — version string from the model metadata, so a
  result can always be traced to the model that produced it.
- `created_at` — server timestamp of the analysis.

## 4. Table definition (SQLAlchemy — actual code)

The table is defined in `backend/app/models.py` as the `analyses`
table (SQLAlchemy `Table`/model). The service layer in
`backend/app/services/history.py` performs the inserts, selects and
deletes; routes in `backend/app/api/routes.py` expose them. The
database file is created on startup at the configured path
(`backend/data/app.db` locally; `/tmp/banglanewsguard.db` when
`VERCEL=1`).

## 5. Operations

| Operation | SQL | API |
|---|---|---|
| Create | `INSERT INTO analyses (...)` | `POST /api/analyze` (201) |
| List | `SELECT ... ORDER BY created_at DESC LIMIT ? OFFSET ?` | `GET /api/history` |
| Read one | `SELECT ... WHERE id = ?` | `GET /api/history/{id}` |
| Delete one | `DELETE WHERE id = ?` | `DELETE /api/history/{id}` (204) |
| Delete all | `DELETE FROM analyses` | `DELETE /api/history` (200) |
| Statistics | `SELECT COUNT(*), ... GROUP BY prediction` | `GET /api/statistics` |

## 6. Data-governance notes

- **Local only.** The database lives on the user's machine. Nothing
  is uploaded anywhere.
- **User control.** Any record can be deleted; all history can be
  cleared; storing can be disabled entirely with
  `BNG_HISTORY_ENABLED=0` (then `POST /api/analyze` still returns a
  result but writes no row; the Result page notes the record is not
  stored).
- **No sensitive data.** The table stores only the submitted news text
  and the model outputs. No names, emails, IPs or credentials.
- **No dataset data.** Training data is never written to this
  database.
- **Ephemeral on hosted deployments.** On Vercel the database path is
  `/tmp`, so history does not persist between function instances —
  documented in the deployment guide, not hidden.

## 7. Future extension (not implemented)

If a future version adds user accounts or saved datasets, the design
would add a `users` table and a `user_id` foreign key on `analyses`.
That is explicitly out of scope for this project and is not drawn
above, so the diagram matches the code that exists.
