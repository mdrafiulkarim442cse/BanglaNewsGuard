# BanglaNewsGuard — Supplementary Data Acquisition & Human Annotation Protocol

**Status:** Protocol, CSV templates, schema validation, and Cohen's Kappa (κ) computation implemented and tested; **0 supplementary human-labeled records exist yet** (original `BanglaFakeNews2025 v3` preserved unmodified; zero records fabricated).

---

## 1. Why a Supplementary Human-Labelled Workflow Is Required

Both quantitative audits prove two dataset-intrinsic gaps that **cannot** be invented or fixed purely in code:
1. **Unseen-Publisher Confounding (`Cramér's V = 0.9862`):** `Facebook Page` (`1,432` Fake) and `Earki.com` (`527` Fake) account for `97.95%` of Fake rows, while mainstream news portals supply almost exclusively Real rows. A separate, balanced multi-publisher dataset (where multiple publishers contribute verified **both** Real and Fake claims) is required to measure genuine cross-publisher claim detection.
2. **Relation Label Confounding (`Earki.com = 98.3%` of Unrelated):** All `536` `Unrelated` records in `BanglaFakeNews2025 v3` occur inside the Fake dataset (`527` from `Earki.com`). Authentic Bangla Real news articles paired with genuine mismatched/clickbait headlines annotated by independent human raters are required to supervise Module B without Fake/satire shortcuts.

---

## 2. Non-Negotiable Collection & Ethics Rules

1. **Keep Separate From `data/raw/`:** Supplementary data lives strictly in `data/annotations/` and is **never** automatically merged into production model training (`ml/artifacts/*.joblib`).
2. **Provenance & Usage Rights:** Every record requires exact `source_url`, `publisher_domain`, `published_date`, and `license_or_rights` (e.g., public fact-check archive permission, CC license, or fair-use academic snapshot).
3. **No Domain-Shortcut Labeling:** Never label an article `Fake` solely because it appears on a satire domain or social page, and never scrape fact-checker verdicts without citing independent evidence (`evidence_url_or_basis`).

---

## 3. Dual-Annotator Guidelines & Labels

### A. Supplementary Multi-Publisher Credibility (`supplementary_publisher_template.csv`)
- **Labels:** `Real`, `Fake`, `Uncertain`
- **Minimum requirement:** At least two independent native Bangla annotators rate headline + article + primary evidence URL without seeing each other's decision.

### B. Authentic Paired Headline–Content Relation (`relation_annotation_template.csv`)
- **Labels (§5C):**
  - `Related`: The headline accurately summarizes or matches the central subject and key event of the article content (including paraphrased wording or standard Bangla inflections).
  - `Unrelated`: The headline makes a different claim, switches entities/events cleanly contradicted or absent in the body, or acts as deceptive clickbait disconnected from the body.
  - `Uncertain / insufficient context`: The article text is truncated, ambiguous, or lacks enough detail to decide cleanly.

---

## 4. Inter-Annotator Agreement & Adjudication

- Agreement is measured automatically via exact **Cohen's Kappa (`κ`)** in `ml/annotation_workflow.py` (`python -m ml.annotation_workflow --validate-relation ...`).
- **Target threshold:** `κ >= 0.75` before any supplementary holdout split is approved for publication reporting.
- **Disagreement Resolution:** Whenever `annotator_1 != annotator_2`, a third independent adjudicator (or supervisor review) must fill both `adjudicated_*` and `adjudication_notes` before the CSV validator accepts the dataset.
