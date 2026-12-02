# FYDP (Title Phase) Evaluation Report — Bangla NewsGuard

**University:** Daffodil International University (DIU)  
**Department:** Department of Computer Science and Engineering  
**Reporting Period:** Fall 2026  

| Field | Detail |
|---|---|
| I. Project Title | Bangla NewsGuard: Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection |
| II. Group Members | ID: 241-15-442 — Name: Md. Rafiul Karim (Individual Project) |
| III. Supervisor | Nazia Nuzhat, Lecturer, Dept. of CSE |
| IV. Co-Supervisor | Chayti Saha, Lecturer, Dept. of CSE |
| V. Submission Date | 08-12-2026 |

## CO Description and Corresponding PO for Title Defense Phase

| CO | CO Descriptions | PO |
|---|---|---|
| CO1 | Integrate recently gained and previously acquired knowledge to identify a real-life complex engineering problem for the “Bangla NewsGuard: Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection” project. | PO1 |
| CO2 | Analyze different aspects of the goals in designing an engineering problem solution for the “Bangla NewsGuard: Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection” project. | PO2 |
| CO3 | Explore diverse problem domains through a literature review, delineate the issues, and establish the goals for the FYDP. | PO4 |

## 1. Introduction

Bangla is spoken by more than 200 million people, and digital news portals, Facebook pages, and messaging platforms have become primary news channels across Bangladesh. In this fast-sharing ecosystem, fabricated articles, satirical posts presented as fact, altered reports, and sensational clickbait headlines often reach readers before independent fact-checkers can respond, creating real social harm across public health, civic discourse, politics, and everyday decision-making. While automated fake-news detection is widely studied for English, Bangla remains a low-resource language where most existing academic studies deliver offline benchmark models rather than usable, transparent software. Moreover, many readers judge stories solely by their headlines without noticing when a headline contradicts or exaggerates the underlying article body. Ordinary Bangla readers, educators, and journalists therefore need an accessible, CPU-friendly screening tool that flags suspicious textual patterns without pretending to serve as an automated arbiter of absolute truth. This project proposes Bangla NewsGuard, a local-first, explainable web application that jointly classifies Bangla news articles as fake-like or real-like, checks headline–content consistency, highlights model-influential Bangla words, and issues calibrated uncertainty warnings.

## 2. Background Study

Automated Bangla fake-news research has progressed significantly since the release of BanFakeNews by Hossain et al. (2020) at LREC 2020, which introduced approximately 50,000 annotated Bangla news articles collected from 22 popular mainstream portals and fact-checking sources alongside linguistic-feature classifiers. Although BanFakeNews established supervised Bangla misinformation detection as a tractable NLP problem, nearly 97% of its articles belonged to the authentic class. On such heavily imbalanced corpora, accuracy alone flatters majority-class predictors while masking poor recall on fake items, and BanFakeNews provided neither headline–content consistency labels nor user-facing explanations.

To improve dataset scale and evaluation rigor, Shibu et al. (2025) introduced BanFakeNews-2.0 at IndoNLP 2025, expanding coverage to 60,000 articles (47,000 authentic and 13,000 fake across 13 categories, including 11,700 newly curated and validated fake articles) alongside a manually curated independent test set of 1,000 articles (460 fake and 540 authentic). Their benchmarks reported F1 scores of 87% for fine-tuned BERT models and 89% for QLoRA-adapted large language models. Complementing large-scale benchmarks, Akther, Alam, and Debnath (2025) investigated manipulated Bangla news—authentic articles subtly altered to mislead—using a knowledge-driven approach on a balanced corpus, demonstrating that surface writing style alone often misses targeted semantic distortion. Similarly, Rinky et al. (2025) developed a multi-layered LSTM ensemble trained on 11,839 curated Bangla articles (6,000 authentic and 5,839 fake) with weighted prediction merging, reporting 82.43% accuracy on their project page. Despite strong academic insights, these studies focus on offline benchmark pipelines requiring GPU or deep-learning compute and deliver black-box verdicts without per-article explanations or headline–content checks.

In Explainable AI (XAI), Ribeiro, Singh, and Guestrin (2016) introduced LIME to explain individual predictions by fitting local interpretable surrogates, enabling non-experts to assess model reliability. However, LIME relies on random word-removal perturbation, which can distort Bangla inflectional morphology and yield unstable explanations across runs. By contrast, linear models built with TF-IDF and Logistic Regression in scikit-learn (Pedregosa et al., 2011) produce deterministic, faithful token attributions directly from learned feature weights while executing effortlessly on standard CPU hardware (8 GB RAM) without GPU acceleration.

