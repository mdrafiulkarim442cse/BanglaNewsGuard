# Bangla NewsGuard — Final Year Design Project Report

---

## Preliminary Pages

### Cover Page

**DAFFODIL INTERNATIONAL UNIVERSITY**  
**Department of Computer Science and Engineering (CSE)**  
**Faculty of Science and Information Technology**  

**Project Title:**  
**Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection**  
*(System Name: Bangla NewsGuard)*

**Submitted By:**  
Md. Rafiul Karim  
Student ID: 241-15-442  
Batch: 66  
Department of Computer Science and Engineering  
Daffodil International University  

**Supervised By:**  
Nazia Nuzhat  
Lecturer, Department of Computer Science and Engineering  
Daffodil International University  

**Co-Supervised By:**  
Chayti Saha  
Lecturer, Department of Computer Science and Engineering  
Daffodil International University  

**Project Type:** Individual Undergraduate Software Development Project  
**Application Name & Version:** BanglaNewsGuard **v1.0**  
**Developer Credit:** Designed & Developed by Md. Rafiul Karim  
**Copyright:** © 2026 Md. Rafiul Karim. All rights reserved.  
**Reporting Period:** Fall 2026  
**Title Phase Submission Date:** 08-12-2026  
**Final Report Date:** December 2026  

---

### Student Declaration

I hereby declare that this project report titled *"Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection"* (**Bangla NewsGuard**) is submitted to the Department of Computer Science and Engineering, Daffodil International University, in partial fulfillment of the requirements for the degree of Bachelor of Science in Computer Science and Engineering.

In accordance with DIU academic integrity standards, I disclose that AI-assisted software engineering and documentation tools were utilized during implementation, test scripting, chart generation, and structural drafting. All architectural choices, dataset integrity verification, experimental validation, limitation disclosures, and system execution were reviewed, executed, and verified by me on local hardware. No student credentials, evaluation scores, test outcomes, or references have been fabricated.

Signature of Student: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_  
**Md. Rafiul Karim**  
ID: 241-15-442  
Date: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_  

---

### Approval Certificate *(Placeholder — For Departmental & Examiner Use)*

This is to certify that the Final Year Design Project titled **"Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection (Bangla NewsGuard)"**, carried out by **Md. Rafiul Karim (ID: 241-15-442)** under our supervision, has been examined and accepted as satisfactory fulfillment of the final-year project requirements in the Department of Computer Science and Engineering, Daffodil International University.

- **Supervisor:** Nazia Nuzhat, Lecturer, Dept. of CSE — Signature & Date: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- **Co-Supervisor:** Chayti Saha, Lecturer, Dept. of CSE — Signature & Date: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- **External / Board Examiner:** \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ — Signature & Date: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_
- **Head of Department:** \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_ — Signature & Date: \_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_\_

---

### Acknowledgement

I express my sincere gratitude to my supervisor **Nazia Nuzhat**, Lecturer, Department of Computer Science and Engineering, Daffodil International University, and my co-supervisor **Chayti Saha**, Lecturer, Department of Computer Science and Engineering, DIU, for their guidance, structured feedback, and emphasis on honest engineering evaluation throughout this project. I also thank the creators of the **BanglaFakeNews2025 (Version 3)** dataset—Samia Maliha, Md. Shahrukh Hossain (Bangladesh University of Professionals), and supervisor Md. Musfique Anwar (Jahangirnagar University)—for releasing the corpus under a Creative Commons Attribution 4.0 (CC BY 4.0) license on Mendeley Data. Finally, I am grateful to my family and peers in Batch-66 for their encouragement during development and testing.

---

### Abstract

Misinformation in Bangla online news portals and social media propagates through two distinct mechanisms: fabricated or altered article bodies and sensational or mismatched clickbait headlines. While prior Bangla NLP research has produced valuable offline benchmarks using GPU-scale deep models, ordinary Bangla readers still lack a lightweight, locally executable, transparent software tool capable of analyzing both credibility patterns and headline–content consistency without obscuring model limitations.

This project designs, develops, and rigorously evaluates **Bangla NewsGuard**, an explainable full-stack web application built on a monolithic React 19 + Vite + Tailwind CSS v4 frontend, a FastAPI + Pydantic + SQLite backend, and scikit-learn TF-IDF + linear classification pipelines calibrated for standard CPU hardware (Intel Core i5, 8 GB RAM, Windows 11). Using strictly the two original Bangla files from the verified **BanglaFakeNews2025 Version 3** dataset (`N = 4,000`: 2,000 Real, 2,000 Fake; DOI: `10.17632/c6hf7g5f3t.3`), a comprehensive audit verified file integrity (SHA-256), removed 13 normalized duplicate rows prior to splitting (`N = 3,987`), excluded metadata fields (`Domain`, `Source`, `F-Type`, `Relation`, `Article ID`) from predictive features, and fixed a scikit-learn tokenization bug that fragmented Bangla vowel signs and conjuncts (`token_pattern=r"(?u)[\w\u0980-\u09FF]+"`, improving random-split accuracy from 93.36% to 94.74%).

Module A (Fake/Real classification) compares Content-Only Logistic Regression (`94.99%` accuracy / `94.98%` Macro-F1), baseline Headline+Content Logistic Regression (`94.74%` / `94.73%`), raw tuned Logistic Regression (`fake_real_raw_logreg.joblib` / historical `fake-real-raw-v2`, `C=3.0` chosen strictly on inner validation: `95.11%` / `95.11%`, `96.49%` on near-duplicate-grouped `n=797`, `87.41%` temporal), **Production Platt Sigmoid (`fake-real-v3-sigmoid`, disjoint 3-way partition `train_base=1,913 / cal_fit=638 / cal_val=638`, zero overlap: `95.24%` random Acc, `ECE` reduced `0.1065 -> 0.0181`, Brier `0.0525 -> 0.0364`, LogLoss `0.2094 -> 0.1276`; Time `98.45%`, `ECE 0.0161`)** & Isotonic calibration benchmark (`94.99%` random, `ECE 0.0146`), Word+Character TF-IDF (`95.86%`), CPU dense semantic LSA (`logreg_word_char_lsa`, `TruncatedSVD(64)`: `95.24%` random / **`92.40%`** temporal, reducing temporal Long-Fake misses to **`14.14%`**), and Linear SVM (`fake_real_svm.joblib`: `95.61%` random / `90.68%` time-based excluding anomalous `Article ID 1417`, `n = 2,447`, `21.72%` Long-Fake miss). Crucially, canonical publisher auditing (`22` canonical domains from `26` aliases, `Cramér's V = 0.9862`), source-grouped evaluation (`29.17%` / `22.92%` Macro-F1, `n = 2,036`), nested `StratifiedGroupKFold(5)` (`70.18%` mixed-fold mean vs **`50.51%` Pooled OOF**, `35.85%` Macro-F1 across `3,987` rows), nested `GroupKFold(5)` (`78.06%` mixed-fold mean vs `50.24%` Pooled OOF), and `22`-domain `Leave-One-Publisher-Out` (`50.01%` Pooled OOF; `93.41%–98.63%` mainstream portals vs **`2.31%`** `Facebook Page` & **`0.19%`** `Earki.com`) prove unseen-publisher limits stem from dataset partitioning. Full text is retained alongside `<25`-word caution (`Short input`, avoiding `72.98%` truncated `100w` error). Module B (`headline_consistency.joblib`, `relation-paired-v2`: separate H-TFIDF + C-TFIDF + `6` Bangla-stemmed & lexical similarity features) achieves `98.62%` accuracy / `97.04%` Macro-F1 randomly (`95.71%` temporally; `98.75%` / `97.70%` BalAcc with CPU LSA) and **`94.99%` / `96.28%` Balanced Acc strictly inside Fake (`Within-Fake`, `n=399`) vs `2.23%` `within_fake_domain_grouped`**, emitting non-overwriting 3-way triage & mismatch warnings (`0.42` val cutoff; `96.5%` flagged on `200`-pair swapped Real at `2.0%` false alarm; `100.0%` on `50`-pair stress suite) alongside `6` explicit `prediction_status` indicators (`conf < 0.55`, `OOV > 0.50`, `< 25w`). Post-finalization automated QA confirms **`49/49` pytest checks, `7/7` frontend unit/navigation tests, `45/45` live integration tests (`--bypass-lock`), `0`-warning `oxlint` (`24` files) & `vite build` (`308.88 kB` main bundle)** (`101/101` post-finalization checks passed, alongside `44` pre-finalization Playwright UI checks).

