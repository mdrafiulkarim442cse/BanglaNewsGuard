# BanglaNewsGuard — Security and Privacy (`docs/SECURITY_AND_PRIVACY.md`)

**Baseline:** v0.2.0-upgrade (commit `2d28c2c`, tag `v0.2.0-upgrade`), 2026-12-03.
**Scope:** the **actual** security posture of the shipped code — what is
present, what is absent, and what that means for the FYDP demo. This is a
local, single-user student system; it is not an enterprise deployment and
this document does not pretend otherwise.
**Sources:** `backend/app/main.py`, `backend/app/config.py`,
`backend/app/schemas.py`, `backend/app/api/routes.py`,
`backend/app/db.py`, `backend/app/models.py`,
`backend/app/services/predictor.py`, `backend/app/services/history.py`,
`backend/app/services/sample_loader.py`, `frontend/src/api/client.js`,
`docs/API_DOCUMENTATION.md`, `docs/REFERENCE_PROJECT_AUDIT.md` (§18),
`docs/V1_GAP_ANALYSIS.md` (§18).

---

## 1. What is present

### 1.1 Input validation (Pydantic)

- All API input is validated by Pydantic v2 models (`backend/app/schemas.py`).
  `AnalyzeRequest`: headline ≤ 500 chars, content ≤ 20,000 chars, both
  stripped of surrounding whitespace, at least one non-empty — otherwise
  **422** with a plain message. Empty headline + empty content are never
  accepted.
- Query parameters are validated too: history `limit` is clamped to 1–100
  (default 20), `offset` ≥ 0; `record_id` is an integer path parameter;
  sample `seen_*_indices` lists are capped at 10,000 entries.
- Oversized or malformed input is rejected before any model or database
  code runs. There is no endpoint that accepts raw SQL, file paths, or
  shell input.

### 1.2 Safe database access (ORM only)

- All database access goes through SQLAlchemy ORM (`backend/app/models.py`,
  `backend/app/services/history.py`). **No string-built SQL exists** in the
  backend except the migration DDL in `backend/app/db.py` (see §1.7), which
  uses fixed column names from a hardcoded tuple, not user input.
- Parameter binding is handled by SQLAlchemy throughout; there is no SQL
  injection surface in the application code.
