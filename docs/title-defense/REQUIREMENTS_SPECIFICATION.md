# Requirements Specification

## BanglaNewsGuard — DIU CSE Final Year Development Project

| Field | Detail |
|---|---|
| Project | BanglaNewsGuard |
| Student | Md. Rafiul Karim (241-15-442) |
| Date | December 2026 |
| Version | 1.0 (title-defense baseline) |

---

## 1. Introduction

This document specifies the functional and non-functional requirements
of BanglaNewsGuard. Each requirement has an ID, a priority (Must /
Should / Could, MoSCoW) and a verification method. Requirements marked
**Implemented** already exist in the repository; requirements marked
**Planned (M3/M4)** are part of the milestone plan and are not claimed
as done.

## 2. Stakeholders

- **Primary user:** a Bangla-speaking reader who wants a first-pass
  check of a news item.
- **Secondary users:** students, teachers, journalists, fact-checkers
  (triage use).
- **Developer:** Md. Rafiul Karim (individual project).
- **Examiner / supervisor:** Nazia Nuzhat, Lecturer, Dept. of CSE, DIU; DIU CSE defense
  committee.

## 3. Functional requirements

### 3.1 Analysis

| ID | Requirement | Priority | Status | Verification |
|---|---|---|---|---|
| FR-01 | The user can submit a Bangla headline (≤ 500 chars) and article content (≤ 20,000 chars). | Must | Implemented | Manual + integration test |
| FR-02 | The system returns a fake/real classification (Module A) using headline + content. | Must | Implemented (no trained model yet — see note) | pytest + integration test |
| FR-03 | The system compares against a content-only baseline model and reports both. | Must | Planned (M2) | Experiment report |
| FR-04 | The system returns a headline–content consistency judgement, Related / Unrelated (Module B). | Must | Planned (M2) | Experiment report |
| FR-05 | The analysis endpoint returns both models' outputs independently in one response. | Must | Planned (M3) | API test |
| FR-06 | The system shows the words that most influenced each prediction (Module C), derived from the trained model. | Must | Planned (M3) | API + UI test |
| FR-07 | The system shows an uncertainty warning for low-confidence or out-of-distribution input (Module D). | Must | Planned (M3) | API + UI test |
| FR-08 | Every result displays the notice that it is an automated model prediction, not independent verification. | Must | Implemented | UI check |
| FR-09 | The system never displays "VERIFIED TRUE" / "PROVEN FAKE" or any equivalent guarantee. | Must | Implemented | Code + UI check |
| FR-10 | The user can try a sample article from the Analyzer page. | Should | Implemented | Manual |
| FR-11 | The user can view past analyses (History) and open a single result. | Must | Implemented | Integration test |
| FR-12 | The user can delete one history record or clear all history. | Must | Implemented | API test |
| FR-13 | The user can view live statistics (totals, fake/real counts, average score) on the Dashboard. | Should | Implemented | Integration test |
| FR-14 | The user can read the methodology and model information (About / Methodology pages). | Must | Implemented | Manual |
| FR-15 | The interface is Bangla-first with an English option. | Should | Partially implemented (Bangla labels present; full English toggle planned M4) | Manual |

> **Note on FR-02/FR-04 status.** The pipeline, API and UI for these
> requirements exist and are tested, but `ml/artifacts/` is empty: no
> real model is trained until Milestone 2 runs on the dataset. Until
> then the backend honestly reports `model_loaded: false` and analyze
> returns 503 — which is the specified behaviour for a missing model,
> not a failure.

### 3.2 API

| ID | Requirement | Priority | Status | Verification |
|---|---|---|---|---|
| FR-20 | `GET /api/health` returns status and `model_loaded`. | Must | Implemented | pytest |
| FR-21 | `GET /api/model/metrics` returns the Milestone 2 evaluation metrics. | Must | Planned (M3) | API test |
| FR-22 | `POST /api/analyze` returns 201 with both models, explanations and warnings. | Must | Implemented (structure); models pending M2 | pytest |
| FR-23 | `GET /api/history`, `GET /api/history/{id}`, `DELETE /api/history/{id}`, `DELETE /api/history`, `GET /api/statistics`. | Must | Implemented | pytest |
| FR-24 | OpenAPI documentation is available at `/docs`. | Must | Implemented | Manual |
| FR-25 | Invalid/empty input → 422; missing model → 503; unknown id → 404; no fabricated prediction ever. | Must | Implemented | pytest |
| FR-26 | CORS allows only the configured frontend origin (env var). | Must | Implemented | Integration test |

## 4. Non-functional requirements

| ID | Requirement | Priority | Verification |
|---|---|---|---|
| NFR-01 | Runs on a student laptop: 8 GB RAM, Intel integrated graphics, no GPU. | Must | Run on target-class machine |
| NFR-02 | No paid API keys, no external LLM, works locally offline (after install). | Must | Offline run test |
| NFR-03 | Analysis response in well under 1 second for a typical article on CPU (excluding model load). | Should | Timing test |
| NFR-04 | Input validation on client and server; request-size limits enforced. | Must | pytest (422 cases) |
| NFR-05 | No filesystem paths or server tracebacks exposed to the client. | Must | Error-response inspection |
| NFR-06 | Basic rate limiting on the analyze endpoint. | Should | Planned (M3) |
| NFR-07 | Secrets only via environment variables; none in code or docs. | Must | Grep audit |
| NFR-08 | Responsive UI: usable at 390 px mobile width with no horizontal overflow. | Must | Playwright check (done: 390×844 passed) |
| NFR-09 | Accessible form labels, keyboard navigation, visible focus states; `prefers-reduced-motion` respected. | Should | Manual + lint |
| NFR-10 | Deterministic, reproducible training: fixed seed 42, saved artifacts + metadata + reports. | Must | Re-run comparison |
| NFR-11 | No decorative fake metrics or fake analysis examples in the production interface. | Must | UI review |
| NFR-12 | All numbers in docs traceable to measured results (`ml/reports/fake_real_evaluation.json`, `ml/reports/relation_evaluation.json`, measured 2026-12-01). | Must | Doc review |

## 5. Constraints

- **C-01** Python 3.12, scikit-learn, FastAPI, React 19 + Vite,
  Tailwind v4, SQLite. No Next.js/TypeScript (see architecture note).
- **C-02** Dataset: BanglaFakeNews2025 v3 only for production models;
  no English/ translated data in those models.
- **C-03** Original dataset files must never be modified or deleted.
- **C-04** No Docker, Kubernetes, microservices or paid services.
- **C-05** CC BY 4.0 attribution for the dataset must appear in the
  documentation.
- **C-06** AI assistance used in building the project must be disclosed
  honestly; the student must understand the system well enough to
  defend it (see speaker notes).

## 6. Acceptance criteria

The system is accepted when: the app runs locally; an analysis
completes end-to-end with both verdicts, an explanation and (where
applicable) a warning; all Must requirements are verified by a test
that actually ran; Milestone 2 metrics are real and reproducible; and
the documented limitations are present in the UI and the docs.

---

*Requirements marked "Planned" are not claimed as complete. Their
status is updated only when the implementing milestone finishes and its
tests pass.*