---

### Table of Contents

- Preliminary Pages (Cover, Declaration, Approval Certificate, Acknowledgement, Abstract, Lists, Abbreviations)
- **Chapter 1:** Introduction
- **Chapter 2:** Literature Review
- **Chapter 3:** Requirements Analysis
- **Chapter 4:** System Design and Architecture
- **Chapter 5:** Dataset and Methodology
- **Chapter 6:** Implementation
- **Chapter 7:** Experimental Results and Discussion
- **Chapter 8:** Testing and Validation
- **Chapter 9:** Conclusion and Future Work
- References and Appendices

---

### List of Figures

- **Figure 4.1:** Overall Monolithic System Architecture (Mermaid)
- **Figure 4.2:** Data Flow Diagram — End-to-End News Analysis
- **Figure 4.3:** Use Case Diagram
- **Figure 4.4:** Activity Diagram — Analysis and Fail-Closed Decision Flow
- **Figure 4.5:** Sequence Diagram — Frontend, Backend, ML Pipeline & SQLite Interaction
- **Figure 4.6:** Database Entity–Relationship Diagram (`analyses` table)
- **Figure 5.1:** `BanglaFakeNews2025 v3` Dataset Audit Overview (`docs/figures/dataset_overview.png`)
- **Figure 6.1:** Home Page in Bangla-First Mode (`docs/screenshots/home-bn.png`)
- **Figure 6.2:** Result Page with Dual Predictions, Word Chips & Disclaimer (`docs/screenshots/result.png`)
- **Figure 6.3:** Result Page Triggering Out-of-Distribution Uncertainty Warning (`docs/screenshots/result-uncertainty.png`)
- **Figure 6.4:** Live Methodology & Model Information View (`docs/screenshots/methodology.png`)
- **Figure 6.5:** Project Limitations & References Views (`docs/screenshots/limitations.png`, `docs/screenshots/references.png`)
- **Figure 6.6:** Live Dashboard & Clearable History Views (`docs/screenshots/dashboard.png`, `docs/screenshots/history.png`)
- **Figure 7.1:** Module A & Module B Cross-Split Performance Comparison (`docs/figures/model_comparison_splits.png`)
- **Figure 7.2:** Holdout Confusion Matrices Across Splits (`docs/figures/confusion_matrices.png`)
- **Figure 7.3:** Probability Calibration Reliability & Uncertainty Rates (`docs/figures/calibration_reliability.png`)
- **Figure 7.4:** Top Learned Linear TF-IDF Coefficients (`docs/figures/top_tfidf_features.png`)
- **Figure 7.5:** Priority 1 Canonical Publisher Confounding & Leave-One-Publisher-Out Evaluation (`docs/figures/publisher_confounding.png`)
- **Figure 7.6:** Priority 2 Article-Length Diagnostic vs. Controlled Truncation & Subgroups (`docs/figures/length_diagnostics.png`)

---

### List of Tables

- **Table 2.1:** Synthesis and Comparison with Prior Bangla Fake-News Research
- **Table 3.1:** Functional and Non-Functional Requirements Summary
- **Table 3.2:** Target Hardware and Software Environment
- **Table 4.1:** REST API Endpoint Contract
- **Table 5.1:** Verified Dataset Integrity, Volume, and Anomaly Summary
- **Table 5.2:** Model Artifact Inventory and Pipeline Configurations
- **Table 7.1:** Module A Holdout Metrics Across Random, Source-Grouped, and Time-Based Splits
- **Table 7.2:** Module B Holdout Metrics Across Random, Source-Grouped, and Time-Based Splits
- **Table 7.3:** Calibration (Brier Score) and Uncertainty OOV Diagnostics
- **Table 8.1:** Automated Verification and QA Suite Results

---

### List of Abbreviations

| Abbreviation | Full Form |
|---|---|
| **API** | Application Programming Interface |
| **CC BY 4.0** | Creative Commons Attribution 4.0 International License |
| **CORS** | Cross-Origin Resource Sharing |
| **CPU** | Central Processing Unit |
| **CSE** | Computer Science and Engineering |
| **DFD** | Data Flow Diagram |
| **DIU** | Daffodil International University |
| **DOI** | Digital Object Identifier |
| **ERD** | Entity–Relationship Diagram |
| **FYDP** | Final Year Design Project |
| **LIME** | Local Interpretable Model-agnostic Explanations |
| **LogReg** | Logistic Regression |
| **ML** | Machine Learning |
| **NFC** | Unicode Normalization Form C |
| **NLP** | Natural Language Processing |
| **OOV** | Out-of-Vocabulary |
| **REST** | Representational State Transfer |
| **RQ** | Research Question |
| **SHA-256** | Secure Hash Algorithm 256-bit |
| **SQLite** | Structured Query Language Lite Embedded Database |
| **SVM / LinearSVC** | Support Vector Machine / Linear Support Vector Classification |
| **TF-IDF** | Term Frequency–Inverse Document Frequency |
| **UI** | User Interface |
| **XAI** | Explainable Artificial Intelligence |

---

## Chapter 1: Introduction

### 1.1 Background
Bangla is spoken by more than 200 million people worldwide, and digital news portals, Facebook pages, and messaging apps have become primary sources of daily information across Bangladesh. Because social sharing is instantaneous while manual fact-checking requires human investigation, misleading stories frequently circulate widely before corrections appear. While English fake-news detection benefits from rich datasets, tools, and benchmarks, Bangla remains comparatively low-resource. Most published Bangla studies stop at offline research scripts and aggregate F1 scores, leaving ordinary readers without an accessible, explainable software tool.

### 1.2 Problem Statement
Misinformation in Bangla online media operates through two distinct mechanisms: (1) fabricated, satirical, or altered article bodies, and (2) sensational or clickbait headlines that contradict or misrepresent the article text beneath them. Auditing the primary **BanglaFakeNews2025 Version 3** corpus reveals that **536 out of 4,000 headlines (13.4%)** are explicitly labeled `Unrelated` to their articles—confirming that headline–content mismatch is a substantial, measurable problem. Furthermore, existing Bangla classifiers rarely provide token-level explanations or warn users when predictions have low confidence or unfamiliar vocabulary, and often omit grouped evaluation to mask publisher bias.

### 1.3 Motivation
1. **Practical Social Need:** Readers frequently judge news from headlines alone; a fast local tool helps screen suspicious text before sharing.
2. **Headline–Content Separation:** A clickbait headline can deceive readers even when the body text appears neutral; checking both tasks independently is essential.
3. **Trust Through Transparency:** Showing influential words and uncertainty flags empowers users to critically examine automated outputs instead of blindly trusting black-box labels.
4. **CPU-Friendly Reproducibility:** Designing specifically for an ordinary 8 GB RAM Windows 11 laptop without GPUs or paid external APIs ensures genuine student reproducibility and local privacy.

### 1.4 Aim
To design, implement, evaluate, and validate **Bangla NewsGuard**—a local-first, explainable Bangla news analysis web application that independently classifies Fake/Real patterns and Headline–Content consistency on an audited dataset while communicating model reasoning, calibrated uncertainty, and honest limitations.

### 1.5 Specific Objectives
- **O1:** Audit `BanglaFakeNews2025 v3` (SHA-256 hashes, record counts, missing values, duplicates, `Relation`/`F-Type` coverage, length/date/category anomalies) without altering raw files.
- **O2:** Build a unified Bangla Unicode-preserving preprocessing and text-combination pipeline shared identically across training and inference, keeping metadata outside model features.
- **O3:** Train and compare Module A (Content-Only LogReg baseline, Headline+Content LogReg candidate, Linear SVM) and Module B (Headline–Content `Related`/`Unrelated`) across random stratified, source-grouped, and time-based splits.
- **O4:** Implement Module C deterministic linear coefficient / SVM margin / calibrated explanations and Module D validation-calibrated uncertainty warnings (`conf < 0.55`, `OOV > 0.50`, `< 25` words / `< 20` chars) behind `6` explicit `prediction_status` badges (`Normal prediction`, `Low confidence`, `Unusual input`, `Short input`, `High unseen vocabulary`, `Model unavailable`).
- **O5:** Build a responsive, Bangla-first (with English toggle) React + FastAPI + SQLite web application covering analysis, results, history, dashboard, methodology, limitations, references, and about views.
- **O6:** Validate system reliability and security via automated `pytest`, cross-platform live integration tests, lint/production builds, browser verification, and reproducible figures.

