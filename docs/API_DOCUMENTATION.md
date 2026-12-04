# BanglaNewsGuard — API Documentation

Base URL (local): `http://127.0.0.1:8000`
Interactive docs (OpenAPI/Swagger UI): `http://127.0.0.1:8000/docs`
OpenAPI JSON: `http://127.0.0.1:8000/openapi.json`

All examples below are real responses captured from the running server
on 2026-12-02 (production models trained on BanglaFakeNews2025 v3).
No example value is invented.

## Authentication

None. The API is local-only by default (binds `127.0.0.1`). Do not
expose it to the public internet without adding authentication.

## Rate limiting

`POST /api/analyze` is limited to **30 requests per minute per client IP**
(default). Exceeding it returns `429` with
`{"detail": "Too many requests. Please wait a minute and try again."}`.
Change with `BNG_RATE_LIMIT_PER_MINUTE`. Other endpoints are not throttled.

## Endpoints

### GET / (Frontend Web Interface)

Serves the built React single-page application (`frontend/dist/index.html`) along with bundled `/assets/*` and `/favicon.svg` static files, enabling direct browser access on `http://127.0.0.1:8000/` and deep links such as `/dashboard`, `/analyze`, `/result/:id`, `/history`, and `/methodology`.

### GET /api/status

Service status and application version metadata (moved from root `/` so `/` serves the web UI).

```json
{
  "service": "BanglaNewsGuard",
  "description": "An Explainable Machine Learning-Based Bangla Fake News Detection System",
  "version": "v1.0",
  "developer": "Md. Rafiul Karim",
  "copyright": "© 2026 Md. Rafiul Karim. All rights reserved.",
  "status": "ok",
  "model_loaded": true
}
```

### GET /api/health

```json
{
  "status": "ok",
  "app_version": "v1.0",
  "model_loaded": true,
  "model": "Logistic Regression",
  "model_version": "fake-real-v3-sigmoid",
  "database": "ok"
}
```

`status` is `"degraded"` and `model_loaded` is `false` when no model
file is available. `model`/`model_version` are then `null`.

### GET /api/model/metrics

Real holdout & diagnostic metrics (`seed = 42`), read dynamically from
`ml/reports/fake_real_evaluation.json`, `ml/reports/relation_evaluation.json`,
`ml/reports/calibration_report.json`, `ml/reports/length_bias_evaluation.json`,
`ml/reports/synthetic_stress_report.json`, and `ml/reports/dataset_audit.json`:

```json
{
  "status": "ok",
  "models": {
    "fake_real": {"loaded": true, "model": "Logistic Regression", "version": "fake-real-v3-sigmoid", "production_artifact": "fake_real_production.joblib", "calibration_method": "sigmoid"},
    "relation": {"loaded": true, "version": "relation-paired-v2", "production_artifact": "relation.joblib"}
  },
  "evaluation": {
    "fake_real": {"task": "fake_real", "seed": 42, "splits": {"...": "..."}, "publisher_generalization": {"group_kfold_5": {}, "stratified_group_kfold_5": {}, "leave_one_publisher_out": []}},
    "relation": {"task": "relation", "seed": 42, "splits": {"random_stratified": {"logreg_relation": {"accuracy": 0.9862, "balanced_accuracy": 0.9723, "macro_f1": 0.9704}}}},
    "length_bias": {"task": "length_bias_diagnostics", "seed": 42, "splits": {"...": "..."}},
    "synthetic_stress": {"benchmark_type": "SYNTHETIC_STRESS_TEST_ONLY", "n_real_articles_tested": 50}
  },
  "notes": ["Metrics are holdout metrics (seed 42). Random-split numbers measure same-publisher performance only; see canonical source-grouped, StratifiedGroupKFold, LOGO, and length-bias evaluations for generalization limits.", "Validation splits selected hyperparameters, calibration methods, and uncertainty/overlap thresholds — never test splits."]
}
```

When no model or report exists: `{"status": "no_model", "models": {...}, "evaluation": {}, "notes": [...]}` with HTTP 200.

Headline numbers (random stratified split, `n = 798`, seed 42):

