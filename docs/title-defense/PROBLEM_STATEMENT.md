# Problem Statement

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Title | Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection |
| Student | Md. Rafiul Karim (241-15-442) |
| Supervisor | Nazia Nuzhat, Lecturer, Dept. of CSE, DIU |
| Date | December 2026 |

---

## 1. The problem in one paragraph

Bangla-speaking readers encounter news mainly through online portals and
social media, where a headline is often the only part of an article that
is read — and where fabricated, satirical, altered or clickbait articles
circulate alongside genuine reporting. There is no lightweight, local,
explainable tool that lets an ordinary Bangla reader paste a headline and
an article and get (a) an evidence-based estimate of whether the article
looks fake-like or real-like, (b) a separate judgement of whether the
headline actually matches the article, and (c) a human-readable
explanation of *why* the system reached those conclusions. Existing Bangla
research systems are usually published as papers and benchmark numbers,
not as usable software, and they almost never explain their predictions or
warn the user when they are uncertain.

## 2. Background and context

- **Scale of exposure.** Bangla is spoken by more than 200 million
  people. News consumption in Bangladesh has moved decisively online and
  onto social platforms, where sharing is frictionless and corrections
  travel far more slowly than the original post.
- **Two distinct harms.** An article can mislead in two different ways:
  its *content* can be fabricated or manipulated, and its *headline* can
  misrepresent an otherwise genuine article (clickbait, exaggeration,
  selective framing). A reader needs both checks, not one.
- **Low-resource language.** Compared with English, Bangla has few
  labelled datasets and few detection tools. The largest public resource,
  BanFakeNews (Hossain et al., 2020), holds about 50,000 articles but is
  heavily imbalanced; BanFakeNews-2.0 (Shibu et al., 2025) improved this
  to 60,000 articles (47,000 authentic, 13,000 fake). Both are useful
  benchmarks, but neither ships as an explainable end-user system, and
  neither labels headline–content consistency.
- **Trust requires explanation.** A bare "fake" / "real" verdict from a
  black-box model cannot be questioned. If the system cannot show which
  words influenced it, the user has no way to judge whether to trust it —
  the exact problem LIME (Ribeiro et al., 2016) was designed to address.

## 3. Problem definition

**Given** a Bangla news headline and the full Bangla article text
submitted by a user, **the system must**:

1. Estimate whether the article is fake-like or real-like (Module A).
2. Independently estimate whether the headline is Related or Unrelated
   to the article content (Module B).
3. Explain each estimate by showing the text features (words) that most
   influenced it (Module C).
4. Warn the user when the estimate is low-confidence or the input is
   outside the distribution the model was trained on (Module D).

**The system must not:**

- claim that a prediction proves factual truth (no "VERIFIED TRUE" /
  "PROVEN FAKE" labels);
- treat "headline is related" as "the claim is true";
- fabricate explanations, metrics or labels;
- require a GPU, paid APIs or an internet connection at run time.

## 4. Who is affected

| Stakeholder | How they are affected |
|---|---|
| Ordinary Bangla news readers | Misled by fabricated or mismatched headlines; need a quick, understandable first check. |
| Students and teachers | Need reliable sources for study; a screening tool supports media literacy. |
| Journalists and fact-checkers | Need a triage aid to prioritise which items deserve human verification. |
| The student developer | Needs a bounded, defensible final-year project with reproducible evaluation. |

## 5. Evidence that the problem is real

- The BanglaFakeNews2025 v3 dataset itself exists because the problem is
  recognised: 4,000 labelled articles (2,000 real, 2,000 fake) were
  curated with Relation and F-Type labels precisely to support this kind
  of research (Mendeley Data, DOI 10.17632/c6hf7g5f3t.3, CC BY 4.0).
- The dataset audit (Milestone 0) found that **536 of 4,000 headlines
  (13.4%) are labelled Unrelated to their articles** — headline mismatch
  is not a rare edge case in this data; it is a substantial, measurable
  phenomenon.
- Prior work reports the same gap from the other side: BanFakeNews and
  BanFakeNews-2.0 are dataset-and-benchmark papers; Akther et al. (2025)
  study manipulated news with a knowledge-driven approach; Rinky et al.
  (2025) report an LSTM ensemble for Bangla fake-news detection. None of
  these delivers an explainable, local, end-user web system that also
  checks headline–content consistency.
- The audit also shows why naive solutions fail: real articles are far
  longer than fake ones (median content 250 vs 53 words), so a model can
  appear accurate by learning article length instead of content — a trap
  this project must measure and report, not ignore.

## 6. Why existing solutions are insufficient

| Existing approach | Limitation for this problem |
|---|---|
| BanFakeNews (2020) benchmark | Dataset + benchmark only; no deployed system, no explanation, no consistency check. |
| BanFakeNews-2.0 (2025) | Larger dataset, transformer/LLM benchmarks; needs GPU-scale resources; no explainable end-user tool. |
| Manipulated-news detection (Akther et al., 2025) | Knowledge-driven detection of manipulation; not a general fake/real + headline-consistency web system. |
| LSTM ensemble (Rinky et al., 2025) | Deep model on 11,839 articles; no explanation module, no headline–content module, heavier compute. |
| General fact-checking sites | Human, slow, and do not cover the long tail of Bangla articles a reader meets daily. |

## 7. The gap this project fills

A **single, local, explainable web system** that combines four things no
prior Bangla work combines: (1) fake/real classification with a
headline+content production model compared against a content-only
baseline; (2) a separate headline–content consistency judgement trained
only on valid Relation labels; (3) word-level explanations derived from
the model itself; and (4) explicit uncertainty warnings — all evaluated
reproducibly on a verified, audited dataset, on a student laptop, with
honest reporting of limitations.

## 8. Scope of the problem addressed

This project addresses the **detection and explanation** problem, not the
**verification** problem. It estimates whether an article *looks like*
the fake or real articles the model was trained on; it cannot verify a
claim against the real world. That boundary is a feature of the problem
statement, not a footnote: every result screen carries the notice that
the output is an automated model prediction, not independent verification.

---

*Related documents: `OBJECTIVES_AND_SCOPE.md`,
`PRELIMINARY_LITERATURE_REVIEW.md`, `RESEARCH_GAP_AND_CONTRIBUTION.md`.*
