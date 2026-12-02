# BanglaFakeNews2025 v3 — Dataset Audit

- **Source:** [https://data.mendeley.com/datasets/c6hf7g5f3t/3](https://data.mendeley.com/datasets/c6hf7g5f3t/3)
- **DOI:** 10.17632/c6hf7g5f3t.3
- **License:** CC BY 4.0
- **Files audited:** the two original Bangla files in `data/raw/` only. English translations in `data/raw/english/` were not used in any production model.
- **Citation note:** README.txt inside the v3 zip still carries the v1 DOI (10.17632/c6hf7g5f3t.1); the v3 DOI above is from the Mendeley Data landing page.

## File verification

| File | Rows | Bytes | SHA-256 |
|---|---|---|---|
| Bangla_Real_News_Dataset.xlsx | 2000 | 3506810 | `e0cc6d5a9522ab738c0ea8f7ebb95e1a54fa2c7ef5e84b81344442dbdf5dac4e` |
| Bangla_Fake_News_Dataset.xlsx | 2000 | 1297305 | `95d6cf3782cb4884df1cfb4665b56b4c5fafe4a4ff2e50d5e0e0c645800a7009` |

**Total rows:** 4000 (2000 real + 2000 fake) — balanced: yes

## Label reconciliation

- Real file `Label` values: {'1': 2000}
- Fake file `Label` values: {'0': 2000}
- Label matches filename in every row: True

## Duplicates

- **real:** exact headline+content duplicates: 3; normalized-text duplicates: 6; duplicate Article IDs: 0
- **fake:** exact headline+content duplicates: 0; normalized-text duplicates: 6; duplicate Article IDs: 0
- **Cross-label** normalized-text overlap: 0 distinct texts (0 rows) appear in both files.

## Relation label coverage (Module B input)

- Related: 3464
- Unrelated: 536

## Relation by label

- Real file: {'Related': 2000}
- Fake file: {'Related': 1464, 'Unrelated': 536}
- Note: All 536 Unrelated rows are in the fake file (real file is 100% Related). Relation is therefore correlated with Label; the headline-content model must be evaluated on its own labels, not mistaken for a truth detector.

## F-Type label coverage

- Not Applicable: 2000
- Fabricated: 1418
- Satire: 524
- Altered: 30
- Clickbaits: 28
- Real file: {'Not Applicable': 2000}
- Fake file: {'Fabricated': 1418, 'Satire': 524, 'Altered': 30, 'Clickbaits': 28}

## Category distribution

- Politics: 791
- International: 537
- Miscellaneous: 451
- Sports: 342
- National: 316
- Lifestyle: 193
- Education: 189
- Finance: 189
- Miscellaneous	: 181
- Technology: 178
- Entertainment: 170
- Editorial: 155
- Crime: 153
- Crime : 96
- Entertainment : 46
- Miscellaneous : 3
- Finance : 2
- Sports : 2
- National	: 1
- Finance	: 1
- Entertainmen: 1
- Lifestyle : 1
- Miscellaneous        : 1
- Internationa: 1

## Domain / Source

- Unique domains: 26; top 10: {'Facebook Page': 1432, 'Prothomalo': 600, 'Earki.com': 527, 'Samakal News': 365, 'Ittefaq': 322, 'News 24': 181, 'Bangladesh Pratidin': 157, 'Independent News': 141, 'Jamuna TV': 136, 'Independent news': 89}
- Unique sources: 45; top 10: {'Reporter': 2446, 'rumorscanner.com': 1125, 'fact-watch.org': 302, 'Reuters': 26, 'BBC': 10, 'jachai.org': 10, 'Al Jazeera': 8, 'AFP': 7, 'CNN': 6, 'Bold Sky': 6}

## Publication dates & §8 Date Anomaly Investigation

- Raw Range: 2021-01-01 → 2026-12-18 (valid 2021–2025 range: 2021-01-01 → 2025-12-31; missing: 0)
- Per year: {'2021': 571, '2022': 416, '2023': 559, '2024': 1306, '2025': 1147, '2026': 1}
- **Flagged Anomaly:** File `Bangla_Real_News_Dataset.xlsx`, Article ID `1417`, Raw Date `2026-12-18 01:00:00` (`Timestamp`), Domain `Samakal News`, Headline `বিজয় দিবসে জাতীয় স্মৃতিসৌধে কর্মসংস্থান ব্যাংকের শ্রদ্ধা` — preserved untouched in raw Excel; excluded from temporal evaluation (`time_based`).

## Length Distribution by Year & Canonical Publisher

- **2021** (n=571): all median 217w (Real 224w, Fake 79w)
- **2022** (n=416): all median 149w (Real 242w, Fake 30w)
- **2023** (n=559): all median 133w (Real 252w, Fake 52w)
- **2024** (n=1306): all median 196w (Real 246w, Fake 84w)
- **2025** (n=1147): all median 85w (Real 379w, Fake 49w)

## Relation Confounding Cross-Tabs (Length Bins & Top Publishers)

- By length bin: {'short_lt_60w': {'total': 1063, 'related': 1061, 'unrelated': 2, 'unrelated_pct': 0.19}, 'medium_60_149w': {'total': 730, 'related': 679, 'unrelated': 51, 'unrelated_pct': 6.99}, 'long_ge_150w': {'total': 2207, 'related': 1724, 'unrelated': 483, 'unrelated_pct': 21.88}}

## Text lengths by class

- **real headline:** {'empty': 0, 'chars_min': 15, 'chars_p10': 32, 'chars_p25': 39, 'chars_median': 48, 'chars_mean': 48.7, 'chars_p75': 57, 'chars_p90': 67, 'chars_max': 110, 'words_min': 2, 'words_p10': 5, 'words_p25': 6, 'words_median': 7, 'words_mean': 7.3, 'words_p75': 9, 'words_p90': 10, 'words_max': 15}
- **real content:** {'empty': 0, 'chars_min': 83, 'chars_p10': 795, 'chars_p25': 1152, 'chars_median': 1667, 'chars_mean': 2160.6, 'chars_p75': 2579, 'chars_p90': 4113, 'chars_max': 23120, 'words_min': 13, 'words_p10': 120, 'words_p25': 174, 'words_median': 253, 'words_mean': 326.7, 'words_p75': 390, 'words_p90': 618, 'words_max': 3354}
- **fake headline:** {'empty': 0, 'chars_min': 16, 'chars_p10': 37, 'chars_p25': 46, 'chars_median': 58, 'chars_mean': 59.4, 'chars_p75': 71, 'chars_p90': 83, 'chars_max': 241, 'words_min': 3, 'words_p10': 6, 'words_p25': 7, 'words_median': 9, 'words_mean': 9.0, 'words_p75': 11, 'words_p90': 13, 'words_max': 41}
- **fake content:** {'empty': 0, 'chars_min': 39, 'chars_p10': 143, 'chars_p25': 194, 'chars_median': 368, 'chars_mean': 649.3, 'chars_p75': 1034, 'chars_p90': 1426, 'chars_max': 10201, 'words_min': 6, 'words_p10': 21, 'words_p25': 28, 'words_median': 53, 'words_mean': 101.3, 'words_p75': 164, 'words_p90': 231, 'words_max': 1530}

## Missing values per column


### real
- Article ID: missing 0 (0.0%), unique 2000
- Domain: missing 0 (0.0%), unique 12
- Date: missing 0 (0.0%), unique 1891
- Category: missing 0 (0.0%), unique 19
- Headline: missing 0 (0.0%), unique 1990
- Content: missing 0 (0.0%), unique 1997
- Label: missing 0 (0.0%), unique 1
- Source: missing 0 (0.0%), unique 39
- Relation: missing 0 (0.0%), unique 1
- F-Type: missing 0 (0.0%), unique 1

### fake
- Article ID: missing 0 (0.0%), unique 2000
- Domain: missing 0 (0.0%), unique 21
- Date: missing 0 (0.0%), unique 1954
- Category: missing 0 (0.0%), unique 18
- Headline: missing 0 (0.0%), unique 2000
- Content: missing 0 (0.0%), unique 1990
- Label: missing 0 (0.0%), unique 1
- Source: missing 0 (0.0%), unique 8
- Relation: missing 0 (0.0%), unique 2
- F-Type: missing 0 (0.0%), unique 4

## Data-quality notes (verified, not assumed)

- Article IDs: Article IDs restart per file (both files use the same ID range), so an Article ID identifies a row only together with its file/label.
- Categories: 24 raw distinct values vs 12 claimed. Raw Category values contain trailing whitespace/tabs and truncated strings (e.g. 'Miscellaneous\t', 'Crime ', 'Entertainmen', 'Internationa'); the 12 claimed categories only appear after stripping whitespace. Training code must normalise Category before any grouped evaluation.
- Future-dated rows: 1. One row is dated 2026-12-18, outside the claimed 2021-2025 range; kept as-is, flagged here.
- Length: Real articles are much longer than fake ones (median content 250 vs 53 words). Content length therefore partly separates the classes; the model may lean on length-like TF-IDF patterns. Reported as a caveat, not fixed by trimming text.

## Notes

- Original files are preserved untouched in `data/raw/`. No records were silently discarded; duplicate handling happens in the training script and is reported in the evaluation report.
- Machine-readable outputs: `ml/reports/dataset_audit.json`, `backend/ml/reports/dataset_audit.json`, and `backend/ml/reports/dataset_statistics.csv`.