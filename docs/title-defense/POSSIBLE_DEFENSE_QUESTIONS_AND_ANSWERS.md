# Possible Defense Questions and Answers

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Date | December 2026 |

> Preparation guide: for each question, the **short answer** is what
> to say first. The **detail** is what to add only if the committee
> follows up. Never invent a number; where a metric is not yet
> measured, say so and point to the milestone that will measure it.

---

## 1. "Why is this project novel? Isn't fake-news detection already solved?"

**Short answer:** It is not novel in the sense of a new algorithm, and
I do not claim that. Fake-news detection is not solved for Bangla —
the best published systems are benchmarks, not usable tools. My
contribution is the combination: fake/real classification plus a
headline–content consistency check plus word-level explanations plus
uncertainty warnings, in one working local system, evaluated on an
audited dataset.

**Detail:** BanFakeNews (2020) and BanFakeNews-2.0 (2025) are
dataset-and-benchmark papers. Neither ships an explainable end-user
system, and neither checks headline–content consistency. The novelty
claim in the proposal is deliberately bounded (see
`RESEARCH_GAP_AND_CONTRIBUTION.md`, §4).

## 2. "Why TF-IDF + Logistic Regression instead of BanglaBERT or an LLM?"

**Short answer:** Three reasons: compute, explainability, and scope.
The project must run on an 8 GB RAM laptop with no GPU; the linear
model's coefficients *are* a faithful explanation, which is the point
of Module C; and this is an undergraduate development project, where a
reproducible lightweight system is the defensible choice. BanglaBERT
is documented as an optional future experiment, not hidden.

**Detail:** Shibu et al. (2025) report BERT F1 87% and LLM F1 89% on
60,000 articles with GPU resources. My dataset is 4,000 articles; a
transformer would also be data-hungry and would need a separate
explanation method (e.g. LIME with its own problems for Bangla). The
trade-off is explicit in the proposal §7.

## 3. "Your accuracy is lower than published papers. Why?"

**Short answer:** Because the comparison is not like-for-like. The
high published figures come from 50,000–60,000 articles and GPU
models. Mine is 4,000 articles on a CPU model, evaluated with grouped
splits rather than a single random split. **My random-split macro-F1 is 94.73 for the
production model — but my source-grouped macro-F1 is 19.90, which shows the model does not
generalise to unseen publishers. I report both; the grouped number is the honest one.**

**Detail:** Also note that some published figures are accuracy on
imbalanced data, which flatters the majority class — which is why this
project reports macro-F1 and per-class F1 as the primary metrics.

## 4. "What is the headline–content consistency model actually learning?"

**Short answer:** That is the hardest question in this project, and I
report the problem honestly: all 536 Unrelated headlines are in the
fake file and the real file is 100% Related, so the model may partly
learn fake-vs-real style rather than pure mismatch. I report per-class
performance and grouped-split results so the committee can see how far
it generalises, and I state the limitation before presenting the model
as a working classifier.

**Detail:** If the grouped evaluation shows the consistency model
collapses on unseen sources, the honest conclusion is that Module B is
a prototype with a data limitation, not a production claim — and that
conclusion is itself a valid project outcome.

## 5. "Why is article length such a big deal? Can't the model just use it?"

**Short answer:** It can, and that is the problem. Real articles have
a median of 250 words, fake ones 53. A model that learns "long =
real" will look accurate on this dataset and fail on a short real
article or a long fake one. I check how far the models rely on length
and report it; length is not a feature I add, but TF-IDF document
length leaks through normalisation, so the grouped evaluation is the
safeguard.

## 6. "Why did you use Logistic Regression coefficients instead of LIME?"