| Model | Accuracy | Balanced Acc | Macro-F1 |
|---|---|---|---|
| **Module A Production (`fake-real-v3-sigmoid`, Platt Sigmoid `C=3.0` cal holdout)** | **95.24%** | **95.24%** | **95.24%** |
| Module A Raw LogReg Baseline (`logreg_reg_tuned`, `C=3.0`, historical `fake-real-raw-v2`) | 95.11% | 95.11% | 95.11% |
| Module A Word+Char LogReg (`C=1.0`) | 95.86% | 95.86% | 95.86% |
| Module A Word+Char+LSA (`TruncatedSVD=64`) | 95.24% | 95.24% | 95.24% |
| Module A Baseline LogReg H+C (`C=1.0`) | 94.74% | 94.74% | 94.73% |
| Module A Linear SVM H+C (`C=0.5`) | 95.61% | 95.61% | 95.61% |
| Module B Paired v2 (`relation-paired-v2`, `C=2.0`) | 98.62% | 97.23% | 97.04% |

Canonical source-grouped split (`n = 2,036`): Module A collapses to `29.17%` (`logreg_reg_tuned` `C=3.0`) / `29.03%` (`C=1.0`); `StratifiedGroupKFold(5)` `logreg_word_balanced` achieves **`50.51%` Pooled OOF accuracy (`35.85%` Macro-F1)** (`70.18%` mixed-fold mean). Time-based split excluding anomalous `Article ID 1417` (`n = 2,447`, pre-2024 isolated 3-way split): calibrated `platt_sigmoid` `93.34%` (`ECE 0.0589`, ROC-AUC `0.9879`), `word_char_lsa_platt` `92.97%` (`ECE 0.0574`), `logreg_reg_tuned` `87.41%`, Word+Char `89.50%`, uncalibrated Word+Char+LSA `92.40%`, Linear SVM `90.68%`. Within-Fake Paired Module B (`n = 399`): `94.99%` acc / `96.28%` balanced acc (`within_fake_domain_grouped`: `2.23%`). Full tables: `docs/MODEL_EVALUATION.md`, `docs/results/MODEL_COMPARISON_VERIFICATION.md` & `ml/reports/EXPERIMENTS.md`.

### POST /api/analyze — 201

Analyzes one Bangla news item with **both** models and returns
explanations plus uncertainty flags.

Request:

```json
{
  "headline": "রাজাকারের দল জামায়াত ইসলামীর সাথে এনসিপি জোট করলে আমি পদত্যাগ করব",
  "content": "আসন্ন ত্রয়োদশ জাতীয় সংসদ নির্বাচন উপলক্ষে বাংলাদেশ জামায়াতে ইসলামীর নেতৃত্বাধীন হয়ে ১০ দল জোট বা সমঝোতা করেছে..."
}
```

Limits: headline max 500 chars, content max 20,000 chars. At least one
of the two must be non-empty.

Response (abridged — real values from the live server):

```json
{
  "id": 4,
  "prediction": "fake_like",
  "display_label": "সম্ভাব্য ভুয়া",
  "model_score": 0.9434,
  "probabilities": {"real": 0.0566, "fake": 0.9434},
  "model": "Logistic Regression",
  "model_version": "fake-real-v3-sigmoid",
  "model_calibration_method": "sigmoid",
  "requires_verification": true,
  "disclaimer": "This is an automated ML prediction, not independent fact verification.",
  "headline": "রাজাকারের দল জামায়াত ইসলামীর সাথে এনসিপি জোট করলে আমি পদত্যাগ করব",
  "created_at": "2026-12-02T17:36:12.366649",
  "relation": {
    "prediction": "related",
    "display_label": "সম্পর্কিত",
    "model_score": 0.9520,
    "probabilities": {"unrelated": 0.0480, "related": 0.9520},
    "relation_model_prediction": "related",
    "lexical_overlap_score": 1.0,
    "possible_mismatch_warning": false,
    "overlap": {"sufficient_inputs": true, "word_overlap": 1.0, "char3_overlap": 1.0, "bigram_overlap": 1.0, "lexical_overlap_score": 1.0, "possible_mismatch_warning": false}
  },
  "relation_model": "Logistic Regression",
  "relation_model_version": "relation-paired-v2",
  "explanation_fake_real": {
    "predicted_label": 0,
    "top_features": [
      {"token": "সাথে", "contribution": 0.436, "direction": "towards_predicted"}
    ]
  },
  "explanation_relation": {
    "predicted_label": 1,
    "top_features": [{"token": "pair:headline_word_overlap", "contribution": 0.225, "direction": "towards_predicted"}]
  },
  "uncertainty": {
    "max_probability": 0.9434,
    "oov_rate": 0.0,
    "low_confidence": false,
    "outside_distribution": false,
    "short_input": false,
    "token_count": 58,
    "uncertain": false,
    "reasons": []
  },
  "uncertainty_warning": {
    "uncertain": false,
    "short_input": false,
    "low_confidence": false,
    "outside_distribution": false,
    "token_count": 58,
    "reasons": []
  }
}
```

