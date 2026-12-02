# Title Defense Presentation Outline

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Supervisor | Nazia Nuzhat, Lecturer, Dept. of CSE, DIU |
| Date | December 2026 |
| Duration | 10–12 minutes talk + questions (adjust to the committee's slot) |

> **Template note.** The current official DIU CSE Title Defense
> template could not be accessed (see `PROJECT_PROPOSAL.md`). This
> outline follows the standard sections evidenced by the DIU Faculty of
> Science and Information Technology *Final Year Project/Thesis Students
> Guide* and by past DIU CSE final-year defense decks: Introduction;
> Aim and Objectives; Literature Review; Proposed Model; Design &
> Development; Testing and Evaluation; Result Analysis; Conclusion;
> Future Work; References. If the department issues a current template,
> re-order and re-format to match it.

---

## Slide 1 — Title slide

- Project title (full, as approved).
- "BanglaNewsGuard" system name.
- Student name, ID; supervisor name; Department of CSE, DIU; date.
- One-line tagline: *"An explainable, local-first Bangla news
  screening tool — fake/real classification, headline–content
  consistency, and word-level explanations."*

## Slide 2 — Outline

- The sections below, in order (one line each).

## Slide 3 — Introduction: the problem in the real world

- Bangla news reaches readers through portals and social media;
  headlines travel faster than articles.
- Two harms: fabricated/manipulated content, and headlines that
  misrepresent their article.
- No lightweight, explainable, local tool exists for an ordinary
  Bangla reader.
- Key number: 536 of 4,000 audited headlines (13.4%) are Unrelated to
  their articles.

## Slide 4 — Problem statement (formal)

- Given headline + article, the system must: classify fake/real;
  judge headline–content consistency; explain both; warn on
  uncertainty.
- Must never claim factual truth; never show "VERIFIED TRUE" /
  "PROVEN FAKE".

## Slide 5 — Aim and objectives

- Aim (one sentence).
- Objectives O1–O9 (short form, grouped: data audit; two models;
  explainability; uncertainty; backend; frontend; testing; docs).

## Slide 6 — Literature review (1): datasets

- BanFakeNews (Hossain et al., 2020): ~50k, LREC 2020 — first large
  resource, imbalanced.
- BanFakeNews-2.0 (Shibu et al., 2025): 60k, IndoNLP 2025 — BERT
  F1 87%, LLM F1 89%; GPU-scale benchmarks.
- BanglaFakeNews2025 v3 (this project's data): 4,000, balanced, with
  Relation + F-Type labels; Mendeley DOI 10.17632/c6hf7g5f3t.3.

## Slide 7 — Literature review (2): methods and explainability

- Manipulated-news detection (Akther et al., 2025): knowledge-driven
  approach; manipulation as a distinct signal.
- LSTM ensemble (Rinky et al., 2025): 11,839 articles, 82.43%
  accuracy (authors' page) — deep model, no explanation.
- LIME (Ribeiro et al., 2016): local explanations; considered, not
  adopted — coefficient method chosen instead (reasons on the slide).

## Slide 8 — Research gap and contribution

- Gap table (5 gaps → how this project addresses each).
- Honest framing: not first, not most accurate, not a fact-checker.
- Contribution: the combination — two models + explanation +
  uncertainty + audit, in one working local system.

## Slide 9 — Dataset audit (Milestone 0)

- 4,000 articles; 2,000 real / 2,000 fake; 2021–2025.
- Relation: Related 3,464 / Unrelated 536 (all Unrelated are fake).
- F-Type: Fabricated 1,418 / Satire 524 / Altered 30 / Clickbaits 28.
- Duplicates: real 3 exact + 6 normalised; fake 0 + 6; 0 cross-label.
- Anomalies: 24 raw Category values vs 12 claimed; one row dated
  2026-12-18; median length 250 vs 53 words; IDs restart per file.
- "What we did about each" (one line per finding).

## Slide 10 — Proposed model / methodology

- Pipeline diagram: input → clean (NFC, URL/HTML removal) → TF-IDF
  → Logistic Regression (Module A: headline+content; baseline:
  content-only; comparison: Linear SVM) → Module B (consistency) →
  explanation (coefficients) → uncertainty check → result.
- Splits: stratified holdout, seed 42, duplicate-group separation,
  source-grouped and time-based splits reported separately.
- Features never used: Domain, Source, F-Type, Relation, Article ID.

## Slide 11 — System architecture

- Monolith diagram: React frontend → FastAPI backend → predictor
  service → scikit-learn pipelines + SQLite.
- Stack: Python 3.12, scikit-learn, FastAPI, React 19 + Vite +
  Tailwind v4, SQLite. No GPU, no paid APIs.
- Honest note: React+Vite (not Next.js) — preserving working code.

## Slide 12 — Design & development: what was built

- Screenshots: Home/Dashboard, Analyzer, Result (two verdict cards +
  explanation + warning), History.
- Endpoints table (health, analyze, model/metrics, history,
  statistics).
- Demo: run one live analysis if the environment allows (have a
  recorded fallback).

## Slide 13 — Testing and evaluation

- Test levels: unit (17 passed baseline), live integration (35/35
  baseline), browser checks (6/6), lint + build.
- Milestone 2 results table: accuracy, precision, recall, macro-F1,
  per-class F1, confusion matrices — random split vs grouped splits.
  **Module A random: LogReg H+C 94.74% / 94.73 macro-F1; content-only 94.99% / 94.98; SVC 95.99% / 95.99.
  Grouped: 24.51% (limitation). Time-based: LogReg 83.17% / SVC 89.99%.
  Module B random: 98.12% / 96.06 macro-F1.**

## Slide 14 — Result analysis

- Headline+content vs content-only: what the headline adds.
  **On the random split the headline adds nothing (94.74% vs 94.99% accuracy — content-only is
  slightly ahead); on the time split it adds ~1.3 points (83.17% vs 81.90%).
  On the grouped split both collapse — the headline does not fix the publisher gap.**
- Consistency model: per-class performance; the Relation/Label
  correlation caveat. **Module B random split: Unrelated F1 93.21, Related F1 98.91.**
- Length-signal check: how far the models rely on article length.
- Calibration / uncertainty behaviour.

## Slide 15 — Limitations (say them before the committee does)

- Small dataset (4,000); Relation/Label correlation; length signal;
  noisy categories; one future-dated row; no transformer baseline;
  local-only; single dataset, no external test set.
- "What I would do with more time/data" (one line each).

## Slide 16 — Conclusion

- What was delivered: working system, two evaluated models, audit,
  tests, docs.
- The one-sentence takeaway: *"A lightweight, explainable first-pass
  screen for Bangla news that shows its reasons and admits its
  uncertainty."*

## Slide 17 — Future work

- BanglaBERT comparison (optional experiment); LIME as a second
  explanation method; larger/external test set; source-grouped
  evaluation with more publishers; Bangla/English language toggle
  completion; hosted demo (free tier) after local validation.

## Slide 18 — References

- The six primary works + dataset (short form; full details in
  `REFERENCES.md`).

## Slide 19 — Thank you / Questions

- Name, ID, contact placeholder; "Questions welcome."
- Backup slides (appendix): confusion matrices, dataset audit table,
  API examples, test evidence screenshots.

---

## Timing guide (12-minute talk)

| Slides | Minutes |
|---|---|
| 1–2 Title + outline | 0:30 |
| 3–5 Problem, aim, objectives | 2:00 |
| 6–8 Literature, gap, contribution | 2:30 |
| 9 Dataset audit | 1:30 |
| 10–11 Methodology + architecture | 2:00 |
| 12 Demo / what was built | 1:30 |
| 13–14 Testing + results | 1:30 |
| 15–16 Limitations + conclusion | 1:00 |
| 17–19 Future work, references, thanks | 0:30 |

*Rehearse with a timer. If the slot is shorter, cut slides 7 and 17
first; never cut slides 9, 13 or 15 — the audit, the results and the
limitations are what make the defense credible.*