### 1.6 Project Scope
- **Included:** Bangla text inputs (headline ≤ 500 chars, content ≤ 20,000 chars); original Bangla files of `BanglaFakeNews2025 v3`; CPU-only scikit-learn pipelines; local REST API and clearable SQLite history; explicit non-verification disclaimers.
- **Excluded:** External real-world fact checking or live web crawling; `"VERIFIED TRUE"` or `"PROVEN FAKE"` labels; translated English datasets in production models; mandatory GPU/BanglaBERT dependencies; user authentication; paid LLM APIs; Docker/Kubernetes microservices.

### 1.7 Expected Contributions
1. A verified, reproducible audit of `BanglaFakeNews2025 v3` (`DATASET_AUDIT.md`, `dataset_audit.json`, `dataset_statistics.csv`).
2. Quantitative isolation of headline/length effects (Content-Only, Length-Only diagnostic, controlled truncation vs. Headline+Content + CPU semantic LSA) and canonical unseen-publisher collapse (`95.24%` calibrated / `95.11%` raw random vs. `29.17%` canonical grouped, `50.51%` `SGKF(5)` Pooled OOF; `2.31%` LOGO `Facebook Page`, `0.19%` LOGO `Earki.com`).
3. Paired Headline–Content Consistency classifier (`relation-paired-v2`: separate TF-IDFs + `6` Bangla-stemmed pairwise similarity features, `94.99%` / `96.28%` Balanced Acc inside `Fake`) with non-overwriting 3-way triage & mismatch warnings (`0.42` val cutoff) and isolated swapped-Real benchmarks (`96.5%` on 200 pairs; `100.0%` on 50-pair stress suite).
4. Deterministic Bangla-safe linear explainability paired with calibrated OOV/confidence warnings in a tested local web system.

### 1.8 Report Organization
Chapter 2 reviews verified literature and research gaps. Chapter 3 specifies system requirements. Chapter 4 details architecture and UML/DFD/ERD designs. Chapter 5 documents dataset governance and ML methodology. Chapter 6 covers software implementation with live UI screenshots. Chapter 7 presents experimental results, figures, and error analysis. Chapter 8 summarizes testing and QA validation. Chapter 9 concludes with limitations and future work.

---

## Chapter 2: Literature Review

### 2.1 Bangla Fake News Datasets and Benchmarks
Hossain et al. (2020) released **BanFakeNews** at LREC 2020 (`2020.lrec-1.349`), comprising roughly 50,000 Bangla articles gathered from 22 mainstream portals and fact-checking sources with linguistic baselines. While foundational, ~97% of its articles belonged to the authentic class, causing accuracy metrics to favor majority predictors, and it lacked headline–content mismatch labels or an end-user UI.

Shibu et al. (2025) expanded this benchmark with **BanFakeNews-2.0** at IndoNLP 2025 (`2025.indonlp-1.12`), scaling to 60,000 articles (47,000 authentic, 13,000 fake across 13 categories, including 11,700 validated fake articles) plus an independent 1,000-article test set (460 fake, 540 authentic). Their benchmarks achieved 87% F1 with fine-tuned BERT and 89% F1 using QLoRA-tuned LLMs. However, BanFakeNews-2.0 targets GPU-scale offline benchmarking rather than lightweight explainable web deployment or mismatch classification.

### 2.2 Manipulated News and Deep Learning Approaches
Akther, Alam, and Debnath (2025) studied knowledge-driven detection of manipulated Bangla news (*Natural Language Processing Journal*, Article 100155) using a balanced corpus of authentic and altered articles, demonstrating that subtle semantic manipulation requires attention beyond surface style. Rinky et al. (2025) proposed a multi-layered LSTM ensemble trained on 11,839 curated Bangla articles (6,000 authentic, 5,839 fake) at IEEE QPAIN 2025 (`10.1109/QPAIN66474.2025.11171927`), reporting 82.43% accuracy on their project page, yet leaving predictions un-explained and omitting headline–content mismatch detection.

### 2.3 Explainable AI (XAI) for Text Classification
Ribeiro, Singh, and Guestrin (2016) introduced **LIME** at ACM KDD 2016 (`10.1145/2939672.2939778`) to explain classifier predictions locally via surrogate perturbations so non-experts can evaluate classifier trustworthiness. While LIME inspires per-prediction transparency, perturbation sampling can break Bangla inflectional morphology and varies across random seeds. For linear classifiers implemented in `scikit-learn` (Pedregosa et al., 2011), computing exact `TF-IDF × coefficient` contributions yields 100% deterministic, faithful explanations without surrogate approximation error.

### 2.4 Existing System Comparison

| Aspect | Hossain et al. (2020) | Shibu et al. (2025) | Akther et al. (2025) | Rinky et al. (2025) | **Bangla NewsGuard (This Project)** |
|---|---|---|---|---|---|
| **Dataset** | BanFakeNews (~50k) | BanFakeNews-2.0 (60k) | Balanced Manipulated Set | 11,839 articles | BanglaFakeNews2025 v3 (4,000) |
| **Models** | Linguistic + ML baselines | Fine-tuned BERT / QLoRA LLM | Knowledge-driven | Multi-layer LSTM Ensemble | TF-IDF + LogReg (Linear SVM comp.) |
| **Headline–Content Check** | No | No | Manipulation focus | No | **Yes (Module B: Related/Unrelated)** |
| **Explainability** | No | No | No | No | **Yes (Exact linear contributions)** |
| **Uncertainty Alerts** | No | No | No | No | **Yes (Confidence < 55%, OOV > 50%, <25w)** |
| **Grouped / Publisher Audit** | Not emphasized | Independent test set | Not dual-module UI | Not reported | **Yes (Random, Source-Grouped, Time)** |
| **Deliverable & Compute** | Paper / GPU-free baseline | Paper / GPU-scale | Paper | Paper / Deep compute | **Full-stack local web app (CPU 8 GB)** |

### 2.5 Identified Research Gaps
1. **No explainable local Bangla web tool:** Academic benchmarks rarely ship usable bilingual applications.
2. **Unused Relation labels:** `BanglaFakeNews2025 v3` annotates headline–content mismatches (`536` Unrelated rows), yet lacked an evaluated deployed checker.
3. **Unexamined CPU-friendly trade-offs & tokenization bugs:** Default tokenizers fragment Bangla vowel marks; linear models offer transparent laptop-scale execution.
4. **Assumed data quality & hidden confounding:** Dataset audits and source-grouped splits reveal domain bias and length gaps often hidden by single random splits.
5. **Lack of uncertainty disclaimers:** Users need explicit low-confidence and non-fact-checking warnings.

---

## Chapter 3: Requirements Analysis

### 3.1 Functional Requirements
- **FR1:** Accept Bangla news headline (optional when content provided, max 500 chars) and article content (max 20,000 chars); reject empty/invalid requests with HTTP `422`.
- **FR2:** Independently return Module A (`fake_like`/`real_like` with probabilities) and Module B (`related`/`unrelated` with probabilities). If Module B is absent, return Module A validly with `relation=null`.
- **FR3:** Return top positive and negative contributing whole-word Bangla tokens for both modules (`explanation_fake_real`, `explanation_relation`).
- **FR4:** Compute uncertainty flags (`max_probability < 0.55`, distinct-unigram `oov_rate > 0.50`, `< 25` words / `< 20` chars, non-Bangla script) across `6` explicit prediction statuses and display mandatory Bangla/English non-verification disclaimers.
- **FR5:** Persist analysis summaries in local SQLite (`GET /api/history`, `GET /api/history/{id}`, `DELETE /api/history/{id}`, `DELETE /api/history`, `GET /api/statistics`).
- **FR6:** Serve live health (`GET /api/health`) and real holdout evaluation metrics (`GET /api/model/metrics`), failing closed (`503` / `no_model`) if artifacts are absent.
- **FR7:** Provide responsive Bangla-default UI with English toggle across Home, Analyzer, Result, Methodology, Limitations, References, Dashboard, History, and About pages.