Within this landscape, the BanglaFakeNews2025 Version 3 dataset (Maliha, Hossain, and Anwar; Mendeley Data, DOI: 10.17632/c6hf7g5f3t.3, CC BY 4.0) offers a balanced corpus of 4,000 Bangla articles (2,000 Real and 2,000 Fake; 2021–2025) uniquely annotated with explicit headline–content Relation labels (3,464 Related and 536 Unrelated) and fake-news F-Type tags (1,418 Fabricated, 524 Satire, 30 Altered, and 28 Clickbaits). Meanwhile, manual fact-checking outlets such as Rumor Scanner and FactWatch provide crucial public verification but cannot review the vast daily stream of social-media posts in real time. Preliminary dataset auditing also reveals structural pitfalls—including domain-label confounding across publishers, a sharp median length disparity (250 words for real vs. 53 for fake articles), 13 normalized duplicates, raw category formatting noise (24 raw strings for 12 categories), per-file restarting Article IDs, one outlier record dated December 2026, and all 536 Unrelated rows occurring inside the fake subset—strongly motivating an audited, leak-free, dual-module explainable web system.

## 3. Problem Statement

Bangla-speaking readers, students, and journalists currently lack a lightweight, locally runnable, and transparent software tool that can evaluate a Bangla news headline together with its article body and explain its assessment clearly. Misinformation on Bangla social media operates through two distinct mechanisms: (1) fabricated, satirical, or manipulated article bodies, and (2) misleading or clickbait headlines that misrepresent an underlying story. Preliminary audit of the BanglaFakeNews2025 v3 corpus confirms that 536 out of 4,000 headlines (13.4%) are explicitly labeled Unrelated to their article content, proving that headline–content mismatch is a substantial problem rather than a rare edge case.

Existing Bangla fake-news models focus on offline benchmark scores using GPU-heavy deep architectures, do not check headline–content consistency separately, ignore dataset artifacts such as duplicates or publisher confounding, and output opaque binary labels without explanation or uncertainty alerts. Without explainability and honest uncertainty communication, users either blindly trust brittle predictions or distrust automated tools altogether. A grounded, CPU-friendly engineering solution is therefore needed to bridge research methods and practical, responsible screening software.

## 4. Preliminary Novelty Statement

As an undergraduate software development project, Bangla NewsGuard does not claim to invent a new foundation language model or replace human fact-checking. Instead, its preliminary novelty lies in the cohesive integration of five engineering and research practices into one reproducible, local-first Bangla web platform: (1) dual independent classification combining Fake/Real screening (comparing a Content-Only baseline, a Headline+Content production candidate, and Linear SVM) with a dedicated Headline–Content Consistency classifier trained strictly on explicit Relation labels; (2) deterministic, morphology-safe word-level explainability computed directly from TF-IDF × Logistic Regression coefficients rather than unstable perturbation sampling; (3) explicit confidence and out-of-vocabulary uncertainty alerts paired with clear non-verification disclaimers; (4) strict leakage control through SHA-256 dataset auditing, metadata exclusion, and duplicate-group separation; and (5) honest multi-split evaluation reporting random stratified, source-grouped, and time-based generalization side by side.

## 5. Research Questions

*How effectively can a lightweight, CPU-only machine learning system jointly classify Bangla fake-news articles and headline–content mismatch on an audited dataset while providing faithful word-level explanations, calibrated uncertainty warnings, and transparent generalization diagnostics across unseen publishers and publication periods?*

## 6. Objectives

- O1 — Dataset Governance & Audit: Perform a verifiable audit of BanglaFakeNews2025 v3 (SHA-256 hashes, record reconciliation, missing values, normalized duplicates, Relation/F-Type coverage, and length/date/category anomalies) while preserving raw files.
- O2 — Consistent Bangla Text Pipeline: Build a shared Unicode-preserving preprocessing and text-combination pipeline (retaining Bangla script, digits, dates, and negations) used identically during training and serving while excluding metadata fields.
- O3 — Dual-Module ML Modeling & Multi-Split Evaluation: Train and compare Content-Only LogReg, Headline+Content LogReg, and Linear SVM for Fake/Real classification (Module A), plus a dedicated Related/Unrelated model (Module B) across random stratified, source-grouped, and time-based splits.
- O4 — Explainability & Uncertainty Caution: Implement deterministic coefficient-based token explanations (Module C) and validation-informed low-confidence and out-of-distribution alerts (Module D) without fabricating predictions.
- O5 — Full-Stack Web Application: Build a responsive, Bangla-first (with English toggle) React web frontend backed by a FastAPI REST API and local SQLite analysis history.
- O6 — Verification & Defense Readiness: Validate the end-to-end system via automated pytest unit tests, API integration tests, frontend lint/build checks, reproducible charts, and complete academic defense documentation.