Field meanings:

- `prediction` — `fake_like` | `real_like`; `display_label` is the Bangla label.
- `model_score` — probability of the predicted class (0–1). **Not** a guarantee of truth.
- `relation` — `related` | `unrelated` (headline vs content). `null` when the relation model is not loaded. Related does **not** mean the claim is true.
- `relation_model_prediction` / `lexical_overlap_score` / `possible_mismatch_warning` — explicit non-overwriting Priority 3 fields: `lexical_overlap_score` and `possible_mismatch_warning` warn about low lexical overlap without altering `relation_model_prediction`.
- `explanation_*` — top TF-IDF & paired similarity features by `feature_value × coefficient` contribution. Statistical signals only, not factual evidence.
- `uncertainty` / `uncertainty_warning` — true when confidence `< 60%` (`low_confidence`), distinct OOV `> 50%` (`outside_distribution`), or input `< 25` words (`short_input`). `short_input` warns without mutating the prediction.

Errors:

| Status | Meaning |
|---|---|
| 201 | Created and stored (when history is enabled) |
| 422 | Empty headline+content, wrong types, or over the length limits |
| 429 | Rate limit (30/min/IP by default) |
| 503 | No trained model loaded — the API never fabricates a prediction |
| 500 | Unexpected error; body is generic (`{"detail": "Internal server error."}`), no traceback or file path is exposed |

### GET /api/history?limit=20&offset=0&q=&prediction=all&sort=created_at_desc

```json
{
  "total": 4,
  "items": [
    {"id": 4, "headline": "…", "text_excerpt": "…", "prediction": "fake_like", "display_label": "সম্ভাব্য ভুয়া", "model_score": 0.9984, "model_version": "fake-real-v3-sigmoid", "created_at": "2026-12-02T17:36:12.366649"}
  ]
}
```

Parameterized full-database filtering/sorting (`limit` 1–100, `offset` ≥ 0, `q` substring filter across `headline`/`content`/`display_label`, `prediction` in `all|fake_like|real_like`, `sort` in `created_at_desc|created_at_asc|score_desc|score_asc`). Only a 200-char excerpt of `content` is returned in the list (`headline` is stored separately).

### GET /api/history/export?format=json&scope=all&include_content=false

Downloads filtered history records as an attachment in either `json` (`application/json`) or UTF-8 BOM `csv` (`text/csv`). Supports `q`, `prediction`, `sort`, `limit`/`offset` (when `scope=page`), and privacy-by-default `include_content=false` (omits full article body unless explicitly opted in). CSV cells beginning with `=`, `+`, `-`, `@`, `\t`, or `\r` are escaped against spreadsheet formula injection.

### GET /api/history/{id}

Full record, including separate `headline` and `content`, `probabilities`, `relation`, and persisted JSON details (`model_calibration_method`, `prediction_status`, `explanation_fake_real`, `explanation_relation`, `explanation_summary_en`/`bn`, `uncertainty`, and `possible_mismatch_warning` for newly analyzed records; `null` for legacy pre-v1.0 records).
Unknown id → `404 {"detail": "History item not found."}`.

### DELETE /api/history/{id} — 204

Deletes one record. Unknown id → 404.

### DELETE /api/history — 200

Deletes all history. Returns `{"deleted": <count>}`.

### GET /api/statistics

```json
{"total_analyses": 4, "fake_like": 2, "real_like": 2, "average_model_score": 0.632, "last_analyzed_at": "2026-11-30T19:29:59.935650"}
```

## Configuration (environment variables)

| Variable | Default | Meaning |
|---|---|---|
| `BNG_PRODUCTION_MODEL_PATH` | `ml/artifacts/fake_real_production.joblib` | Fake/Real production model |
| `BNG_RELATION_MODEL_PATH` | `ml/artifacts/relation.joblib` | Relation model |
| `BNG_MODEL_PATH` | `ml/artifacts/model.joblib` | Legacy single-model fallback |
| `BNG_DB_PATH` | `backend/data/app.db` (`/tmp/banglanewsguard.db` on Vercel) | SQLite history file |
| `BNG_FRONTEND_ORIGIN` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed CORS origin(s), comma-separated |
| `BNG_HOST` / `BNG_PORT` | `127.0.0.1` / `8000` | Backend bind address/port |
| `BNG_HISTORY_ENABLED` | `1` | `0` disables storing history |
| `BNG_RATE_LIMIT_PER_MINUTE` | `30` | Analyze rate limit per IP |

No secrets are used by this API. No setting value is ever returned in
a response.