### 3.2 Non-Functional Requirements
- **NFR1 (Hardware Efficiency):** Cold startup ≤ 15 s and per-request inference < 100 ms on CPU-only 8 GB RAM laptops.
- **NFR2 (Security & Privacy):** No filesystem paths, environment variables, or tracebacks in responses; explicit CORS allowlist; 30 req/min rate limit on `/api/analyze`; zero external API calls.
- **NFR3 (Accessibility & Responsiveness):** Keyboard-focusable controls, ARIA labels/live regions, zero horizontal overflow down to 390 px mobile width.
- **NFR4 (Reproducibility):** Fixed random seed `42`, SHA-256 dataset verification, deterministic preprocessing parity.

### 3.3 Hardware and Software Requirements
- **Target Hardware:** Intel Core i5 (or equivalent x64 CPU), 8 GB RAM, Intel Integrated Graphics, SSD, Windows 11 (or Ubuntu/Zorin OS Linux). No discrete GPU required.
- **Software Stack:** Python `3.12`, FastAPI `0.115.6`, Uvicorn `0.34.0`, Pydantic v2, SQLAlchemy `2.0.36`, SQLite, scikit-learn `1.5.2`, pandas `2.2.3`, numpy `1.26.4`, joblib `1.4.2`, openpyxl `3.1.5`, matplotlib `3.9.2`, seaborn, pytest `8.3.4`; Node.js + npm, React `19.3.1`, Vite `8.4.0`, Tailwind CSS `4.3.5`, React Router `7.18.7`, Recharts `3.11.3`, oxlint `1.94.0`.

### 3.4 Use Cases & Constraints
Primary actors are **Bangla Reader / Student**, **Journalist / Reviewer**, and **Examiner / Developer** performing news analysis, explanation inspection, methodology/limitation review, history management, and health/metrics verification. Key constraints include offline local operation, strict 4,000-row dataset boundary, and explicit prohibition of fabricated predictions or `"VERIFIED TRUE"` labels.

---

## Chapter 4: System Design and Architecture

### 4.1 Overall Architecture
Bangla NewsGuard adopts a **manageable two-process monolith**: the React + Vite frontend (`:5173`) communicates over HTTP JSON (proxying `/api`) to a single FastAPI backend (`:8000`) which embeds the `ml/` library directly in-process and stores local history in SQLite (`backend/data/app.db`).

```mermaid
flowchart TB
    User([Bangla Reader / Examiner]) --> FE[React 19 + Vite + Tailwind v4 :5173]
    FE -->|/api proxy| API[FastAPI Backend + Pydantic :8000\nRate Limit 30/min · CORS Allowlist]
    API --> PRED[Predictor Service\nLoads .joblib once at startup]
    PRED --> ML[ml/ Library\npreprocess · predict_v2 · explain]
    ML --> ART[(ml/artifacts/*.joblib\n+ metadata.json)]
    API --> DB[(SQLite: backend/data/app.db)]
    API --> DOCS[OpenAPI Swagger /docs]
```

### 4.2 Data Flow Diagram (DFD Level 1)
```mermaid
flowchart LR
    U([User]) -->|Headline + Content| VAL[Pydantic Validation & Size Check]
    VAL -->|Valid text| PREP[clean_bangla_text + combine_text]
    VAL -->|Empty / > limit| ERR422[HTTP 422 Validation Error]
    PREP --> MODA[Module A: Fake/Real Pipeline]
    PREP --> MODB[Module B: Relation Pipeline]
    MODA --> XAI[Module C: Linear Contributions]
    MODA --> UNC[Module D: Confidence & OOV Check]
    MODB --> XAI
    XAI --> RESP[JSON Response + Disclaimer]
    UNC --> RESP
    RESP --> SQL[(SQLite History)]
    RESP --> U
```

### 4.3 Use Case Diagram
```mermaid
flowchart LR
    Reader((Bangla Reader))
    Examiner((DIU Examiner))
    Reader --> UC1[Submit Headline & Article]
    Reader --> UC2[View Dual Verdicts & Explanations]
    Reader --> UC3[Inspect Uncertainty & Disclaimer]
    Reader --> UC4[Switch Bangla / English UI]
    Reader --> UC5[View or Clear Local History]
    Examiner --> UC6[Inspect Live Model Metrics & Limitations]
    Examiner --> UC7[Verify API Docs & Health Status]
```

### 4.4 Activity Diagram
```mermaid
flowchart TD
    S([Start]) --> A[User enters Headline & Content]
    A --> B{Both fields empty?}
    B -- Yes --> C[Show inline validation warning] --> A
    B -- No --> D[POST /api/analyze]
    D --> E{Fake/Real model loaded?}
    E -- No --> F[Return HTTP 503 safely] --> Z([End])
    E -- Yes --> G[Preprocess NFC + combine_text]
    G --> H[Predict Fake/Real + Explain]
    H --> I{Relation model loaded?}
    I -- Yes --> J[Predict Related/Unrelated + Explain]
    I -- No --> K[Set relation = null]
    J --> L[Compute Confidence & OOV Uncertainty]
    K --> L
    L --> M[Save to SQLite & Render Result Cards + Disclaimer] --> Z
```

### 4.5 Sequence Diagram
```mermaid
sequenceDiagram
    actor User
    participant React as React Analyzer/Result
    participant API as FastAPI /api/analyze
    participant Pred as Predictor (ml/predict_v2)
    participant DB as SQLite (app.db)

    User->>React: Enter headline & article, click Analyze
    React->>API: POST /api/analyze {headline, content}
    API->>API: Validate Pydantic (<=500 / <=20,000) & Rate Limit
    API->>Pred: predict(headline, content)
    Pred->>Pred: clean_bangla_text -> Module A -> Module B -> Explain -> Uncertainty
    Pred-->>API: Dual verdicts, features, uncertainty, disclaimer
    API->>DB: INSERT INTO analyses (...)
    DB-->>API: Saved record ID
    API-->>React: HTTP 201 JSON payload
    React-->>User: Render ResultCard, RelationCard, Chips & Notices
```

### 4.6 Database Entity–Relationship Diagram (ERD)
```mermaid
erDiagram
    ANALYSES {
        INTEGER id PK "AUTOINCREMENT"
        VARCHAR headline "max 500, nullable (stored separately)"
        TEXT content "NOT NULL (article body only, no headline concat)"
        VARCHAR prediction "fake_like | real_like"
        VARCHAR display_label "সম্ভাব্য ভুয়া | সম্ভাব্য সত্য"
        FLOAT model_score "max class probability"
        FLOAT prob_real "nullable"
        FLOAT prob_fake "nullable"
        VARCHAR model_version "e.g. fake-real-v3-sigmoid"
        VARCHAR relation_prediction "related | unrelated, nullable"
        VARCHAR relation_display_label "সম্পর্কিত | অসম্পর্কিত"
        FLOAT relation_score "nullable"
        TEXT details_json "nullable additive JSON (XAI, uncertainty, triage)"
        DATETIME created_at "UTC timestamp"
    }
```

### 4.7 Frontend, Backend, and ML Pipeline Architecture
- **Frontend (`frontend/src/`):** Preserved and extended the existing React 19 + Vite + Tailwind v4 codebase rather than rewriting in Next.js, avoiding unnecessary churn while ensuring every required page exists: `/` (`Home`), `/analyze` (`Analyzer`), `/result/:id` (`Result`), `/methodology` (`Methodology`), `/limitations` (`Limitations`), `/references` (`References`), `/dashboard` (`Dashboard`), `/history` (`History`), and `/about` (`About`).
- **Backend (`backend/app/`):** Modular separation between `config.py` (env-driven paths and allowlist origins), `schemas.py` (strict Pydantic v2 validation), `services/predictor.py` (fail-closed artifact loading), `services/history.py` (SQLAlchemy CRUD), and `api/routes.py`.
- **ML Pipeline (`ml/`):** `preprocess.py`, `audit_dataset.py`, `experiments.py`, `explain.py`, `predict_v2.py`, and `generate_charts.py`.

### 4.8 API Design

