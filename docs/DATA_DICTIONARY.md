# BanglaNewsGuard — Data Dictionary (`docs/DATA_DICTIONARY.md`)

**Baseline:** v0.2.0-upgrade (commit `2d28c2c`, tag `v0.2.0-upgrade`), 2026-12-03.
**Sources:** `docs/DATASET_AUDIT.md`, `ml/reports/dataset_audit.json`,
`ml/reports/fake_real_evaluation.json`, `ml/artifacts/*.metadata.json`,
`backend/app/schemas.py`, `backend/app/models.py`,
`backend/app/services/sample_loader.py`, `backend/app/api/routes.py`,
`docs/API_DOCUMENTATION.md`, `docs/ML_METHODOLOGY.md`.

Every value in this document traces to one of those files. Where the tree
contains no file to ground a claim, the claim is marked **UNVERIFIED** or
stated as absent.

---

## 1. Source dataset — BanglaFakeNews2025 v3

| Item | Value |
|---|---|
| Dataset | BanglaFakeNews2025 v3, Mendeley Data |
| DOI | `10.17632/c6hf7g5f3t.3` |
| Licence | CC BY 4.0 |
| Files (in `data/raw/`, originals preserved untouched) | `Bangla_Real_News_Dataset.xlsx` (2,000 rows, 3,506,810 bytes, SHA-256 `e0cc6d5a…dac4e`); `Bangla_Fake_News_Dataset.xlsx` (2,000 rows, 1,297,305 bytes, SHA-256 `95d6cf37…a7009`) — full hashes in `docs/DATASET_AUDIT.md` |
| Total rows | 4,000 (2,000 Real + 2,000 Fake), balanced |
| Rows after deduplication | **3,987** (13 normalised duplicate rows dropped; 3 exact headline+content duplicates; 35 high-similarity pairs ≥ 0.90; 3,946 near-duplicate clusters) — `ml/reports/fake_real_evaluation.json`: `dedup` |
| English translations | `data/raw/english/` (`Translated_English_*`) — **not used in any production model** |
| Missing values | **0 missing in every column in both files** (`docs/DATASET_AUDIT.md`) |

> Note on two Relation totals: the audit counts **3,464 Related / 536 Unrelated**
> on the 4,000 raw rows; the refitted relation artifact metadata counts
> **3,451 Related / 536 Unrelated** on the 3,987 deduplicated rows. The
> difference (13) is exactly the deduplicated rows. Both numbers are correct
> for their row counts.

---

## 2. Dataset columns (all 10, as stored in the `.xlsx` files)

The sample loader (`backend/app/services/sample_loader.py`) preserves all
10 columns verbatim and returns them in `DatasetSampleResponse`
(`backend/app/schemas.py`). Column names below are the dataset's own
headers; the API field names are shown in parentheses where they differ.

### Article ID (`article_id`)

| Aspect | Detail |
|---|---|
| Meaning | Row identifier assigned by the dataset authors, per file |
| Type | Integer (Excel numeric) |
| Values | 1–2,000 in each file; **IDs restart per file** — the same ID exists in both files, so an Article ID identifies a row only together with its file / label |
| Missing / duplicates | 0 missing; 0 duplicate IDs within either file |
| Used as a model feature? | **No.** Never a feature; used only for audit tracing (e.g. the date-anomaly row, Article ID 1417) |
| Notes | `docs/DATASET_AUDIT.md`: "Article IDs restart per file … so an Article ID identifies a row only together with its file/label." |

### Domain (`domain`)

