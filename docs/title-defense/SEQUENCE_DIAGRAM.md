# Sequence Diagrams

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Date | December 2026 |

---

## 1. Analyse a news item (main success flow)

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant API as FastAPI Backend
    participant VAL as Pydantic Validation
    participant PRED as Predictor Service
    participant MLA as Module A Pipeline<br/>(TF-IDF + LogReg)
    participant MLB as Module B Pipeline<br/>(TF-IDF + LogReg)
    participant EXP as Explanation Builder
    participant DB as SQLite (analyses)

    User->>FE: Paste headline + content,<br/>click "Analyze News"
    FE->>FE: Client-side validation<br/>(non-empty, length limits)
    FE->>API: POST /api/analyze {headline, content}
    API->>VAL: Validate request
    alt Invalid / empty
        VAL-->>API: 422 + message
        API-->>FE: 422 error
        FE-->>User: Inline error message
    else Valid
        API->>PRED: predict(headline, content)
        PRED->>PRED: clean_bangla_text()<br/>(same as training)
        PRED->>MLA: headline + content
        MLA-->>PRED: label, score, probabilities
        PRED->>MLB: headline + content
        MLB-->>PRED: Related/Unrelated, score
        PRED->>EXP: coefficient contributions
        EXP-->>PRED: top words per model
        PRED->>PRED: Uncertainty check<br/>(low confidence / OOD)
        PRED-->>API: result object
        API->>DB: INSERT analysis record
        DB-->>API: id, created_at
        API-->>FE: 201 + full result
        FE->>FE: Navigate to /result/:id
        FE-->>User: Two verdict cards +<br/>explanation + warnings
    end
```

**Plain-text description.** The user pastes a headline and article
and clicks Analyze. The frontend first validates locally (something
must be entered; lengths are within limits). It then POSTs to
`/api/analyze`. The backend validates again with Pydantic; invalid or
empty input returns 422 and the frontend shows the error inline. For
valid input, the predictor cleans the text with the same function used
in training, runs Module A (fake/real) and Module B (consistency)
independently, builds word-level explanations from each model's
coefficients, and checks uncertainty. The record is saved to SQLite,
the backend returns 201 with the full result, and the frontend
navigates to the Result page showing both verdict cards, the
explanation and any warning.

## 2. Missing-model flow (fail closed)

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant API as FastAPI Backend

    FE->>API: GET /api/health
    API-->>FE: {status: "degraded", model_loaded: false}
    FE-->>User: Amber banner: "Model not loaded.<br/>Train it with python -m ml.train"
    User->>FE: (Analyze button disabled)
    Note over FE,API: If a request is forced anyway:
    FE->>API: POST /api/analyze {...}
    API-->>FE: 503 + message (no fabricated prediction)
    FE-->>User: "The trained model is not available yet."
```

**Plain-text description.** On page load the frontend checks
`/api/health`. If no model is loaded, it shows an amber banner
explaining that training is needed and disables the Analyze button.
If an analyze request is somehow still sent, the backend returns 503
and no prediction is fabricated. This is the specified behaviour until
Milestone 2 produces a trained model.

## 3. View history and open a past result

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant API as FastAPI Backend
    participant DB as SQLite (analyses)

    User->>FE: Open History page
    FE->>API: GET /api/history?limit=20&offset=0
    API->>DB: SELECT analyses ORDER BY created_at DESC
    DB-->>API: rows
    API-->>FE: 200 + items + total
    FE-->>User: History table rendered
    User->>FE: Click a row
    FE->>API: GET /api/history/{id}
    API->>DB: SELECT by id
    alt Found
        DB-->>API: row
        API-->>FE: 200 + record
        FE-->>User: Result page (verdicts + scores)
    else Not found
        DB-->>API: no row
        API-->>FE: 404
        FE-->>User: "Result not found"
    end
```

**Plain-text description.** The History page fetches a paginated list
from `GET /api/history` and renders the table. Clicking a row fetches
that record from `GET /api/history/{id}` and shows its Result page.
A deleted or unknown id returns 404 and a "Result not found" message.
Note: the backend stores predictions and scores, not per-word
feature weights, so a reloaded result shows the verdicts and scores
but does not re-derive the explanation — the Result page states this
honestly.

## 4. Delete history

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant API as FastAPI Backend
    participant DB as SQLite (analyses)

    User->>FE: Click delete on a record
    FE->>API: DELETE /api/history/{id}
    API->>DB: DELETE WHERE id = ?
    DB-->>API: deleted
    API-->>FE: 204 No Content
    FE->>FE: Remove row from table
    FE-->>User: Record deleted
    User->>FE: Click "Clear all history"
    FE->>API: DELETE /api/history
    API->>DB: DELETE all rows
    DB-->>API: done
    API-->>FE: 200
    FE-->>User: Empty state shown
```

**Plain-text description.** Deleting one record calls
`DELETE /api/history/{id}` (204) and removes the row from the table.
Clearing all history calls `DELETE /api/history` (200) and the page
shows its empty state.

---

*Diagrams describe the implemented backend and frontend. The
`GET /api/model/metrics` flow (Milestone 3) is: frontend (or any
client) calls the endpoint; the backend reads the saved Milestone 2
report files and returns the metrics JSON; no model is loaded for this
call.*