| Method & Endpoint | Status Codes | Purpose |
|---|---|---|
| `GET /api/health` | `200` | Returns `ok` or `degraded`, `model_loaded`, `model_version`, `database` |
| `GET /api/model/metrics` | `200` | Serves verified `fake_real_evaluation.json` & `relation_evaluation.json` (or `no_model`) |
| `POST /api/analyze` | `201`, `422`, `429`, `503` | Runs Module A + Module B + Explanations + Uncertainty; stores history |
| `GET /api/history` | `200` | Paginated local history (`limit`, `offset`) |
| `GET /api/history/{id}` | `200`, `404` | Single analysis record |
| `DELETE /api/history/{id}` | `204`, `404` | Delete single record |
| `DELETE /api/history` | `200` | Clear all history records |
| `GET /api/statistics` | `200` | Live aggregate counts & average score |

---

## Chapter 5: Dataset and Methodology

### 5.1 Dataset Source, Version, License, and Attribution
- **Name:** `BanglaFakeNews2025`, Version 3 (`https://data.mendeley.com/datasets/c6hf7g5f3t/3`)
- **DOI:** `10.17632/c6hf7g5f3t.3` *(Note: README.txt inside the v3 archive still references v1 DOI `.1`; the v3 Mendeley DOI `.3` is authoritative.)*
- **License:** CC BY 4.0
- **Contributors:** Samia Maliha, Md. Shahrukh Hossain (BUP); supervisor: Md. Musfique Anwar (JU).
- **Files Used:** Only `data/raw/Bangla_Real_News_Dataset.xlsx` and `data/raw/Bangla_Fake_News_Dataset.xlsx`. Translated English files in `data/raw/english/` were never used in production models.

### 5.2 Dataset Structure and Audit Findings
Running `python -m ml.audit_dataset` produces `docs/DATASET_AUDIT.md`, `backend/ml/reports/dataset_audit.json`, and `backend/ml/reports/dataset_statistics.csv`:

| Audit Dimension | Verified Measurement | Action / Implication |
|---|---|---|
| **File Integrity (Real)** | 2,000 rows, 3,506,810 B, SHA-256 `e0cc6d5a9522ab738c0ea8f7ebb95e1a54fa2c7ef5e84b81344442dbdf5dac4e` | Preserved untouched; all `Label=1` |
| **File Integrity (Fake)** | 2,000 rows, 1,297,305 B, SHA-256 `95d6cf3782cb4884df1cfb4665b56b4c5fafe4a4ff2e50d5e0e0c645800a7009` | Preserved untouched; all `Label=0` |
| **Missing Values** | 0 missing across all 10 columns | Safe string normalization retained |
| **Duplicates** | Real: 3 exact / 6 normalized; Fake: 0 exact / 6 normalized; Cross-label: 0 | **13 normalized duplicate rows dropped before any split** (`3,987` rows left: `1,993` Real, `1,994` Fake) |
| **Relation Coverage** | Related: 3,464 (`3,451` post-dedup); Unrelated: 536 | **All 536 Unrelated rows are in Fake**; Real is 100% Related |
| **F-Type Coverage (Fake)** | Fabricated 1,418; Satire 524; Altered 30; Clickbaits 28 | Analyzed in audit; never used as input feature |
| **Domain Confounding** | Top Fake: `Facebook Page` (1,432), `Earki.com` (527); Top Real: `Prothomalo` (600), `Samakal News` (365), `Ittefaq` (322) | Evaluated separately via source-grouped split |
| **Length Disparity** | Real median **250 words** (mean 323.0); Fake median **53 words** (mean 100.2) | Documented caveat; length is not trimmed artificially |
| **Category & Date Noise** | 24 raw `Category` strings vs. 12 nominal categories; 1 row dated `2026-12-18` | `.strip()` applied before inspection; outlier flagged |

![BanglaFakeNews2025 v3 Dataset Audit Overview](../figures/dataset_overview.png)

### 5.3 Preprocessing and Feature Engineering
`ml/preprocess.py` defines `clean_bangla_text` (Unicode NFC, URL/HTML removal, Latin lowercasing, preserving Bangla `U+0980–U+09FF`, Bengali/ASCII digits, punctuation, and negations without stopword stripping) and `combine_text(headline, content)`.

During Milestone 2, a real defect was uncovered: scikit-learn's default `token_pattern=(?u)\b\w\w+\b` split Bangla words at vowel signs and hasanta (`উপজেলা` → `উপজ`). Setting `token_pattern=r"(?u)[\w\u0980-\u09FF]+"` in `TfidfVectorizer(ngram_range=(1, 2), max_features=20000, min_df=2, sublinear_tf=True)` preserved whole Bangla words and improved accuracy from 93.36% to 94.74%. Metadata (`Domain`, `Source`, `F-Type`, `Relation`, `Article ID`) never enters the vectorizer.

### 5.4 Model Selection, Training, and Evaluation Strategy
All experiments use fixed `SEED = 42` on deduplicated rows (`N = 3,987`) across `22` canonicalized `Domain` groups (`Cramér's V = 0.9862`). Hyperparameters (`C` via group-aware nested inner folds), probability calibrators (**Platt Sigmoid** vs Isotonic on strict disjoint 3-way split `train_base=1,913 / cal_fit=638 / cal_val=638`, zero overlap), uncertainty thresholds (`conf = 0.55`, `OOV = 0.50`, `short = 25w`), and overlap cutoff (`0.42`) are selected strictly on internal validation without peeking at holdout test folds. Pinned `scipy==1.17.1` alongside `scikit-learn==1.5.2` in `ml/requirements.txt` ensures reproducible environment builds. Evaluation covers:
1. **Random Stratified Holdout (80/20, `n_test = 798`) & Near-Duplicate Grouped (`n_test = 797`)**
2. **Canonical Source-Grouped Holdout (`GroupShuffleSplit` on canonical `Domain_norm`, `n_test = 2,036`)**, **Nested `StratifiedGroupKFold(5)` (`3,987` Pooled OOF)**, **Nested `5`-fold `GroupKFold` (`3,987` Pooled OOF)**, and **`22`-domain Nested `Leave-One-Publisher-Out` (`9` major domains `>= 50` rows + `13` minor)**
3. **Time-Based Holdout excluding anomalous `Article ID 1417` (`train <= 2023-12-31`, `test >= 2024-01-01`, `n_test = 2,447`; impact vs `2,448` verified negligible: `87.41%` vs `87.42%`)**

| Artifact (`ml/artifacts/`) | Algorithm & Validation-Selected Config | Input Scope | Role |
|---|---|---|---|
| `fake_real_production.joblib` (`fake-real-v3-sigmoid`) | Word TF-IDF (`1–2g, 20k`) + `CalibratedClassifierCV(sigmoid, cv=5)` over `LogReg(C=3.0)` | Headline + Content | **Production Module A** (`SHA 93f254719cd8a32c...`) |
| `fake_real_calibrated.joblib` *(calibration alias)* | Identical promoted Platt Sigmoid calibrator (`fake-real-calibrated-v1`) | Headline + Content | Calibration Alias (`cal_val LogLoss 0.1020`, `rand ECE 0.0181`) |
| `fake_real_raw_logreg.joblib` *(historical `fake-real-v2` / `fake-real-raw-v2`)* | Word TF-IDF (`1–2g, 20k`) + raw `LogisticRegression(C=3.0)` | Headline + Content | Uncalibrated Reference Baseline (`SHA 1f8d7fb1961676d4...`) |
| `fake_real_content_only.joblib` | Word TF-IDF (`1–2g, 20k`) + `LogisticRegression(C=1.0)` | Content Only | Headline/Length Comparison |
| `fake_real_svm.joblib` *(alias `fake_real_svc.joblib`)* | Word TF-IDF (`1–2g, 20k`) + `LinearSVC(C=2.0)` | Headline + Content | Margin Model Comparison (`fake-real-svm-v2`) |
| `headline_consistency.joblib` *(alias `relation.joblib`, `relation-paired-v2`)* | Paired H-TFIDF (`8k`) + C-TFIDF (`16k`) + `6` Bangla-Stemmed & Lexical Sim + `LogReg(C=2.0, balanced)` | Explicit Relation Pairs | **Production Module B** (`SHA b8859c4f25e5d661...`) |