**Short answer:** Because the production model is linear, its
coefficients are already a faithful explanation — no surrogate model
is needed. LIME perturbs words to build a local surrogate, which is
unreliable for Bangla morphology (removing a word can break its
neighbours' meaning) and non-deterministic across runs. LIME is cited
(Ribeiro et al., 2016) and kept as future work if a non-linear model
is adopted.

## 7. "How do you know your train/test split isn't leaking?"

**Short answer:** Duplicates are removed before splitting, and the
split asserts zero cleaned-text hash overlap across train, validation
and test. Duplicate groups are kept in the same split. I also report
source-grouped and time-based splits separately, so a random-split
number is never presented as proof of generalisation.

## 8. "Why React + Vite instead of Next.js, which the brief suggested?"

**Short answer:** A working, tested React frontend already existed in
this repository. Rebuilding it in Next.js would discard verified code
for no academic benefit. I documented the decision in the architecture
document and in the proposal rather than claiming a stack I did not
build.

## 9. "What happens when the model is wrong?"

**Short answer:** Two safeguards: the explanation shows the user which
words drove the decision, so a wrong-looking explanation is itself a
signal; and the uncertainty warning fires on low confidence or
out-of-distribution input. And the standing notice says the output is
a model estimate, not verification. The system is a screening aid, not
a verdict.

## 10. "Can this verify whether a news claim is true?"

**Short answer:** No — and the system says so on every result screen.
It estimates whether an article *looks like* the fake or real
articles it was trained on. Verifying a claim needs external
knowledge and fact-checking, which is out of scope. A "Related"
headline does not mean the claim is true, either.

## 11. "Why is there no trained model yet / why is the health endpoint degraded?"

**Short answer:** (Only if true at defense time.) The pipeline, API
and UI are built and tested; the model artifacts are produced by
Milestone 2, which runs `python -m ml.train` on the audited dataset.
If the defense happens before M2 finishes, the honest answer is that
the system is designed to fail closed — degraded health and 503
instead of a fabricated prediction — and the training step is the next
milestone. Do not pretend a model exists if it does not.

## 12. "Did you use AI tools to build this? Did you write this code yourself?"

**Short answer:** Yes, AI assistance was used for implementation and
documentation, and that is disclosed here and in the project
documentation, per the university's disclosure requirements. What
matters for this defense is that I understand the system: I can walk
through the preprocessing, the split discipline, the model, the API
and the failure modes — and I am doing that now.

**Detail:** Be ready to open `ml/preprocess.py`, `ml/train.py` and
`backend/app/api/routes.py` and explain them line by line if asked.
Understanding is the defense; memorising slides is not.

## 13. "What would you do with six more months?"

**Short answer:** Three things, in order: (1) a BanglaBERT comparison
on the same splits, so the lightweight-vs-transformer trade-off is
measured, not assumed; (2) a larger external test set from publishers
not in the training data, to test generalisation properly; (3) LIME
as a second explanation method, compared against the coefficient
method for agreement.

## 14. "Why SQLite instead of MySQL/PostgreSQL?"

**Short answer:** Single user, local deployment, one table. SQLite is
zero-configuration, the data is deletable by the user, and there is
nothing to administer. A client–server database would add
infrastructure without adding anything the requirements ask for.

## 15. "How is the dataset licensed, and did you attribute it?"

**Short answer:** CC BY 4.0, Mendeley Data, DOI
10.17632/c6hf7g5f3t.3. Attribution is in the proposal, the dataset
audit, the references and the About page of the application, with the
contributors (Samia Maliha, Md. Shahrukh Hossain) and supervisor
(Md. Musfique Anwar) named. The original files are preserved
unchanged in `data/raw/`.

## 16. "What is the single most important limitation?"

**Short answer:** The dataset is small and balanced by construction,
and the Relation label is correlated with the fake/real label. So the
honest claim is: this system screens Bangla news with measured,
bounded accuracy on 4,000 articles, shows its reasons, and warns when
it is unsure. Anything stronger would be over-claiming.

---

*All Milestone 2 numbers were filled in on 2026-12-01 from `ml/reports/EXPERIMENTS.md`.
Rehearse questions 3, 4, 6 and 12 aloud — they are the most likely to be asked.*