- The SQLite file is created with `check_same_thread: False` (required for
  FastAPI's threading model); the parent directory is created if missing
  (`db_path.parent.mkdir(parents=True, exist_ok=True)`).

### 1.3 Restricted CORS

`backend/app/main.py`:

- `allow_origins` is built from `BNG_FRONTEND_ORIGIN` (default
  `http://localhost:5173,http://127.0.0.1:5173`). **No wildcard origin.**
- `allow_credentials=False`.
- `allow_methods=["GET", "POST", "DELETE"]` only.
- `allow_headers=["Content-Type", "Authorization"]` only.

The backend binds `127.0.0.1` by default (`BNG_HOST`), so it is
localhost-only unless the operator deliberately changes it.

### 1.4 Rate limiting

- `AnalyzeRateLimitMiddleware` (`backend/app/main.py`): **30 `POST
  /api/analyze` requests per minute per client IP** (default, overridable
  via `BNG_RATE_LIMIT_PER_MINUTE`), in-memory dict of IP → timestamps in
  the last 60 seconds. Exceeding it returns **429** with a plain message.
- Only `/api/analyze` is throttled; health, metrics, history, and samples
  are not.
- Limits: the limiter is **per-process and in-memory** — it resets on
  restart and does not share state between processes. It is a demo-grade
  abuse brake, not a production rate limiter (see §3).

### 1.5 Generic error handling — no information leakage

- A global `Exception` handler (`backend/app/main.py`) returns
  `500 {"detail": "Internal server error."}`. Tracebacks, local file
  paths, and environment values are **never** returned to the client; the
  exception type is logged server-side only, without the submitted text.
- The code states explicitly (module docstring of `routes.py`): "No file
  paths, environment values or secrets appear in any response."
- Missing model → **503** with a plain message ("The trained model is
  not available…"); unknown history id → **404** `"History item not
  found."`; empty input → **422**. None of these leak internals.

### 1.6 No hardcoded secrets

- A code scan during the audit found **no hardcoded secrets** in
  `backend/app`, `frontend/src`, or `mcp/` (`docs/REFERENCE_PROJECT_AUDIT.md`
  §18). `backend/app/config.py` states: "All settings come from the
  environment with safe local defaults. No secret is read here, and no
  setting value is ever returned in an API response."
- There are no API keys in the system at all: no paid APIs, no external
  LLM, no third-party service credentials. The only "credentials" that
  ever existed were temporary GitHub tokens created in the user's browser
  for publishing releases (deleted from this machine after use; see
  project memory — not part of the shipped code).

### 1.7 Safe file handling

- The sample loader reads only the two configured dataset `.xlsx` files
  (`data/raw/`) and returns their contents verbatim; it does not write to
  them. Original dataset files are never overwritten by any code path.
- `GET /api/model/metrics` reads `ml/reports/*.json` from a fixed
  directory (`<project>/ml/reports/<name>`) with fixed filenames — the
  filename is not user-controlled.
- The migration in `db.py` builds `ALTER TABLE` statements only from a
  hardcoded list of (column, type) pairs; no user input reaches DDL.
- No file upload endpoint exists anywhere in the API.

### 1.8 History privacy (local-only storage)

- Analysis history is stored **only** in the local SQLite file
  (`backend/data/app.db` by default). The config states: "History is
  stored ONLY in the local SQLite file … No data leaves the machine."
- No analytics, no telemetry, no external logging, no cloud sync.
- The user can delete a single record (`DELETE /api/history/{id}` → 204)
  or clear all history (`DELETE /api/history` → `{"deleted": n}`).
- Setting `BNG_HISTORY_ENABLED=0` stops new records being saved
  (responses then carry `id: 0`).
- The list endpoint returns only a 200-character excerpt of the stored
  text, not full article bodies, by default.

---

## 2. What is NOT present — and what it means

| Absent | Consequence for the FYDP demo |
|---|---|
| **No authentication / authorisation** | Anyone who can reach the backend (default: only localhost) can analyse, read, and **delete all history** — `DELETE /api/history` has no auth check. On the demo laptop this is acceptable (single user, localhost-only bind). It would be unacceptable on a shared network or public deployment. Do not expose port 8000 publicly. |
| **No user accounts / multi-user separation** | One shared history for whoever uses the machine. There is no per-user isolation. |
| **No encryption at rest** | `backend/data/app.db` is a plain SQLite file. Anyone with filesystem access to the demo machine can read every stored headline and article text. Do not analyse sensitive personal text on a shared machine, and delete history before handing the machine to someone else. |
| **No HTTPS / TLS** | Localhost HTTP only by default. If the backend is ever bound to a non-localhost interface, traffic (including submitted article text) travels in cleartext. |
| **No audit log** | Deletions (including clear-all) are hard deletes with no record of who deleted what or when. There is no undo. |
| **No CSRF protection beyond CORS** | CORS restricts which origins can call the API from a browser, but there is no CSRF token. The localhost-only bind is the main mitigation. |
| **No persistent rate-limit state** | The in-memory limiter resets on restart and is per-process. A restart clears all counters. |
| **No dependency vulnerability scanning** | No lockfile audit, SBOM, or vulnerability scan is recorded in the tree. Dependencies are pinned (backend/ML exact `==` pins; frontend caret ranges + `package-lock.json`), which is good hygiene, but no scan result exists. |
| **No content moderation / abuse filtering** | Any text within the size limits is accepted and stored. The stored history could contain whatever the user submits. |
| **No backup / recovery** | The SQLite file is the only copy of history. There is no backup job; deleting `backend/data/app.db` loses all history. |

## 3. Threat model (for the demo)

**Assumed attacker:** someone with network access to the demo machine, or
someone who gains brief access to the machine itself.

- **Network attacker, default config:** the backend binds `127.0.0.1`
  and CORS allows only `localhost:5173` / `127.0.0.1:5173`. A remote
  attacker cannot reach the API at all. **Residual risk: low.**
- **Network attacker, if the operator binds `0.0.0.0` or deploys to
  Vercel:** the API is unauthenticated — anyone can analyse text, read
  history, and delete all history. **Residual risk: high.** Do not do
  this for the demo without adding auth first.
- **Local attacker with filesystem access:** can read `app.db`
  (unencrypted) and the dataset files. **Residual risk: medium** — this is
  inherent to a local SQLite demo; mitigate by using the machine
  single-user and clearing history.
- **Malicious input:** Pydantic validation + ORM + size limits bound the
  damage. The largest plausible impact is resource use (a 20,000-char
  analysis is cheap; 30/min rate limit caps the rate). No code execution
  surface was found in the audit.
- **Vercel deployment:** history in `/tmp` is ephemeral and per-instance;
  one instance's history is invisible to another's. That is a privacy
  *feature* (nothing persists) and a functionality limit (history does
  not survive). No live deployment exists to assess.

## 4. Responsible-use properties (not security, but adjacent)

- Every response carries `requires_verification: true` and the
  non-verification disclaimer. The system never claims a result is a
  verified fact.
- Display wording is "সম্ভাব্য…" ("likely…"), never a confirmed label.
- The mismatch warning and uncertainty statuses never overwrite the
  model verdict.
- The frontend caps displayed confidence at 99.9% (labelled in the UI);
  the raw score is available via the API. The cap is disclosed, not
  hidden.

## 5. Checklist for the demo day

1. Run on localhost only (`BNG_HOST=127.0.0.1`, the default). Do not bind
   `0.0.0.0`.
2. Keep `BNG_FRONTEND_ORIGIN` to the local frontend origins.
3. Clear history (`DELETE /api/history` or the History page) before and
   after the demo if the machine is shared.
4. Do not paste sensitive personal text into the analyser on a shared
   machine — it is stored unencrypted in `backend/data/app.db`.
5. Do not present the system as a fact-checker; the disclaimer is part
   of the product, not a footnote.
6. If demonstrating the Vercel build, state that history there is
   ephemeral and the deployment is not live.