### 5.5 Explainability and Uncertainty Methodology
- **Module C (`ml/explain.py`):** Computes exact `tfidf(token) × signed_coef(token)` across Logistic Regression, `LinearSVC` margins (`svm_linear_hyperplane_contribution`), and `CalibratedClassifierCV` averaged fold estimators (`_unwrap_linear_estimator`), returning top 10 influential signals + plain-language `explanation_summary_en`/`bn` without altering verdicts.
- **Module D (`ml/explain.py`):** Validation-calibrated uncertainty alerts trigger `uncertain = True` behind `6` explicit statuses (`Normal prediction`, `Low confidence`, `Unusual input`, `Short input`, `High unseen vocabulary`, `Model unavailable`) when `max_probability < 0.55`, distinct-unigram `oov_rate > 0.50`, `bangla_char_ratio < 0.35`, or `< 25` words / `< 20` chars (`cal_val in-dist OOV mean = 0.1365, p95 = 0.2407, p99 = 0.3057, max = 0.6078` vs English `>= 0.80`).

---

## Chapter 6: Implementation

### 6.1 Backend and API Integration
`backend/app/main.py` initializes SQLite tables and loads `fake_real_production.joblib` and `relation.joblib` once during FastAPI `lifespan`. `AnalyzeRateLimitMiddleware` limits `POST /api/analyze` to 30 requests/minute per IP (`429`). Unhandled exceptions log only request method, path, and exception class name (never user text, secrets, or filesystem paths) and return generic `500`. If Module A is missing, `/api/health` reports `degraded` and `/api/analyze` returns `503`. If only Module B is missing, Module A still completes normally with `relation = null`.

### 6.2 Frontend Implementation
`frontend/src/` implements Bangla-first (`bn` default, persisted in `localStorage`) with instant English switching:
- `Home.jsx`: Hero overview, live backend readiness banner, live DB totals, 3-step workflow, limitations banner.
- `Analyzer.jsx`: Headline (`<= 500`) & Content (`<= 20,000`) inputs, sample loader, inline validation, loading indicator.
- `Result.jsx` & `ui.jsx`: Uncertainty banner, Fake/Real card, independent Relation card, dual Explanation chip cards, mandatory Bangla + English Important Notice, limitations summary.
- `Methodology.jsx`: Live evaluation tables from `/api/model/metrics` with distinct Fake/Real vs. Unrelated/Related column labels.
- `Limitations.jsx` & `References.jsx`: Dedicated transparent limitations (L1–L5) and verified bibliography with dataset DOI.
- `Dashboard.jsx` & `History.jsx`: Live statistics, Recharts donut chart, single-record deletion, and **Clear All History** (`DELETE /api/history`).

### 6.3 Live Implementation Screenshots

![Bangla NewsGuard Home Page in Bangla](../screenshots/home-bn.png)

![Bangla NewsGuard Result Page showing Dual Verdicts and Explanations](../screenshots/result.png)

![Bangla NewsGuard Out-of-Distribution Uncertainty Banner](../screenshots/result-uncertainty.png)

![Methodology, Limitations, References, and Dashboard Views](../screenshots/methodology.png)

---

## Chapter 7: Experimental Results and Discussion

All metrics below were reproduced directly by running `.\.venv\Scripts\python.exe -u -m ml.experiments` (Seed = `42`) and stored in `docs/results/experiment_summary.csv`.

### 7.1 Module A — Fake/Real Classification & Unseen-Publisher Diagnostics

| Split (`n_test`) | Model | Accuracy | Bal. Acc | Macro-F1 | Fake F1 (`0`) | Real F1 (`1`) | Brier |
|---|---|---|---|---|---|---|---|
| **Random Stratified (798)** | **`Platt Sigmoid` (`fake-real-v3-sigmoid`, Disjoint)** | **95.24%** | 95.24% | **95.24%** | — | — | **0.0364** *(ECE 0.0181)* |
| **Random Stratified (798)** | `Isotonic` *(Disjoint 3-way study)* | 94.99% | 94.99% | 94.99% | — | — | 0.0368 *(ECE 0.0146)* |
| **Random Stratified (798)** | `raw_logreg` *(Disjoint base `1,913`)* | 94.61% | 94.61% | 94.61% | — | — | 0.0525 *(ECE 0.1065)* |
| **Random Stratified (798)** | `logreg_reg_tuned` *(`fake-real-raw-v2` `C=3.0`)* | 95.11% | 95.11% | 95.11% | 94.99% | 95.23% | 0.0436 *(ECE 0.0846)* |
| **Random Stratified (798)** | `logreg_word_char` (`C=1.0`) | **95.86%** | 95.86% | **95.86%** | 95.82% | 95.91% | 0.0442 |
| **Random Stratified (798)** | `logreg_word_char_lsa` *(+TruncatedSVD 64)* | 95.24% | 95.24% | 95.24% | — | — | 0.0362 *(ECE 0.0217)* |
| **Random Stratified (798)** | `svc_headline_content` (`C=0.5`) | 95.61% | 95.61% | 95.61% | 95.52% | 95.71% | — |
| **Random Stratified (798)** | `logreg_headline_content` (`C=1.0`) / `content_only` | 94.74% / 94.99% | 94.74% / 94.99% | 94.73% / 94.98% | 94.59% / 94.85% | 94.88% / 95.12% | 0.0604 / 0.0597 |
| **Near-Dup Grouped (797)** | `logreg_reg_tuned` / `word_char` | 96.49% / **96.99%** | 96.47% / **96.98%** | — | — | — | `0.0413 / 0.0324` |
| **Time-Based excl. 1417 (2,447)** | **`Platt Sigmoid` (`fake-real-v3-sigmoid`, Clean)** | **98.45%** | 98.43% | **98.43%** | — | — | **0.0133** *(ECE 0.0161)* |
| **Time-Based excl. 1417 (2,447)** | `logreg_reg_tuned` *(`C=3.0` raw ref.)* | 87.41% | 88.24% | 87.41% | — | — | 0.0932 *(87.42% w/ 1417)* |
| **Time-Based excl. 1417 (2,447)** | `word_char` / `svc` / `word_char_lsa` | 89.50% / 90.68% / **92.40%** | — | 89.50% / 90.68% / **92.39%** | — | — | `LSA LongFake 14.14%` |
| **Canonical Grouped (2,036)** | `logreg_reg_tuned` (`C=3.0` raw ref.) | **29.17%** | **49.57%** | **22.92%** | 0.96% | 44.88% | 0.5274 |
| **Nested `StratifiedGroupKFold(5)`** | `word_balanced` / `word_char` (`3,987` OOF) | **50.51% / 51.39% OOF** *(70.18% / 70.46% fold mean)* | 50.53% / 51.40% | **35.85% / 38.18% OOF** | — | — | `5/5 mixed` |
| **Canonical Grouped (2,036)** | `logreg_word_char` / `svc` / `word_char_lsa` | 29.52% / 30.21% / **30.70%** | 49.86% / 50.30% / 50.85% | 23.41% / 24.52% / **25.31%** | — | — | 0.5001 / — / 0.5712 |

In **nested `5`-fold `GroupKFold`**, the `4` mixed-class folds average `78.06%` accuracy (`62.94%` across all `5` folds), yet Pooled OOF collapses to **`50.24%`** (`35.52%` Macro-F1). Across **full `22`-domain nested `Leave-One-Publisher-Out`** (`LOGO`), overall Pooled OOF is **`50.01%`** (`35.00%` Macro-F1; **`49.70%`** across the `9` major domains `>= 50` articles): peer mainstream portals generalize well among themselves (`Bangladesh Pratidin` `98.08%`, `Samakal` `98.63%`, `Prothom Alo` `97.50%`, `Independent News` `96.93%`, `Ittefaq` `95.33%`, `News 24` `93.41%`, `Jamuna TV` `95.59%`), whereas withholding pure-Fake `Facebook Page` (`1,426` Fake -> `33` TN, `1,393` FP) drops to **`2.31%`** and withholding `Earki.com` (`527` Fake -> `1` TN, `526` FP) drops to **`0.19%`** (`Cramér's V = 0.9862`).

![Priority 1 Canonical Publisher Confounding & LOGO Evaluation](../figures/publisher_confounding.png)

### 7.2 Priority 2: Article Length Bias & Controlled Truncation Diagnostics

