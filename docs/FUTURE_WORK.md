# BanglaNewsGuard — Future Work (`docs/FUTURE_WORK.md`)

**Baseline:** v0.2.0-upgrade (commit `2d28c2c`, tag `v0.2.0-upgrade`), 2026-12-03.
**Status of everything in this document: PROPOSAL, not done work.** Each
item is grounded in a documented limitation of the shipped system; none of
it is implemented, measured, or promised. Items are ordered by how directly
they address the measured limitations, not by ease.

**Sources:** `docs/PROJECT_LIMITATIONS.md`, `docs/DATASET_LIMITATIONS.md`,
`docs/MODEL_EVALUATION.md`, `docs/final-defense/FINAL_PROJECT_REPORT.md`
(Ch. 9 §9.3), `docs/V1_GAP_ANALYSIS.md`, `docs/ERROR_ANALYSIS.md`.

---

## 1. Data: fix the confounding at its root

### 1.1 Collect a balanced, multi-publisher external test set

**Grounded in:** publisher confounding (Cramér's V 0.9862; source-grouped
accuracy 29.17%; LOGO pooled OOF 50.01%; Facebook Page fold 2.31%,
Earki.com fold 0.19%).

- Curate a test set in which **both** Real and Fake articles come from
  **overlapping** domains — i.e. the same publishers supplying both
  classes — so that publisher identity stops being a proxy for the label.
