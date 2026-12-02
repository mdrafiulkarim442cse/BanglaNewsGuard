# Title Defense Speaker Notes

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Date | December 2026 |

> How to use these notes: read them aloud once while timing yourself,
> then speak from the bolded anchor lines only. Do not read the notes
> verbatim on the day — the committee can tell. The numbers in brackets
> are the slide numbers from `TITLE_DEFENSE_PRESENTATION_OUTLINE.md`.

---

## [1] Title slide (15 seconds)

**Anchor:** "Good morning. I am Md. Rafiul Karim, and this is
BanglaNewsGuard — an explainable Bangla news analysis system."

Say the full title once, slowly. Then the one-line version: it checks
whether a Bangla article looks fake-like or real-like, whether its
headline matches its content, and it shows its reasons. Pause. Move on.

## [3] Introduction (45 seconds)

**Anchor:** "Bangla news now travels through headlines first."

Explain: most readers see the headline on Facebook or a portal and
never open the article. That creates two separate ways to be misled —
a fabricated article, and a headline that misrepresents a genuine
article. Give the audit number: in our data, 536 of 4,000 headlines —
about one in eight — do not match their article. That is the problem
in one number.

*Do not* over-claim social harm with statistics you cannot source.
One concrete number from your own audit beats three borrowed ones.

## [4] Problem statement (30 seconds)

**Anchor:** "Given a headline and an article, the system must do four
things."

Count them on your fingers: classify, check consistency, explain, warn
on uncertainty. Then the boundary: "It does not verify facts. It
estimates whether an article looks like the fake or real articles it
was trained on." Saying the boundary early earns trust for everything
after it.

## [5] Aim and objectives (45 seconds)

**Anchor:** "The aim is a working, explainable, local system — not a
paper model."

Run through the objectives in three groups: data and models (O1–O3),
explanation and uncertainty (O4–O5), software and verification
(O6–O9). Do not read the table aloud; the slide shows it.

## [6] Literature — datasets (1 minute)

**Anchor:** "We stand on two datasets, and we chose a third."

BanFakeNews (2020) proved the task was possible with ~50k articles.
BanFakeNews-2.0 (2025) scaled it to 60k and showed transformers
reaching F1 87–89% — but on GPU hardware. Our dataset,
BanglaFakeNews2025 v3, is much smaller (4,000) but balanced and, for
the first time, labels headline–content relation and fake type. That
trade — smaller data, richer labels — is why our system can do things
theirs cannot.

## [7] Literature — methods (45 seconds)

**Anchor:** "Others built better classifiers. We built a usable,
explainable one."

Akther et al. showed manipulation can be detected with knowledge, not
just style — that supports our consistency module. Rinky et al.'s LSTM
ensemble reaches 82.43% on ~12k articles, which tells you what deep
models achieve at this scale — and sets a realistic bar for ours.
LIME is the reference for explanations; we use coefficient
contributions instead, because our model is linear and Bangla
perturbation is unreliable. If asked why not LIME, give those two
reasons and stop.

## [8] Gap and contribution (45 seconds)

**Anchor:** "I am not claiming to be first. I am claiming a specific
combination."

List the five gaps briefly, then the contribution in one sentence:
two models, explanation, uncertainty, and a published audit, in one
working local system. Say explicitly: "Not the first, not the most
accurate, not a fact-checker." Examiners remember honesty more than
hype.

## [9] Dataset audit (1 minute 30 seconds)

**Anchor:** "Before training anything, I audited the data — and the
data had problems."

Walk the slide top to bottom: 4,000 articles, balanced. Relation:
3,464 related, 536 unrelated — and every unrelated headline is fake.
F-Type: fabricated dominates; altered and clickbait are tiny classes.
Duplicates: small numbers, but removed before splitting. Then the
anomalies: 24 category values instead of 12, one row dated December
2026, real articles five times longer than fake ones. End with: "Each
finding changed how I trained — duplicates removed first, grouped
splits, and length treated as a signal to check, not a feature to
trust."

## [10] Methodology (1 minute)

**Anchor:** "One cleaning function, used identically in training and
inference — so the model can never see different text at serving time."

Describe the pipeline in order. Stress the split discipline: seed 42,
duplicates grouped, grouped splits reported separately from the random
split. Stress what is never a feature: domain, source, F-type,
relation, article ID. If you forget everything else, remember: "Random
split results are reported separately — a random split never proves
generalisation to unseen publishers."

## [11] Architecture (1 minute)

**Anchor:** "A monolith, on purpose."

React frontend, FastAPI backend, scikit-learn pipelines, SQLite — one
repository, one deployment, no GPU, no paid APIs. If asked why not
Next.js: "A working, tested React frontend already existed in this
repository. Rebuilding it in Next.js would discard verified code for
no academic benefit, so I documented the decision instead of
pretending otherwise." That answer demonstrates engineering judgement.

## [12] Demo (1 minute 30 seconds)

**Anchor:** "Let me show it working."

Have the app running before you start speaking. Submit a sample
article, point at the two verdict cards, then the explanation words,
then the warning behaviour if it triggers. If the demo fails, do not
panic: switch to the recorded fallback screenshots (appendix) and say
so plainly — "The live demo is not cooperating, so here is the same
flow recorded." A calm fallback beats a flustered retry.

## [13–14] Testing and results (1 minute 30 seconds)

**Anchor:** "Every number on this slide was measured — here is how."

Give the test evidence first (17 unit tests, 35/35 integration,
6/6 browser checks), then the Milestone 2 table. Read the macro-F1
for the production candidate and the baseline, and say what the
headline adds. **Production LogReg headline+content: 94.74% accuracy / 94.73 macro-F1;
content-only baseline: 94.99% / 94.98 — on the random split the headline adds nothing, but it
adds ~1.3 points on the time split (83.17% vs 81.90%). Grouped split: 24.51% — say this plainly
as the limitation.** Rehearse these numbers;
do not read them cold.

## [15] Limitations (1 minute — the most important slide)

**Anchor:** "Here is what this system cannot do."

Say the limitations before the committee asks: small data; the
relation/label correlation; the length signal; noisy categories; no
transformer baseline; local only. End with: "I would rather defend a
small honest claim than a large unproven one." Then stop talking and
let the slide sit for a beat.

## [16–17] Conclusion and future work (45 seconds)

**Anchor:** "A lightweight, explainable first-pass screen that shows
its reasons and admits its uncertainty."

Future work in three items: BanglaBERT comparison, LIME as a second
explanation method, a larger external test set. Do not promise them;
frame them as next steps.

## [18–19] References and questions

**Anchor:** "Thank you. I welcome your questions."

Stand still, make eye contact, and listen to the full question before
answering. If you do not know, say so and say how you would find out.
See `POSSIBLE_DEFENSE_QUESTIONS_AND_ANSWERS.md` for preparation.

---

## General delivery advice

- **Pace:** slower than feels natural. The committee is hearing
  Bangla technical terms and English paper titles in the same talk.
- **Numbers:** say the audit numbers from memory (4,000; 3,464/536;
  250 vs 53 words). They are your strongest evidence.
- **Honesty as strategy:** every limitation you state yourself is one
  the committee does not need to "catch" you on.
- **AI assistance:** if asked whether AI tools were used, answer
  honestly (see Q&A file, question 12) and demonstrate understanding
  of the code — understanding is the defense.
- **Timing:** rehearse with the timing guide in the outline. If you
  run long in rehearsal, cut slide 7 and slide 17 first.