Long-Fake False-Real error rates reach **`13.83%` (`13/94`) random / `35.86%` (`142/396`) time** on tuned Word LogReg (`21.72%` with `LinearSVC`, cut further to **`14.14%` (`56/396`)** by `logreg_word_char_lsa`), while fixed `first_100w` truncation degrades temporal accuracy to `77.81%` and spikes Long-Fake False-Real errors to **`72.98%` (`289/396`)**. Production therefore retains full text and warns on short `<25`-word inputs (`Short input`). Publisher-stratified holdout (`n=798`) remains strong across `Facebook Page` (`93.67%`), `Earki.com >=150w` (`93.68%`), `Mainstream <100w` (`95.00%`), and `Mainstream >=100w` (`96.61%`).

![Priority 2 Article Length Diagnostics](../figures/length_diagnostics.png)

### 7.3 Module B — Paired Headline–Content Consistency & Isolated Stress Suite

| Split (`n_test`) | Model | Accuracy | Bal. Acc | Macro-F1 | Unrelated F1 / Rec (`0`) | Related F1 / Rec (`1`) | Brier |
|---|---|---|---|---|---|---|---|
| **Random Stratified (798)** | Paired `relation-paired-v2` *(Prod C=1.0/2.0)* | **98.62%** | **97.23%** | **97.04%** | `UnrelRec 95.33%` | `RelRec 99.13%` | **0.0269** |
| **Random Stratified (798)** | Paired `logreg_relation_lsa_paired` (+SVD 48) | **98.75%** | **97.70%** | **97.32%** | — | — | **0.0216** |
| **Random Stratified (798)** | Paired `svc_relation_paired` / `sgd` | 99.00% | 97.45% | 97.82% | — | — | — |
| **Random Stratified (798)** | Flat Concat Baseline | 98.12% | 97.33% | 96.06% | — | — | — |
| **Time-Based excl. 1417 (2,447)** | Paired `relation-paired-v2` *(Prod)* | **95.71%** | **89.03%** | **91.42%** | — | — | `0.0492` |
| **Time-Based excl. 1417 (2,447)** | Flat Concat Baseline | 96.98% | 92.41% | 94.08% | — | — | — |
| **Within-Fake (`Label=0`, 399)** | **Paired `relation-paired-v2`** | **94.99%** | **96.28%** | **93.92%** | **`UnrelRec 99.07%`** | **`RelRec 93.49%`** | **0.0363** |
| **Within-Fake Domain-Grp (`1,435`)** | **Disjoint Fake Domains** | **2.23%** | **34.31%** | **2.20%** | `6` test Unrel | `1,429` Rel | **0.7870** |

*(Note: `Earki.com` supplies `527 / 536` (`98.32%`) of all `Unrelated` records; `Within-Fake` random evaluation (`Label=0`) achieves `96.28%` Balanced Acc, while `within_fake_domain_grouped` (`n=1,435`) collapses to **`2.23%`** because Fake outlets split cleanly between `Facebook Page` and `Earki.com`. Validation threshold sweep (`n=305`) selects `overlap_threshold = 0.42`. On the isolated **`200`-pair Swapped-Real Mismatch Benchmark**, `relation.joblib` catches `1.5%` alone (`11.5%` with LSA paired) vs. **`96.5%`** caught cleanly by non-overwriting 3-way hybrid triage at `2.0%` false alarm; on the `50`-pair **Synthetic Swapped-Headline Stress Suite**, `relation-paired-v2` keeps `100.0%` of matched Real pairs `Related` (`2.0%` false overlap warn), catches `6.0%` alone, and flags `100.0%` via non-overwriting `possible_mismatch_warning`.)*

![Relation Confounding & Stress Suite](../figures/relation_distribution.png)

![Cross-Split Model Comparison](../figures/model_comparison_splits.png)

![Confusion Matrices Across Holdout Splits](../figures/confusion_matrices.png)

### 7.4 Calibration, Uncertainty, and Explainability Analysis

![Probability Calibration & Low-Confidence Rates](../figures/calibration_reliability.png)

![Top Learned TF-IDF Feature Coefficients](../figures/top_tfidf_features.png)

### 7.5 Discussion of Key Findings
1. **Zero-Leakage 3-Way Calibration Without Test Peeking:** Partitioning training data strictly into `train_base (1,913) / cal_fit (638) / cal_val (638)` (`fit_eval_overlap_count = 0`) selected **Platt Sigmoid** (`cal_val LogLoss = 0.1020`, `ECE = 0.0223`) over raw LogReg (`LogLoss = 0.1979`, `ECE = 0.1212`) and Isotonic (`LogLoss = 0.1047`). Promoted to live production (**`fake-real-v3-sigmoid`**), Platt Sigmoid cuts Random `ECE` from `0.1065` -> **`0.0181`** (`Brier 0.0525 -> 0.0364`, `LogLoss 0.2094 -> 0.1276`, Random Acc `94.61% -> 95.24%`) and Time `ECE` from `0.1242` -> **`0.0161`**.
2. **Unseen-Publisher Collapse, Nested `StratifiedGroupKFold` & `22`-Domain `LOGO`:** Canonicalizing 26 domain aliases to 22 (`Cramér's V = 0.9862`) and computing **pooled OOF predictions** across nested group-disjoint folds expose true unseen-domain limits: while mixed-class folds average `70.18%` (`SGKF`) or `78.06%` (`GKF`), Pooled OOF collapses to **`50.51%`** (`SGKF`) and **`50.01%`** (`22`-domain `LOGO`), because mainstream portals agree (`93.41%–98.63%`) while pure-Fake `Facebook Page` (`2.31%`) and `Earki.com` (`0.19%`) act as disjoint class silos.
3. **Why Platt-Calibrated Logistic Regression Remains Production:** Although `logreg_word_char_lsa` (`92.40%` time, `14.14%` Long-Fake miss) and `LinearSVC` (`90.68%` time, `21.72%` Long-Fake miss) reduce temporal Long-Fake errors, Platt-calibrated `LogisticRegression` (`fake-real-v3-sigmoid`) provides well-calibrated probabilities (`ECE = 0.0181`) powering validation-selected abstention (`conf < 0.55` at `99.06%` `cal_val` coverage) alongside exact averaged linear fold coefficients (`ml/explain.py`).

---

## Chapter 8: Testing and Validation

All tests below were executed cleanly on **2026-12-03** on Windows 11 after final code & reliability edits (pinned `scipy==1.17.1` verified in clean isolated venv via `pip check`):

| Verification Suite | Scope & Command | Outcome |
|---|---|---|
| **Backend, API Migration & ML Tests** | `.\.venv\Scripts\python.exe -m pytest -v` | **49 passed, 0 failed** (`25.41s`; API health/422/503, SQLite separate headline/content & `details_json` migration, 3-way calibration/leakage, `v1.0` branding, sample loader, swap stress, kappa) |
| **Frontend JS Unit & Nav Tests** | `npm.cmd --prefix frontend run test` (`node --test tests/*.test.mjs`) | **7 passed, 0 failed** (`93.76ms`; `formatConfidencePct` `99.9%` cap & `<Link>` SPA navigation) |
| **Live Full-Stack Integration** | `.\.venv\Scripts\python.exe -u scripts\run_integration_tests.py` | **45 passed, 0 failed** (`14` `no-model` + `31` `real-model` checks across isolated Uvicorn `:18000` & Vite `:15173` via `--bypass-lock`) |
| **Frontend Linter** | `npm.cmd --prefix frontend run lint` (`oxlint`) | **0 errors, 0 warnings** (`24` files, `104` rules, `55ms`) |
| **Frontend Production Build** | `npm.cmd --prefix frontend run build` (`vite build`) | **Passed** in `459ms` (code-split via `React.lazy`: `308.88 kB` main chunk, `369.24 kB` async Dashboard; **0 chunk warnings**) |
| **Browser UI E2E (Pre-Finalization `v1.0`)** | Playwright Chromium (desktop `1366x900` & mobile `390x844`) | **44 passed, 0 failed**, `0` JS errors *(ran cleanly on `v1.0` prior to finalization; **101/101** post-finalization local checks pass)* |

---

## Chapter 9: Conclusion and Future Work