## 7. Expected Outcome

- Verified Dataset Audit & Reproducible Charts: Complete audit reports (DATASET_AUDIT.md, dataset_audit.json, dataset_statistics.csv) and visual evaluation figures documenting class distributions, confusion matrices, and cross-split comparisons.
- Evaluated Dual-Module Models: Serialized scikit-learn artifacts for Module A (Fake/Real content-only baseline, headline+content production model, Linear SVM comparison) and Module B (Headline–Content consistency) with transparent macro-F1, precision, recall, and calibration metrics.
- Working Local Web System: A locally executable application (runs on Intel Core i5 / 8 GB RAM / Windows 11 without GPU or paid APIs) offering instant dual-verdict analysis, influential Bangla word chips, uncertainty banners, clearable history, and live API docs.
- Academic & Practical Contribution: A reproducible, honestly bounded screening assistant that demonstrates why publisher confounding and Relation–Label correlation must be reported openly in Bangla misinformation research.

## 8. Scope of Work

In-Scope Boundaries: Bangla NewsGuard processes Bangla-language news headlines (up to 500 characters) and article bodies (up to 20,000 characters) through a local monolithic architecture (FastAPI backend + React frontend + SQLite database). Training uses solely the original Bangla Excel files from BanglaFakeNews2025 Version 3; English translations are strictly excluded from production Bangla models. Metadata attributes (Domain, Source, F-Type, Relation, and Article ID) never enter the predictive feature vector and are used strictly for dataset auditing and grouped evaluation.

Out-of-Scope & Limitations: The system performs pattern-based text screening, NOT independent real-world fact verification or automated truth proving—no result ever claims 'VERIFIED TRUE' or 'PROVEN FAKE'. GPU-dependent transformers (such as BanglaBERT), multimodal image/video analysis, user authentication, live web scraping, and external paid LLM APIs are excluded from the runtime architecture. Key known dataset limitations—specifically the modest 4,000-article size, publisher/domain confounding affecting unseen-source generalization, real-vs-fake length disparity (median 250 vs. 53 words), and all 536 Unrelated rows occurring inside the fake class—will be measured, visualized, and explicitly disclosed on the application interface and in the Final Project Report.

## 9. References

- [1] Hossain, M. Z., Rahman, M. A., Islam, M. S., & Kar, S. (2020). BanFakeNews: A Dataset for Detecting Fake News in Bangla. Proceedings of the 12th Language Resources and Evaluation Conference (LREC 2020), pp. 2862–2871. ACL Anthology: 2020.lrec-1.349. https://aclanthology.org/2020.lrec-1.349/
- [2] Shibu, H. M., Datta, S., Miah, M. S., Sami, N., Chowdhury, M. S., & Islam, M. S. (2025). From Scarcity to Capability: Empowering Fake News Detection in Low-Resource Languages with LLMs. Proceedings of IndoNLP 2025, pp. 100–107. ACL Anthology: 2025.indonlp-1.12. https://aclanthology.org/2025.indonlp-1.12/
- [3] Akther, A., Alam, K. M., & Debnath, R. (2025). Automatic detection of manipulated Bangla news: A new knowledge-driven approach. Natural Language Processing Journal, Article 100155.
- [4] Rinky, S. R., Tusher, M. M. R., Rahman, M. M., Porag, P. A., Islam, J., & Miah, A. S. M. (2025). Bengali Fake News Detection: A Multi-Layered LSTM Ensemble Approach. Proceedings of QPAIN 2025, pp. 1–6. IEEE. DOI: 10.1109/QPAIN66474.2025.11171927
- [5] Ribeiro, M. T., Singh, S., & Guestrin, C. (2016). "Why Should I Trust You?": Explaining the Predictions of Any Classifier. Proceedings of ACM SIGKDD 2016. DOI: 10.1145/2939672.2939778
- [6] Pedregosa, F., Varoquaux, G., Gramfort, A., Michel, V., Thirion, B., Grisel, O., et al. (2011). Scikit-learn: Machine Learning in Python. Journal of Machine Learning Research, 12, 2825–2830. https://jmlr.org/papers/volume12/pedregosa11a/pedregosa11a.pdf
- [7] Maliha, S., Hossain, M. S., & Anwar, M. M. BanglaFakeNews2025 (Version 3). Mendeley Data. DOI: 10.17632/c6hf7g5f3t.3 (CC BY 4.0). https://data.mendeley.com/datasets/c6hf7g5f3t/3