| Aspect | Detail |
|---|---|
| Meaning | Canonical publisher / outlet name for the article, as recorded in the dataset |
| Type | String |
| Values | 26 unique raw values; **22 canonical domains** after normalisation (`ml/reports/fake_real_evaluation.json`: `canonical_domains`) |
| Top values (raw) | Facebook Page 1,432; Prothomalo 600; Earki.com 527; Samakal News 365; Ittefaq 322; News 24 181; Bangladesh Pratidin 157; Independent News 141; Jamuna TV 136; Independent news 89 |
| Missing | 0 |
| Used as a model feature? | **No — explicitly excluded.** Domain is a leakage field: it is almost perfectly associated with the label (Cramér's V 0.9862; see §6). Exclusion is asserted by `tests/test_calibration_and_leakage.py` (per `docs/TEST-REPORT.md`) |
| Why it matters | Publisher confounding is the project's central limitation: Facebook Page (1,426 Fake / 0 Real) and Earki.com (527 Fake / 0 Real) together supply 97.9% of all Fake articles |

### Date (`date`)

| Aspect | Detail |
|---|---|
| Meaning | Publication date/time of the article |
| Type | Excel timestamp |
| Range | 2021-01-01 → 2026-12-18 (valid corpus range 2021–2025; 0 missing) |
| Per year | 2021: 571; 2022: 416; 2023: 559; 2024: 1,306; 2025: 1,147; 2026: 1 |
| Anomaly | **One future-dated row:** Article ID 1417, `Bangla_Real_News_Dataset.xlsx`, `2026-12-18 01:00:00`, Domain `Samakal News`. Kept untouched in the raw file, flagged in the audit, and **excluded from the time-based split** (time-based n = 2,447, not 2,448) |
| Used as a model feature? | **No.** Used only to build the time-based train/test split |
| Notes | Date is returned by the sample API as a string (`date: str` in `DatasetSampleResponse`) |

### Category (`category`)

| Aspect | Detail |
|---|---|
| Meaning | Topic category assigned by the dataset |
| Type | String |
| Values | **24 raw distinct strings**; 12 after stripping whitespace (e.g. `Miscellaneous\t`, `Crime `, `Entertainmen`, `Internationa` are truncation/whitespace noise). Counts (raw): Politics 791, International 537, Miscellaneous 451, Sports 342, National 316, Lifestyle 193, Education 189, Finance 189, Miscellaneous (tab) 181, Technology 178, Entertainment 170, Editorial 155, Crime 153, Crime (space) 96, Entertainment (space) 46, plus 9 further variants with ≤ 3 rows each |
| Missing | 0 |
| Used as a model feature? | **No.** Audit grouping only; training code must normalise Category before any grouped evaluation (`docs/DATASET_AUDIT.md`) |

### Headline (`headline`)

| Aspect | Detail |
|---|---|
| Meaning | Article headline, in Bangla, exactly as published |
| Type | String (Bangla text) |
| Length | Real: median 48 chars / 7 words (range 15–110 chars, 2–15 words). Fake: median 58 chars / 9 words (range 16–241 chars, 3–41 words). 0 empty in either file |
| Missing / uniqueness | 0 missing; Real headlines 1,990 unique of 2,000; Fake headlines 2,000 unique |
| Used as a model feature? | **Yes** — Module A input (combined with Content) and Module B headline-side input |
| API limit | Headline input is limited to **500 characters** (`backend/app/schemas.py`: `AnalyzeRequest.headline`, `max_length=500`) |

### Content (`content`)

| Aspect | Detail |
|---|---|
| Meaning | Article body text, in Bangla, exactly as published |
| Type | String (Bangla text) |
| Length | Real: median 253 words / 1,667 chars (mean 326.7 words; range 13–3,354 words). Fake: median 53 words / 368 chars (mean 101.3 words; range 6–1,530 words). 0 empty in either file |
| Missing / uniqueness | 0 missing; Real content 1,997 unique of 2,000; Fake content 1,990 unique |
| Used as a model feature? | **Yes** — Module A input (combined with Headline) and Module B content-side input |
| API limit | Content input is limited to **20,000 characters** (`backend/app/schemas.py`: `AnalyzeRequest.content`, `max_length=20000`) |
| Length caveat | Real articles are far longer than Fake ones (median 253 vs 53 words). Length alone separates the classes well (length-only diagnostic: 82.96% random accuracy), so the models partly rely on length-like TF-IDF patterns. See `docs/ERROR_ANALYSIS.md` |

### Label (`label`)

| Aspect | Detail |
|---|---|
| Meaning | Ground-truth Fake/Real class of the article |
| Type | Integer: **1 = Real, 0 = Fake** |
| Values | Real file: `{'1': 2000}`; Fake file: `{'0': 2000}`. Label matches the filename in every row |
| Missing | 0 |
| Used as a model feature? | **No — it is the target.** Module A is trained to predict it |
| API exposure | Sample responses expose `ground_truth_label` (`"Fake"` / `"Real"`) and `ground_truth_value` (0 / 1) |

### Source (`source`)

| Aspect | Detail |
|---|---|
| Meaning | Source attribution string recorded in the dataset (often a fact-checking site or wire service, not the publisher) |
| Type | String |
| Values | 45 unique raw values; **43 canonical sources** (`ml/reports/fake_real_evaluation.json`). Top: Reporter 2,446; rumorscanner.com 1,125; fact-watch.org 302; Reuters 26; BBC 10; jachai.org 10; Al Jazeera 8; AFP 7; CNN 6; Bold Sky 6 |
| Missing | 0 |
| Used as a model feature? | **No — explicitly excluded** (leakage field; Source Cramér's V 0.7553) |
| Note | `Source` and `Domain` are different fields: Domain is the publisher outlet; Source is the attribution string. Do not conflate them |

### Relation (`relation`)

| Aspect | Detail |
|---|---|
| Meaning | Whether the headline is related to the article content (Module B's target) |
| Type | String: `Related` / `Unrelated` |
| Values (raw, n = 4,000) | Related 3,464; Unrelated 536. Real file: 100% Related (2,000 / 0). Fake file: Related 1,464 / Unrelated 536 |
| Values (deduplicated, n = 3,987) | Related 3,451; Unrelated 536 (`ml/artifacts/relation.metadata.json`: `relation_counts`) |
| Missing | 0 |
| Used as a model feature? | **No — it is Module B's target.** It is also excluded from Module A features |
| Confounding warning | All 536 Unrelated rows are Fake, and 527 / 536 (98.32%) of them come from Earki.com (satire). Relation is therefore correlated with Label; Module B must be evaluated on its own labels and must never be mistaken for a truth detector. Within-Fake domain-grouped accuracy collapses to 2.23% (see `docs/ERROR_ANALYSIS.md`) |

### F-Type (`f_type`)

| Aspect | Detail |
|---|---|
| Meaning | Fake-news subtype, for Fake articles only |
| Type | String |
| Values | Fabricated 1,418; Satire 524; Altered 30; Clickbaits 28; Not Applicable 2,000 (all Real articles) |
| Missing | 0 |
| Used as a model feature? | **No — explicitly excluded** (leakage field; F-Type is a function of the label by construction) |
| Use | Error analysis only: e.g. in the time-based split, 120 of 299 false positives are Satire and 157 are Fabricated (`ml/reports/fake_real_evaluation.json`: `error_analysis`) |

---

## 3. Columns never used as features (leakage fields)

`Domain`, `Source`, `Relation`, `F-Type` — and `Label` itself (the target),
`Article ID`, `Date`, `Category` — are excluded from predictive features.
Only `Headline` + `Content` (cleaned Bangla text) are model inputs. This
exclusion is asserted by `tests/test_calibration_and_leakage.py`
(per `docs/TEST-REPORT.md`).

---

## 4. Cleaned / train / test data — what actually exists in the tree

**There are no cleaned, train, or test CSV files in the tree.**
`data/` contains only `data/raw/` (the two original `.xlsx` files plus
`data/raw/english/`) and `data/annotations/` (empty annotation templates,
0 human-labelled records collected). There is **no `data/processed/`**
folder (`.gitignore` mentions it, but it does not exist).

Cleaning and splitting happen in code, not in stored files:

| Stage | Definition (in code) | Counts |
|---|---|---|
| Raw | 4,000 rows from the two `.xlsx` files | 2,000 Real + 2,000 Fake |
| Deduplicated | Normalised-text dedup before any split (`ml/experiments.py`: `dedup`, `load_dataset`) | **3,987 rows** (Real 1,993, Fake 1,994) |
| Random stratified split (seed 42) | 80/20 stratified holdout | Train **3,189** / test **798** (per every artifact `.metadata.json`: `training_count` / `test_count`) |
| Near-duplicate-grouped split | Cluster-grouped `GroupShuffleSplit`, 3,946 clusters | Test n = 797 |
| Source-grouped split | Canonical-domain `GroupShuffleSplit` | Test n = 2,036 |
| Time-based split | Train on earlier dates, test on later dates; Article ID 1417 excluded | Test n = 2,447 |
| Calibration 3-way split | Disjoint split inside the training data only | train_base 1,913 / cal_fit 638 / cal_val 638, `fit_eval_overlap_count: 0` (`ml/reports/calibration_report.json`: `leakage_audit`) |
| Relation model | Refit on the full deduplicated set after evaluation | `rows_refit_full`: 3,987; relation counts Related 3,451 / Unrelated 536 |

Machine-readable audit outputs that do exist: `ml/reports/dataset_audit.json`
and `ml/reports/dataset_statistics.csv`.

> Historical note: an earlier (pre-upgrade) audit used a stricter dedup
> (same headline **or** same content) giving 3,969 rows with a 3,175 / 794
> split. The shipped v0.2.0-upgrade artifacts use the 3,987-row dedup and
> the 3,189 / 798 split above. Do not mix the two.

---

## 5. API schemas (`backend/app/schemas.py`)

### 5.1 `AnalyzeRequest` — POST `/api/analyze`

| Field | Type | Rule |
|---|---|---|
| `headline` | `str \| None`, max 500 chars | Stripped of surrounding whitespace before validation |
| `content` | `str \| None`, max 20,000 chars | Stripped of surrounding whitespace before validation |
| (whole request) | — | At least one of headline/content must be non-empty, otherwise **422**. Empty headline + empty content are never accepted |

### 5.2 `AnalyzeResponse` — 201 on success

| Field | Type | Meaning |
|---|---|---|
| `id` | int | History record id, or `0` if history is disabled (`BNG_HISTORY_ENABLED=0`) |
| `prediction` | `"fake_like"` \| `"real_like"` | Module A verdict (display wording is "সম্ভাব্য …" — "likely …", never a confirmed label) |
| `display_label` | str | Bangla display label: `সম্ভাব্য সত্য` (likely real) / `সম্ভাব্য ভুয়া` (likely fake) |
| `model_score` | float \| null | Max predicted probability (confidence) |
| `probabilities` | dict | `{"real": …, "fake": …}` |
| `model` | str | `"Logistic Regression"` |
| `model_version` | str \| null | e.g. `fake-real-v3-sigmoid` |
| `model_calibration_method` | str \| null | e.g. `"sigmoid"` (Platt) |
| `prediction_status` / `prediction_statuses` | str / list[str] | e.g. `"Normal prediction"`, `"Low Confidence"`, `"Insufficient Text"`, `"High OOV"`, `"Language Mismatch"` |
| `requires_verification` | bool | Always `true` |
| `disclaimer` | str | `"This is an automated ML prediction, not independent fact verification."` |
| `headline` | str \| null | Echo of the submitted headline |
| `created_at` | datetime | Timestamp of the saved history record (or request time if history is off) |
| `relation` | `RelationResult` \| null | Module B block (see §5.3) |
| `relation_model` / `relation_model_version` | str \| null | `"Logistic Regression"` / e.g. `relation-paired-v2` |
| `relation_model_prediction` | str \| null | Raw Module B model prediction, kept separate from the triage assessment |
| `lexical_overlap_score` | float \| null | Headline–content lexical overlap score |
| `possible_mismatch_warning` | `MismatchWarning` \| null | Non-overwriting mismatch warning with matched/missing terms and digits |
| `explanation_fake_real` / `explanation_relation` | `Explanation` \| null | Coefficient-based top features (`token`, `contribution`, `direction`), decision margin, method, note |
| `explanation_summary_en` / `explanation_summary_bn` | str \| null | Bilingual explanation summaries |
| `uncertainty` / `uncertainty_warning` | `Uncertainty` \| null | `max_probability`, `oov_rate`, `bangla_char_ratio`, `low_confidence`, `outside_distribution`, `short_input`, `unusual_input`, `token_count`, `thresholds_applied`, `prediction_status(es)`, `uncertain`, `reasons`, `reasons_bn` |

### 5.3 `RelationResult`

| Field | Type | Meaning |
|---|---|---|
| `prediction` | `"related"` \| `"unrelated"` | Module B model prediction |
| `display_label` | str | `সম্পর্কিত` / `অসম্পর্কিত` |
| `model_score` | float \| null | Module B confidence |
| `probabilities` | dict \| null | Related/unrelated probabilities |
| `relation_model_prediction` | str \| null | Same as `prediction`, preserved separately so triage never overwrites it |
| `lexical_overlap_score` | float \| null | Overlap score (threshold 0.42, selected on validation) |
| `possible_mismatch_warning` | bool | Whether the overlap guard fired |
| `overlap` | dict \| null | `word_overlap`, `stem_overlap`, `char3_overlap`, `bigram_overlap`, `lexical_overlap_score` |
| `mismatch_guard_triggered` | bool | Same guard, exposed separately |
| `relation_assessment` | `"Related"` \| `"Possibly Unrelated"` \| `"Insufficient Evidence"` \| null | 3-way triage (`ml/explain.py`: `assess_relation_triage`) — a user-facing assessment, not the model prediction |
| `relation_assessment_bn` | str \| null | Bangla triage label |
| `assessment_reason` / `assessment_reason_bn` | str \| null | Bilingual reason for the triage |
| `matched_terms` / `missing_terms` | list[str] | Headline terms found / not found in the content |
| `matched_digits` / `missing_digits` | list[str] | Numbers found / not found in the content |

### 5.4 History and statistics schemas

| Schema | Fields |
|---|---|
| `HistoryItem` (GET `/api/history` list) | `id`, `headline`, `text_excerpt` (first 200 chars of the stored `content`, with `…` if truncated), `prediction`, `display_label`, `model_score`, `model_version`, `created_at` |
| GET `/api/history/{id}` (plain dict, not a schema class) | `id`, `headline`, `content` (full stored text), `prediction`, `display_label`, `model_score`, `probabilities` (`{"real": …, "fake": …}`), `model_version`, `relation` (`prediction`, `display_label`, `model_score`, `probabilities: null`), `created_at` |
| `StatisticsResponse` (GET `/api/statistics`) | `total_analyses`, `fake_like`, `real_like`, `average_model_score` (null when no rows), `last_analyzed_at` (null when no rows) |
| `HealthResponse` (GET `/api/health`) | `status` (`"ok"` / `"degraded"`), `model_loaded`, `model`, `model_version`, `database` (`"ok"` / `"error"`) |
| `ModelMetricsResponse` (GET `/api/model/metrics`) | `status` (`"ok"` / `"no_model"`), `models` (fake_real + relation: loaded flag, model, version, production artifact, calibration method, artifact SHA-256 prefix), `evaluation` (the full contents of 8 `ml/reports/*.json` files), `notes` |
| `SampleStatusResponse` (GET `/api/samples/status`, `/api/samples/info`) | `fake_count`, `real_count`, `total_count`, `fake_available`, `real_available`, `fake_source`, `real_source`, `columns` (the 10 dataset column names), `default_first_dataset` (`"fake"`), `message` |
| `DatasetSampleResponse` (GET `/api/samples/random`, POST `/api/samples/next`) | `record_index`, `dataset_type` (`"fake"` / `"real"`), `dataset_source`, `ground_truth_label` (`"Fake"` / `"Real"`), `ground_truth_value` (0 / 1), `source_file`, plus all 10 dataset columns (`article_id`, `domain`, `date`, `category`, `headline`, `content`, `label`, `source`, `relation`, `f_type`), `fields` (dict of all columns), `fake_pool_total`, `real_pool_total`, `remaining_in_pool`, `cycle_reset`, `fallback_used`, `next_dataset_type`, `next_dataset_source`, `next_ground_truth_label` |
| `NextSampleRequest` (POST `/api/samples/next`) | `last_type` (`"fake"` / `"real"` / null), `dataset_type`, `seen_fake_indices` (list, max 10,000), `seen_real_indices` (list, max 10,000) |

---

## 6. History table columns (`backend/app/models.py` — table `analyses`)

See `docs/DATABASE_DESIGN.md` for the full design. Summary:

| Column | SQLAlchemy type | Nullable | Meaning |
|---|---|---|---|
| `id` | Integer, PK, autoincrement | No | History record id |
| `headline` | String(500) | Yes | Submitted headline, as submitted |
| `content` | Text | No | **Known defect (baseline state):** `backend/app/api/routes.py` stores `" ".join([headline, content])` here, so the stored `content` duplicates the headline instead of holding the body alone, despite the separate `headline` column |
| `prediction` | String(20) | No | `fake_like` / `real_like` |
| `display_label` | String(50) | No | Bangla display label |
| `model_score` | Float | Yes | Max probability |
| `prob_real` | Float | Yes | P(real) |
| `prob_fake` | Float | Yes | P(fake) |
| `model_version` | String(100) | Yes | e.g. `fake-real-v3-sigmoid` |
| `relation_prediction` | String(20) | Yes | `related` / `unrelated` (added by migration, see `docs/DATABASE_DESIGN.md`) |
| `relation_display_label` | String(50) | Yes | `সম্পর্কিত` / `অসম্পর্কিত` |
| `relation_score` | Float | Yes | Module B confidence |
| `created_at` | DateTime | No | UTC timestamp, default `datetime.now(timezone.utc)` |

**Not stored (no columns exist):** uncertainty status, explanation data,
`relation_model_version`. Reopened history records therefore show only the
stored fields; no explanation is synthesised for old records.

---

## 7. Unverified / absent items

- **No cleaned/train/test CSV files** exist in the tree (see §4). Any
  reference to such files as shipped artefacts would be inaccurate.
- **No CSV dataset loading path** was found in the code (Excel loading is
  verified in `ml/experiments.py` and `backend/app/services/sample_loader.py`);
  CSV support is **UNVERIFIED** (`docs/V1_GAP_ANALYSIS.md` §4).
- Per-article latency figures recorded in the evaluation JSONs (e.g.
  calibrated random 0.388 ms/article) were **not re-measured** during the
  audit; treat them as reported, not independently verified.
- The sample loader's `columns` list in `SampleStatusResponse` is the 10
  dataset column names; the exact ordering is whatever
  `backend/app/services/sample_loader.py` returns at runtime and was not
  transcribed here.