### 9.1 Project Summary and Achieved Objectives
**Bangla NewsGuard v1.0** successfully translates Bangla misinformation research into an explainable, calibrated, local-first web application. All Title Phase commitments (O1–O6), ML reliability upgrades, and FYDP finalization improvements were completed and verified: canonical SHA-256 dataset auditing, consistent Bangla preprocessing, zero-leakage 3-way Platt Sigmoid production calibration (`fake-real-v3-sigmoid`), paired Module B (`Within-Fake 94.99%` / `BalAcc 96.28%`) with 3-way non-overwriting triage (`96.5%` on `200` swapped Real / `100.0%` on `50` stress at `2.0%` false alarm), `6` explicit `prediction_status` enums, lossless separate SQLite `headline`/`content` + `details_json` persistence, consistent `99.9%` confidence display formatting, human annotation + Cohen's Kappa workflow (`ml/annotation_workflow.py`), and **101/101** passing post-finalization local QA checks.

### 9.2 Honest Limitations & Strict §15 Classification (Full Matrix in `docs/PROJECT_LIMITATIONS.md`)
1. **Unseen-Publisher Generalization Gap (`DATASET-INTRINSIC` / `NEEDS NEW HUMAN-LABELLED DATA`):** `95.24%` calibrated (`95.11%` raw) random accuracy drops to `29.17%` (`49.57%` balanced accuracy) on canonical source-grouped holdout and **`50.51%` Pooled OOF** on nested `StratifiedGroupKFold(5)` (`22`-domain `LOGO` OOF `50.01%`) because `22` canonical domains split cleanly by class (`Cramér's V = 0.9862`, `Facebook Page` `1,432` + `Earki.com` `527` = `97.95%` of fake articles; `LOGO Facebook Page 2.31%`, `Earki.com 0.19%`).
2. **Relation–Label & Earki.com Confounding (`MITIGATED` / `DATASET-INTRINSIC`):** `Earki.com` accounts for `527 / 536` (`98.32%`) of all `Unrelated` records (`within_fake_domain_grouped 2.23%`). Paired `relation-paired-v2` + Bangla stemming achieves `96.28%` `BalAcc` within `Fake` rows alone, while non-overwriting 3-way triage & `possible_mismatch_warning` flags `96.5%` of `200` isolated swapped Real pairs (`100.0%` of `50` stress pairs) at `2.0%` false alarm.
3. **Length Disparity (`MITIGATED`):** Retaining full article text avoids truncation collapse (`72.98%` Long-Fake time error), `Word+Char+LSA(64)` cuts temporal Long-Fake misses to `14.14%`, and UI/API emit non-overwriting `Short input` caution below `25` words.
4. **Corpus Size & Time Anomaly (`FIXED` Logging & Exclusion / `DATASET-INTRINSIC` Scale):** `4,000` articles (`3,987` deduplicated) with one future-dated (`Article ID 1417`, `Samakal News`, `2026-12-18`) record preserved raw and cleanly excluded from `time_based` (`87.42% -> 87.41%`).
5. **Non-Fact-Checking Scope & CPU Constraints (`OUTSIDE SCOPE` / `FIXED` UI Hygiene):** Linear TF-IDF classifiers detect statistical text patterns rather than verifying external factual truth; frontend bundle splitting (`React.lazy`, `308.88 kB` main chunk in `459ms`), `0` oxlint warnings (`24` files), and `7` unit/navigation tests pass cleanly.

### 9.3 Future Work
1. Curate a balanced, multi-publisher external test set where both authentic and fake articles originate from overlapping domains.
2. Benchmark BanglaBERT / XLM-RoBERTa under the exact same canonical grouped, `GroupKFold`, LOGO, and length-controlled protocols.
3. Evaluate cross-publisher calibration stability and adversarial domain-invariance regularization.

---

## References and Appendices

### Verified Academic References & Dataset Attribution
1. Hossain, M. Z., Rahman, M. A., Islam, M. S., & Kar, S. (2020). *BanFakeNews: A Dataset for Detecting Fake News in Bangla.* Proceedings of LREC 2020, pp. 2862–2871. ACL Anthology: `2020.lrec-1.349`. https://aclanthology.org/2020.lrec-1.349/
2. Shibu, H. M., Datta, S., Miah, M. S., Sami, N., Chowdhury, M. S., & Islam, M. S. (2025). *From Scarcity to Capability: Empowering Fake News Detection in Low-Resource Languages with LLMs.* Proceedings of IndoNLP 2025, pp. 100–107. ACL Anthology: `2025.indonlp-1.12`. https://aclanthology.org/2025.indonlp-1.12/
3. Akther, A., Alam, K. M., & Debnath, R. (2025). *Automatic detection of manipulated Bangla news: A new knowledge-driven approach.* Natural Language Processing Journal, Article 100155.
4. Rinky, S. R., Tusher, M. M. R., Rahman, M. M., Porag, P. A., Islam, J., & Miah, A. S. M. (2025). *Bengali Fake News Detection: A Multi-Layered LSTM Ensemble Approach.* Proceedings of QPAIN 2025, pp. 1–6. IEEE. DOI: `10.1109/QPAIN66474.2025.11171927`
5. Ribeiro, M. T., Singh, S., & Guestrin, C. (2016). *"Why Should I Trust You?": Explaining the Predictions of Any Classifier.* Proceedings of ACM SIGKDD 2016. DOI: `10.1145/2939672.2939778`
6. Pedregosa, F., Varoquaux, G., Gramfort, A., Michel, V., Thirion, B., Grisel, O., et al. (2011). *Scikit-learn: Machine Learning in Python.* JMLR, 12, 2825–2830.
7. Maliha, S., Hossain, M. S., & Anwar, M. M. *BanglaFakeNews2025 (Version 3).* Mendeley Data. DOI: `10.17632/c6hf7g5f3t.3` (CC BY 4.0). https://data.mendeley.com/datasets/c6hf7g5f3t/3

### Appendix A — Quick Reproduction & Run Commands (Windows 11 PowerShell)
```powershell
cd "C:\Users\RaFi\Downloads\banglanewsguard (1)"
.\.venv\Scripts\python.exe -m ml.audit_dataset
.\.venv\Scripts\python.exe -u -m ml.experiments
.\.venv\Scripts\python.exe -m ml.generate_charts
.\.venv\Scripts\python.exe -m pytest -v
npm.cmd --prefix frontend run test
.\.venv\Scripts\python.exe -u scripts\run_integration_tests.py
```
- **Start App:** Double-click `start.bat`, or run `scripts\run-backend.ps1` + `scripts\run-frontend.ps1`.
- **URLs:** Web App `http://127.0.0.1:5173` | OpenAPI Docs `http://127.0.0.1:8000/docs`.

### Appendix B — Complete Supporting Documentation Index
- `docs/DATASET_AUDIT.md`, `backend/ml/reports/dataset_audit.json`, `backend/ml/reports/dataset_statistics.csv`
- `docs/REPOSITORY_AUDIT.md`, `docs/INSTALLATION_GUIDE.md`, `docs/USER_MANUAL.md`, `docs/API_DOCUMENTATION.md`, `docs/DEPLOYMENT_GUIDE.md`, `docs/TROUBLESHOOTING.md`
- `docs/UPGRADE_AUDIT.md`, `docs/ML_METHODOLOGY.md`, `docs/MODEL_EVALUATION.md`, `docs/DATASET_LIMITATIONS.md`, `docs/TEST-REPORT.md`
- `docs/final-defense/FINAL_DEFENSE_QA.md`, `docs/final-defense/PROJECT_EXPLANATION_IN_BANGLA.md`
- `docs/final-defense/presentation/` (Outline, Slide Content, Speaker Notes, Demo Script, Checklist, `.pptx` & `.pdf`)

---

**BanglaNewsGuard v1.0** · A Machine Learning-Based Bangla Fake News Detection System  
Designed & Developed by **Md. Rafiul Karim** · © 2026 Md. Rafiul Karim. All rights reserved.  
*AI Prediction Disclaimer:* BanglaNewsGuard provides machine-learning-based predictions and analytical insights. These predictions do not independently verify the factual truth of a news article. Users should consult reliable sources before making important decisions based on news content.  
*Dataset Attribution:* `BanglaFakeNews2025 v3`, Source: Mendeley Data, DOI: `10.17632/c6hf7g5f3t.3`, License: `CC BY 4.0`.