- The annotation infrastructure already exists and is unused:
  `data/annotations/supplementary_publisher_template.csv` and
  `ml/annotation_workflow.py` (Cohen's Kappa κ ≥ 0.75 validators). Current
  status: **0 external human-labelled records collected yet**.
- Success criterion (proposed): report grouped-split accuracy on the new
  set alongside the existing splits; the goal is a grouped number that is
  meaningfully above chance, not a higher random-split number.
- Cost/risk: human labelling is the bottleneck; quality control (double
  annotation, adjudication) must be budgeted, not assumed.

### 1.2 Collect human-labelled mismatched Real articles

**Grounded in:** all 536 Unrelated headlines are Fake; 527/536 are
Earki.com satire; within-Fake domain-grouped relation accuracy is 2.23%;
the binary relation model catches only 1.5–6.0% of swapped Real pairs.

- Template exists: `data/annotations/relation_annotation_template.csv`
  (0 records collected). Genuine Real articles whose headlines genuinely
  mismatch their bodies are the missing supervision signal for Module B.
- Until this exists, Module B's supervised component cannot be trusted
  on Real mismatches; the lexical-overlap triage (96.5–100% swap catch
  rate) is the working mitigation, not a replacement for supervision.

### 1.3 Broaden the corpus (time, topic, register)

**Grounded in:** 4,000 articles from one dataset version, one time span
(2021–2025), noisy Category labels (24 raw strings vs 12 claimed), and
time-based degradation (tuned LogReg 87.41% vs 95.11% random).

- Add articles from later periods (post-2025) to test and refresh temporal
  generalisation; re-run the time-based protocol with Article ID 1417's
  anomaly class of issue in mind (validate dates on ingest).
- Add under-represented topics and registers (e.g. short breaking-news
  Real articles — the < 25-word warning exists precisely because short
  Real text is statistically ambiguous today).
- Normalise Category labels at ingest (strip whitespace, fix truncations)
  so Category can be used for stratified evaluation.

## 2. Modelling: evaluate what was left out

### 2.1 Benchmark BanglaBERT / XLM-RoBERTa under the same protocols

**Grounded in:** final-report Ch. 9 §9.3 item 2; `docs/PROJECT_LIMITATIONS.md`
("Live Open-Web Fact Verification & GPU BanglaBERT — OUTSIDE SCOPE").

- Run `ml/colab_banglabert_experiment.py` (Colab T4) and evaluate under
  the **exact same** protocols as the TF-IDF models: random, near-dup
  grouped, source-grouped, time-based, StratifiedGroupKFold, LOGO, and
  length-controlled splits — plus latency and memory, which the TF-IDF
  reports already record per article.
- Decision rule (proposed, from the title-phase scope): the CPU production
  model is replaced **only** if a transformer beats it on the grouped and
  time-based protocols, not on the random split alone. A transformer that
  wins random-split accuracy but still collapses to ~50% on LOGO has not
  solved the actual problem.
- Current status: **no transformer results exist in the tree**; the script
  is unrun locally.

### 2.2 Evaluate cross-publisher calibration stability and domain invariance

**Grounded in:** final-report Ch. 9 §9.3 item 3; source-grouped ECE 0.581
(the calibrated model is confidently wrong on unseen publishers).

- Measure ECE/Brier/LogLoss **per held-out publisher**, not just pooled,
  and test whether calibration fitted on one publisher set transfers to
  another.
- Try adversarial domain-invariance regularisation or publisher-adversarial
  training as a research experiment, evaluated on LOGO pooled OOF — the
  metric that currently sits at 50.01%.
- Investigate threshold adaptation: the time-based gap between the tuned
  model (87.41%) and the calibrated model (98.45%) shows the decision
  threshold matters enormously under drift; a principled threshold policy
  (rather than a fixed 0.5) is worth studying.

### 2.3 Address the length signal directly

**Grounded in:** length-only diagnostic 82.96%; long-Fake time-based miss
rate 35.86% (Word LogReg) vs 14.14% (Word+Char+LSA).

- The LSA variant already halves the long-Fake error; evaluate whether
  promoting a Word+Char+LSA production model (95.24% random, 92.40% time)
  is justified, weighing its ~4.4 ms/article latency against the current
  0.388 ms/article calibrated model.
- Explore length-conditional evaluation as a standing report section
  (short/medium/long buckets are already in the artifact metadata) and
  length-aware training (e.g. length-stratified sampling) as an experiment.

### 2.4 Improve the relation model beyond satire style

**Grounded in:** §1.2 above; Module B source-grouped accuracy 71.46%
(Macro-F1 41.85%).

- Once human-labelled mismatched Real articles exist (§1.2), retrain
  Module B with them and re-run the within-Fake domain-grouped protocol
  (currently 2.23%) as the headline check.
- Evaluate semantic-similarity features (e.g. embedding-based headline–
  content similarity) against the current lexical-overlap guard, keeping
  the non-overwriting triage design.

## 3. Evaluation: close the verification gaps

### 3.1 Human-verified external evaluation

**Grounded in:** no human-verified external evaluation exists in the tree
(audit §10.5; gap analysis §6).

- Assemble a small, human-verified test set (fresh articles, labelled by
  a person, not by the dataset) and report Module A/B accuracy on it.
  This is the only evaluation that speaks to real-world use at all; all
  current numbers are within-dataset.

### 3.2 Qualitative error review

**Grounded in:** `docs/ERROR_ANALYSIS.md` §5 — no per-example error
inspection exists.

- Read 20–30 misclassified articles (long Fakes called Real, satire
  called Real, long Real called Fake) and record *why* each failed in
  words, not just counts. This is the cheapest high-value next step.

### 3.3 Reproducibility hardening

**Grounded in:** training time and memory usage are not reported as
fields; per-article latency was not re-measured; the Playwright claim is
unverified.

- Record training time and peak memory in the evaluation reports.
- Resolve the Playwright situation (create the suite or correct
  `TEST-REPORT.md` — owned by the testing track, not this doc).
- Add frontend tests (component, language-switch, result-rendering) —
  currently none exist.

## 4. Product: complete the shipped experience

These are product gaps found by the audit, listed as future work rather
than as claims about the current system:

- **Dark/light mode** — entirely absent; the largest single missing
  feature (acceptance criterion 9).
- **Settings page** (`/settings`) and a **standalone relation-only API
  endpoint** (plus a standalone Fake/Real-only endpoint).
- **Separate Headline–Content Analysis page** in the frontend.
- **Full Bangla UI coverage** — extend the i18n dictionary to
  Methodology, Limitations, References, Dashboard, History, About — and
  enforce the English-title policy (page titles and nav labels stay
  English in both modes).
- **History fidelity** — stop concatenating headline + content into the
  `content` column; store uncertainty status, explanation snapshots, and
  `relation_model_version` so reopened records preserve prediction-time
  information.
- **v1.0 identity** — version strings, developer credit, copyright line,
  `branding.json`.
- **Deployment** — actually deploy the prepared Vercel build (or record a
  decision not to), with an explicit statement about ephemeral history
  there.

## 5. Explicitly NOT future work (stays out of scope)

- Live open-web fact verification / crawling fact-checking APIs.
- Image / video / social-media analysis (multimodal detection).
- User accounts, authentication, and cloud multi-user hosting as a
  product direction (beyond the minimal auth needed if the API is ever
  exposed beyond localhost — see `docs/SECURITY_AND_PRIVACY.md`).
- Docker / Kubernetes / microservices.
- Claiming "VERIFIED TRUE" / "PROVEN FAKE" labels under any future design.

## 6. Suggested order (proposal)

1. Qualitative error review (§3.2) — cheapest, informs everything else.
2. History fidelity + dark mode + Settings + relation endpoint (§4) —
   closes the known v1.0 gaps.
3. Balanced multi-publisher data collection (§1.1, §1.2) — the only fix
   for the central limitation; start early because labelling is slow.
4. BanglaBERT benchmark under identical protocols (§2.1) — only after
   §1.1 exists, so the comparison is meaningful.
5. Human-verified external evaluation (§3.1) — the final check before any
   claim about real-world usefulness.
