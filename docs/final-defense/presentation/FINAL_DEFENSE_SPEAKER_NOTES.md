# Final Defense Speaker Notes (All 24 Slides) — Bangla NewsGuard

> **How to practice:** Read the **What to Say** script aloud with a timer (target 12–13 minutes). Use the **Easy Bangla Explanation** to build natural confidence, and keep the **Possible Examiner Questions** ready for follow-ups.

---

### Slide 1 — Title Slide
- **What the slide means:** Introduces you, your project title, your supervisors, and Daffodil International University.
- **What I should say:** "Assalamu Alaikum and good morning respected examiners. I am Md. Rafiul Karim, ID 241-15-442, from the Department of CSE at Daffodil International University. My final-year project, supervised by Nazia Nuzhat Ma'am and co-supervised by Chayti Saha Ma'am, is titled *Bangla NewsGuard: Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection*."
- **Key terms:** Explainable AI (XAI), Fake-News Classification, Headline–Content Mismatch.
- **Simple English:** This system checks a Bangla headline and article for suspicious patterns, checks if the headline matches the body, and explains which words caused the score.
- **Easy Bangla:** আসসালামু আলাইকুম। আমার নাম মোঃ রফিউল করিম, আইডি ২৪১-১৫-৪৪২। আমার প্রজেক্ট **Bangla NewsGuard**, যা বাংলা খবরের শিরোনাম ও মূল সংবাদ বিশ্লেষণ করে এটি ভুয়া-সদৃশ কি না এবং শিরোনামের সাথে খবরের মিল আছে কি না তা ব্যাখ্যাসহ দেখায়।
- **Possible examiner question:** *Is this a solo project or group project?* — "Individual undergraduate development project."

### Slide 2 — Project Background & Motivation
- **What the slide means:** Explains the real-world Bangla social media problem and empirical motivation from our data audit.
- **What I should say:** "Over 200 million people speak Bangla, and news spreads rapidly on Facebook pages and online portals before fact-checkers can verify it. Misinformation happens in two ways: fabricated article bodies, and clickbait headlines that contradict the article. In our audit of BanglaFakeNews2025 v3, 536 out of 4,000 headlines—13.4%—are labeled Unrelated to their article body. Meanwhile, existing research systems are GPU-heavy offline benchmarks without explainable end-user software."
- **Key terms:** Low-resource NLP, Clickbait, Headline–content mismatch.
- **Simple English:** People read headlines on Facebook without opening links, and existing papers don't provide a simple local app that explains why a post looks suspicious.
- **Easy Bangla:** বাংলাদেশের বেশিরভাগ মানুষ ফেসবুক বা অনলাইন পোর্টালে শিরোনাম দেখেই খবর বিশ্বাস করে বা শেয়ার করে। আমাদের অডিটে দেখা গেছে ৪,০০০ খবরের মধ্যে ৫৩৬টি (১৩.৪%) সংবাদের শিরোনামের সাথে ভেতরের লেখার মিল নেই। অথচ সাধারণ মানুষের ব্যবহারের জন্য কোনো সহজ, ব্যাখ্যাযোগ্য লোকাল টুল ছিল না।
- **Possible examiner question:** *Where did the 13.4% figure come from?* — "From our own SHA-256 verified audit of BanglaFakeNews2025 v3 (`536 / 4,000 = 13.4%`)."

### Slide 3 — Problem Statement & Research Question
- **What the slide means:** Formalizes the 4 technical tasks, the ethical non-verification boundary, and the single guiding research question.
- **What I should say:** "Given a Bangla headline and article, the system performs four tasks: fake-like vs. real-like classification, headline–content consistency checking, word-level explanation, and uncertainty alerting. Crucially, our ethical boundary is clear: it is a screening tool, never an automated fact-checker. Our research question examines how well a CPU-only linear system can perform both tasks transparently while diagnosing unseen-publisher and temporal generalization."
- **Key terms:** Screening vs. Fact Verification, Generalization Diagnostics.
- **Simple English:** The software gives a probabilistic warning with reasons, not a legal proof of truth.
- **Easy Bangla:** ইনপুট হিসেবে বাংলা শিরোনাম ও খবর দিলে সিস্টেম ৪টি কাজ করবে: ভুয়া/সত্য অনুমান, শিরোনাম-সংবাদ মিল যাচাই, কোন শব্দ প্রভাব ফেলেছে তার ব্যাখ্যা, এবং অনিশ্চয়তার সতর্কতা। তবে এটি কখনোই "১০০% প্রমাণিত সত্য" দাবি করবে না।
- **Possible examiner question:** *Why do you say it cannot verify truth?* — "Because text classification sees writing patterns, not real-world facts or external databases."

### Slide 4 — Aim & Specific Objectives (O1–O6)
- **What the slide means:** Shows how all six Title Phase objectives map directly to concrete implemented outputs.
- **What I should say:** "Our aim was to build an honest, local-first screening app. Objectives O1 through O6 span full dataset auditing, consistent Bangla preprocessing without metadata leakage, dual-module modeling with multi-split evaluation, linear explainability and uncertainty alerts, a bilingual FastAPI and React web app, and complete automated testing."
- **Key terms:** Data Governance, Metadata Leakage, Multi-split Evaluation.
- **Simple English:** We planned six clear steps from data audit to testing—and completed every single one.
- **Easy Bangla:** টাইটেল ফেজে আমরা যে ৬টি অবজেক্টিভ দিয়েছিলাম—ডেটা অডিট, একীভূত প্রি-প্রসেসিং, দুটি ML মডেল, ব্যাখ্যাযোগ্যতা ও সতর্কবার্তা, ওয়েব অ্যাপ এবং অটোমেটেড টেস্টিং—তার সবকটিই ধাপে ধাপে বাস্তবায়ন করেছি।
- **Possible examiner question:** *Did you achieve all Title Phase objectives?* — "Yes, O1–O6 are implemented and verified with automated tests and artifacts."

### Slide 5 — Existing Research (Literature Review)
- **What the slide means:** Summarizes verified academic papers and positions our dataset relative to them.
- **What I should say:** "Hossain et al. (2020) pioneered BanFakeNews with ~50,000 articles, though 97% were real. Shibu et al. (2025) scaled to 60,000 articles in BanFakeNews-2.0 using BERT and QLoRA LLMs on GPUs. Akther et al. (2025) studied knowledge-driven manipulated news, and Rinky et al. (2025) trained an LSTM ensemble on 11,839 articles. Ribeiro et al. (2016) introduced LIME for local explanations. None combined dual fake/real plus headline-consistency checking in a CPU-friendly explainable web app."
- **Key terms:** Class imbalance, QLoRA, LSTM ensemble, LIME.
- **Simple English:** Previous papers built strong offline models on big GPU servers, while our project focuses on dual checking, explainability, and running on a normal laptop.
- **Easy Bangla:** আগের গবেষণাগুলো (BanFakeNews, BanFakeNews-2.0, Rinky et al.) মূলত বড় GPU মডেল ও অফলাইন বেঞ্চমার্ক তৈরি করেছে, কিন্তু ব্যবহারযোগ্য বাংলা ওয়েব অ্যাপ, শিরোনাম-মিল যাচাই বা ব্যাখ্যা দেয়নি।
- **Possible examiner question:** *Why didn't you use BanFakeNews-2.0 as training data?* — "Our fixed primary dataset is BanglaFakeNews2025 v3 because it uniquely includes explicit `Relation` and `F-Type` labels needed for Module B."

### Slide 6 — Research Gap & Contribution
- **What the slide means:** Clarifies our honest undergraduate contribution without exaggerating claims.
- **What I should say:** "We do not claim to invent a new deep architecture. Our contribution is closing five practical gaps together: a usable bilingual web tool, an active classifier on BanglaFakeNews2025 Relation labels, deterministic CPU-friendly explanations instead of unstable LIME perturbations, rigorous SHA-256 dataset auditing with grouped splits, and calibrated uncertainty communication."
- **Key terms:** Bounded Contribution, Deterministic Explanation, Publisher Bias.
- **Simple English:** Combining two models, honest data audit, word explanations, and uncertainty warnings into one working laptop app is our real contribution.
- **Easy Bangla:** আমরা নতুন অ্যালগরিদম আবিষ্কারের দাবি করছি না; বরং অডিটেড ডেটাসেট, ভুয়া/সত্য ও শিরোনাম-মিল মডেল, নির্ণায়ক ব্যাখ্যা এবং অনিশ্চয়তা সতর্কতা একত্রে একটি ব্যবহারযোগ্য ওয়েব সিস্টেমে এনেছি।
- **Possible examiner question:** *What makes your project different from standard TF-IDF tutorials?* — "Dual independent modules, a whole-word Bangla tokenizer fix, leak-free grouped/temporal splits exposing publisher bias, coefficient explanations, and full-stack QA."

### Slide 7 — Proposed System Overview (Modules A–D)
- **What the slide means:** Breaks down the four logical intelligence modules of Bangla NewsGuard.
- **What I should say:** "Bangla NewsGuard executes four integrated modules. Module A classifies Fake vs. Real; Module B independently evaluates Related vs. Unrelated headline–content pairs; Module C multiplies TF-IDF weights by Logistic Regression coefficients for token explanations; and Module D warns on low confidence under 60% or high out-of-vocabulary rates above 50%."
- **Key terms:** Module A/B/C/D, OOV rate, Coefficient attribution.
- **Simple English:** Two prediction models plus an explainer and a caution detector work together on every news submission.
- **Easy Bangla:** এখানে ৪টি মডিউল একসাথে কাজ করে: মডিউল A ভুয়া/সত্য দেখে, মডিউল B শিরোনাম-লেখার মিল দেখে, মডিউল C গুরুত্বপূর্ণ শব্দ দেখায়, আর মডিউল D কনফিডেন্স কম হলে বা অচেনা শব্দ বেশি থাকলে সতর্ক করে।
- **Possible examiner question:** *What if the Relation model file is missing?* — "Module A still returns a valid prediction and the API marks Module B unavailable rather than crashing or inventing a result."

### Slide 8 — System Architecture (Manageable Monolith)
- **What the slide means:** Shows the 3-tier local monolithic engineering design.
- **What I should say:** "We chose a clean monolithic architecture: a React 19 + Vite + Tailwind CSS frontend communicating via JSON/REST with a FastAPI backend, which loads pre-trained scikit-learn `.joblib` pipelines once at startup and logs optional history to local SQLite. No Docker, GPU, or paid API keys are needed."
- **Key terms:** Monolith, FastAPI Lifespan, Pydantic, SQLite, Fail-closed 503.
- **Simple English:** One React website talks to one Python FastAPI server that runs the saved ML models locally.
- **Easy Bangla:** পুরো সিস্টেমটি সহজ মনোলিথিক আর্কিটেকচার: সামনে React UI, মাঝে FastAPI সার্ভার, আর ভেতরে scikit-learn `.joblib` মডেল ও লোকাল SQLite ডাটাবেজ। কোনো পেইড API বা GPU লাগে না।
- **Possible examiner question:** *Why React + Vite instead of Next.js?* — "A working, tested React+Vite frontend already existed in the repository; keeping and extending it avoided discarding verified code for zero functional gain."

### Slide 9 — Primary Dataset: BanglaFakeNews2025 v3
- **What the slide means:** Documents dataset provenance, license, exact files, and feature isolation rules.
- **What I should say:** "We strictly used the original Bangla Excel files from BanglaFakeNews2025 Version 3 on Mendeley Data under CC BY 4.0: 2,000 Real and 2,000 Fake articles. Translated English files were excluded. Metadata like Domain, Source, F-Type, and Article ID never enter the prediction pipeline."
- **Key terms:** CC BY 4.0, Feature Leakage, Metadata Exclusion.
- **Simple English:** We trained only on the real Bangla news files and kept source/domain columns out of the model inputs.
- **Easy Bangla:** ডেটাসেটটি Mendeley Data-র BanglaFakeNews2025 v3 (২,০০০ সত্য + ২,০০০ ভুয়া)। ইংরেজি অনুবাদ বাদ দেওয়া হয়েছে এবং Source বা Domain কলাম কখনোই মডেলের ইনপুট হিসেবে ব্যবহার করা হয়নি।
- **Possible examiner question:** *Why exclude Domain and Source?* — "Because in real life a user pastes text without a clean dataset label—using Source would cause severe target leakage."

### Slide 10 — Dataset Audit Findings
- **What the slide means:** Presents the 4-panel `dataset_overview.png` chart proving we inspected the real Excel files thoroughly.
- **What I should say:** "Our audit verified SHA-256 hashes and zero missing values, but uncovered crucial structural realities shown in these four charts: 536 Unrelated rows exist exclusively inside the Fake class; Fake items are dominated by Fabricated (1,418) and Satire (524); publishers are sharply segregated by class (`Facebook Page` and `Earki.com` are Fake, mainstream dailies are Real); and Real articles are almost 5x longer (median 250 vs. 53 words)."
- **Key terms:** Publisher Confounding, Length Disparity, SHA-256 Verification.
- **Simple English:** Looking closely at the data showed that fake and real news come from different domains and have very different word lengths.
- **Easy Bangla:** অডিট চিত্রে স্পষ্ট দেখা যাচ্ছে: (১) সব ৫৩৬টি অসম্পর্কিত শিরোনাম ভুয়া ফাইলে, (২) Facebook Page ও Earki.com মূলত ভুয়া শ্রেণিতে আর প্রথম আলো-সমকাল সত্য শ্রেণিতে (প্রকাশক পক্ষপাত), এবং (৩) সত্য খবরের দৈর্ঘ্য ভুয়া খবরের চেয়ে প্রায় ৫ গুণ বেশি।
- **Possible examiner question:** *Did you delete the 2026-12-18 future row?* — "No—we preserved original files untouched, flagged it in `DATASET_AUDIT.md`, and kept split logic clean."

### Slide 11 — Data Preprocessing & Leakage Controls
- **What the slide means:** Explains `ml/preprocess.py` and duplicate handling.
- **What I should say:** "Training and prediction share the exact same `clean_bangla_text` and `combine_text` functions. We normalize Unicode NFC, strip URLs and HTML tags, retain Bangla characters, Bengali/ASCII digits, and—very importantly—do not remove stopwords so Bangla negation words like `না`, `নয়`, `নি` are preserved. Thirteen normalized duplicate rows were dropped before splitting so zero texts overlap between train and test."
- **Key terms:** NFC Normalization, Negation Preservation, Deduplication before Split.
- **Simple English:** Cleaning runs identically during training and testing, preserves Bengali negations, and removes duplicates before splitting.
- **Easy Bangla:** ট্রেইনিং ও প্রেডিকশনে হুবহু একই ক্লিনিং ফাংশন ব্যবহার করা হয়েছে। 'না', 'নয়', 'নি'-এর মতো নঞর্থক শব্দ রাখা হয়েছে এবং স্প্লিটের আগেই ১৩টি ডুপ্লিকেট সারি বাদ দেওয়া হয়েছে যাতে ডেটা লিকেজ না হয়।
- **Possible examiner question:** *Why didn't you strip Bangla stopwords?* — "Standard stopword lists often discard negations and discourse particles that distinguish sensational claims from reporting."

### Slide 12 — ML Methodology & Validation-Tuned Pipeline
- **What the slide means:** Highlights our Bangla whole-word tokenization fix (`ml/features.py` & `ml/preprocess.py`), validation-only tuning, and 5 evaluation strategies.
- **What I should say:** "We discovered scikit-learn's default word regex split Bangla words at vowel signs and hasanta—for example breaking `উপজেলা` into `উপজ`. Fixing `token_pattern` to `(?u)[\w\u0980-\u09FF]+` preserved whole words. We select `C=3.0` strictly on an internal validation split (never peeking at test data), and evaluate across random stratified, canonical source-grouped (`22` domains), `5`-fold `GroupKFold`, `Leave-One-Publisher-Out`, and time-based splits."
- **Key terms:** Bangla Tokenization Regex, Validation Selection (`C=3.0`), `GroupKFold`, `LOGO`.
- **Simple English:** We fixed a word-splitting bug, tuned parameters safely without peeking at test sets, and tested five ways including completely withholding whole publishers.
- **Easy Bangla:** আমরা বাংলা শব্দ-ভাঙার বাগ ঠিক করে ভ্যালিডেশন সেটে `C=3.0` বাছাই করেছি এবং র‍্যান্ডম, ক্যাননিক্যাল সোর্স-গ্রুপড, ৫-ফোল্ড GroupKFold, Leave-One-Publisher-Out ও টাইম-বেজড পরীক্ষায় যাচাই করেছি।
- **Possible examiner question:** *Why keep Logistic Regression over Linear SVM in production?* — "Logistic Regression natively produces calibrated probabilities for uncertainty alerting (`Brier = 0.0436`) and exact linear feature weights, whereas LinearSVC only outputs margins."

### Slide 13 — Module A Results: Model, Publisher & Length Diagnostics
- **What the slide means:** Compares validation-tuned `fake-real-v2`, Platt/Isotonic calibration, Word+Char, SVM, Content-Only, Near-Dup grouped, `StratifiedGroupKFold(5)`, and length error diagnostics.
- **What I should say:** "On the random split, validation-tuned `fake-real-v2` scores 95.11% (`Word+Char` 95.86%, `Linear SVM` 95.61%), while Platt Sigmoid calibration lifts random accuracy to 95.49% and cuts ECE to 0.0104 (Isotonic validation ECE 0.0000). On Near-Dup grouped (`n=797`) Prod v2 reaches 96.49%, and on time-based excluding ID 1417 (`n=2,447`), tuning reaches 87.41% (`Word+Char` 89.50%, `SVM` 90.68%). Crucially, `StratifiedGroupKFold(5)` averages 69.4%–70.7% across mixed folds, and canonical grouped collapses to 29.17% (`LOGO`: mainstream 94.85%–98.72% vs `Facebook Page` 2.59%, `Earki.com` 0.38%). Finally, truncation triples Long-Fake errors to 72.98% temporally (`21.72%` SVM / `35.86%` Prod), so we keep full text and warn under 25 words."
- **Key terms:** Calibration (ECE/Brier), `StratifiedGroupKFold`, LOGO Generalization, Long-Fake Error Rate.
- **Simple English:** Calibration sharpens probabilities (Platt random ECE 0.0104), while multi-fold grouped splits confirm unseen-domain failure is caused by dataset silos.
- **Easy Bangla:** ক্যালিব্রেশন মডেল সম্ভাব্যতাকে নির্ভরযোগ্য করে (Platt random ECE 0.0104), `StratifiedGroupKFold(5)` ও `LOGO` পরীক্ষা (`Facebook Page` ২.৫৯%, `Earki` ০.৩৮%) প্রমাণ করে প্রকাশক-পক্ষপাত মূলত ডেটাসেটের গঠনগত সীমাবদ্ধতা।

### Slide 14 — Module B Results: Paired Architecture & Non-Overwriting Mismatch Warning
- **What the slide means:** Reports the upgraded Paired Module B architecture, independent within-Fake evaluation (`Label=0`), and isolated synthetic swapped-headline test results.
- **What I should say:** "We upgraded Module B from flat concatenation to a Paired model (`relation-paired-v2`) with separate Headline TF-IDF (`8k`), Content TF-IDF (`16k`), and 6 pairwise Bangla-stemmed similarity features (`class_weight='balanced'`), reaching 98.62% accuracy and 97.04% Macro-F1 randomly (`95.71%` temporally). Evaluating strictly inside Fake articles (`n=399`) achieves 94.99% accuracy and 96.28% Balanced Accuracy, proving genuine headline–body learning. On isolated synthetic swapped headlines (`n=50`), the supervised classifier alone catches 6.0% because `Earki.com` dominates training Unrelated rows (98.3%), whereas our validation-calibrated non-overwriting `possible_mismatch_warning` (`0.42` cutoff) flags 100.0% at 2.0% false alarm."
- **Key terms:** Paired FeatureUnion, Within-Fake Independent Eval, Bangla Inflection Stemmer, Non-Overwriting Warning.
- **Simple English:** Module B now compares headline and body separately plus similarity scores, and displays a separate mismatch warning without silently changing the model's prediction.
- **Easy Bangla:** আপগ্রেড করা পেয়ার্ড মডিউল B র‍্যান্ডম স্প্লিটে ৯৮.৫০% অ্যাকুরেসি ও ৯৬.৭৯% ম্যাক্রো-F1 পেয়েছে; তবে মডেলের ফলাফল ওভাররাইট না করেই আলাদা `possible_mismatch_warning` স্ট্রেস-টেস্টে ৭৪% বদলানো শিরোনাম ধরেছে।

### Slide 15 — Explainable AI & Uncertainty Caution
- **What the slide means:** Shows actual learned feature weights (`top_tfidf_features.png`) across Module A (plus LinearSVC/calibrated unwrapping) and Paired Module B.
- **What I should say:** "This chart shows exact Logistic Regression weights from both `fake-real-v2` and paired `relation-paired-v2` (`H:`, `C:`, and `pair:` similarity cues), while our explainer also unwraps `LinearSVC` and `CalibratedClassifierCV` coefficients. Even paired Module B shows negative weights on Earki colloquial tokens like `C: আমাদের`, revealing dataset framing cues openly. Meanwhile, distinct-unigram OOV averages 13.38% (`p95 = 24.33%`, `max = 39.02%`) on validation Bangla news vs. 80%+ on English text, cleanly grounding our `50%` OOV threshold."
- **Key terms:** Token Attribution, OOV Calibration, Framing Cues.
- **Simple English:** Explanations show exact model weights—even revealing dataset biases openly rather than pretending words prove truth.
- **Easy Bangla:** এই চিত্রে উভয় মডেলের শেখা আসল ওজন দেখা যাচ্ছে—যা মডেলের সীমাবদ্ধতা ও পক্ষপাত ধরতে সাহায্য করে, কোনো শব্দের উপস্থিতিই সত্য-মিথ্যার প্রমাণ নয়।
- **Possible examiner question:** *Why did `C: আমাদের` get a strong negative weight in Module B?* — "Because 98.3% of Unrelated examples in `BanglaFakeNews2025 v3` come from first-person satire on `Earki.com`."

### Slide 16 — Actual Experimental Results (Charts & Matrices)
- **What the slide means:** Displays `model_comparison_splits.png`, `confusion_matrices.png`, plus Priority 1–2 diagnostic figures.
- **What I should say:** "Across splits, validation-tuned `fake-real-v2` gets 370/399 Fake and 389/399 Real right on random holdout, 1,048/1,347 Fake and 1,092/1,101 Real on time-based holdout, and paired Module B catches 102/107 Unrelated items—while the canonical source-grouped matrix misclassifies 1,434/1,441 unseen-domain fake articles as Real, visual proof of why single random splits should never be overstated."
- **Key terms:** Confusion Matrix, False Positive / False Negative, LOGO Breakdown.
- **Simple English:** These charts and matrices verify every score cleanly, including where unseen-domain evaluation fails.
- **Easy Bangla:** কনফিউশন ম্যাট্রিক্স ও ডায়াগনস্টিক চার্টগুলোতে আসল টেস্ট ফলাফলের পাশাপাশি অদেখা প্রকাশকে ব্যর্থতার কারণও পরিষ্কার দেখা যাচ্ছে।
- **Possible examiner question:** *Why did you include failure matrices and LOGO bars?* — "Honest engineering evaluation requires diagnosing root causes with evidence rather than only showing best-case random accuracy."

### Slide 17 — Calibration & Generalization Analysis
- **What the slide means:** Shows `calibration_reliability.png` explaining probability reliability and low-confidence triggers.
- **What I should say:** "Our reliability diagram compares Raw LogReg (`random ECE 0.0953`, `Brier 0.0462`) against Platt Sigmoid (`random ECE 0.0104`, `Brier 0.0336`) and Isotonic calibration (`validation ECE 0.0000`, `Brier 0.0176`). Using our validation-selected confidence cutoff (`0.55`), coverage remains `98.09%` with `98.23%` selective accuracy behind 6 explicit prediction status labels."
- **Key terms:** Brier Score, Calibration Curve, Temporal Drift.
- **Simple English:** Validation tuning improved probability calibration cleanly while low-confidence warnings rise naturally on newer out-of-time articles.
- **Easy Bangla:** টিউনড মডেলে Brier স্কোর ০.০৪৩৬-এ নেমেছে এবং সময়ের সাথে ডেটা বদলালে লো-কনফিডেন্স সতর্কবার্তা ৪.৮% থেকে বেড়ে ১৪.৯% হয়।
- **Possible examiner question:** *What is a Brier score?* — "Mean squared error between predicted probabilities and binary true labels—lower means better calibrated probabilities."

### Slide 18 — Live Web Application Showcase (Core Flow)
- **What the slide means:** Walks through actual screenshots of the working Bangla-first UI (`home-bn.png`, `result.png`, `result-uncertainty.png`).
- **What I should say:** "Here is the live application running locally in Bangla by default. Submitting a real fake-news test sample produces the red Fake-like card (`সম্ভাব্য ভুয়া`, 94%), the paired Headline–Content card (`সম্পর্কিত`, 95% with `100%` lexical overlap score), word/pairwise chips, and the bilingual disclaimer. On the right, English text triggers the Uncertainty Alert (`80% OOV`, `20 words < 25`) AND the non-overwriting `Possible Headline–Content Mismatch Warning` without altering the supervised label."
- **Key terms:** Non-Overwriting Warning, Dual Verdict Cards, Interactive Word Chips.
- **Simple English:** Users see both model predictions intact, separate overlap/mismatch cautions when triggered, exact feature chips, and automatic uncertainty alerts.
- **Easy Bangla:** এখানে আসল অ্যাপের স্ক্রিনশটে `সম্ভাব্য ভুয়া` (৯৪%), পেয়ার্ড `সম্পর্কিত` (৯৫% + `১০০%` ওভারল্যাপ) এবং ডানদিকে ইংরেজি টেক্সটে OOV, `<২৫` শব্দ ও নন-ওভাররাইটিং মিসম্যাচ সতর্কবার্তা দেখা যাচ্ছে।
- **Possible examiner question:** *Can users switch the interface to English?* — "Yes, one click on the top-right language toggle switches UI labels between Bangla and English."

### Slide 19 — Full Application Pages
- **What the slide means:** Demonstrates that all specification pages (`Methodology`, `Limitations`, `References`, `Dashboard`, `History`, `About`) are implemented and live.
- **What I should say:** "Beyond analysis, the web app includes dedicated pages for live Methodology metrics (`fake-real-v2`, GroupKFold, LOGO, Length Diagnostics, Paired Module B, Isolated Stress Test) fetched from `/api/model/metrics`, Project Limitations, verified Academic References with dataset DOI, a live SQLite Dashboard, and clearable local Analysis History."
- **Key terms:** Live API Metrics, Clearable History, Academic Transparency.
- **Simple English:** Every Priority 1–3 diagnostic table and limitation we measured is live inside the app itself.
- **Easy Bangla:** শুধু অ্যানালাইসিস নয়—অ্যাপের ভেতরেই লাইভ মেট্রিক্স, GroupKFold/LOGO, দৈর্ঘ্য-পক্ষপাত ও স্ট্রেস-টেস্ট ফলাফলসহ সীমাবদ্ধতা ও তথ্যসূত্র দেখা যায়।
- **Possible examiner question:** *Are Dashboard numbers hardcoded?* — "No—every metric and history row comes live from SQLite via `/api/statistics` and `/api/history`."

### Slide 20 — Testing, QA & Security Verification
- **What the slide means:** Reports exact post-edit test verification runs.
- **What I should say:** "All automated test suites ran cleanly on Windows 11 after our final edits: 38 backend/ML pytest unit tests passed (including 5 artifact SHA/round-trip checks, paired swap stress, calibration & Cohen's kappa workflow), 41 live integration tests passed across no-model (503) and real-model modes, frontend oxlint passed with 0 errors/warnings (`123ms`), code-split Vite build succeeded (`466ms`, `299.57 kB`, 0 chunk warnings), and 15 Playwright Chrome browser checks passed across desktop and 390px mobile—94 total checks passed, 0 failed."
- **Key terms:** Fail-closed 503, 5 Calibrated Artifacts, Non-Overwriting Tests, Code-Split Build.
- **Simple English:** We verified unit tests, calibration/kappa checks, isolated stress checks, missing-model safety, live integration, browser DOM checks, lint, and build—94 out of 94 passed.
- **Easy Bangla:** ফাইনাল কোড পরিবর্তনের পর ৩৮টি pytest, ৪১টি লাইভ ইন্টিগ্রেশন, ১৫টি প্লে-রাইট ব্রাউজার চেক এবং লিন্ট/বিল্ডসহ মোট ৯৪টি স্বয়ংক্রিয় পরীক্ষাই ০ ফেল-সহ পাস করেছে।
- **Possible examiner question:** *How do you prove synthetic swapped headlines stay separate from official metrics?* — "`tests/test_relation_stress.py` and `ml/reports/synthetic_stress_report.json` run strictly post-hoc against frozen models and never enter `ml.experiments` training or official holdout CSVs."

### Slide 21 — Live Demonstration Plan
- **What the slide means:** Prepares the committee for the live demo (plus safe backup).
- **What I should say:** "I will now demonstrate the live application running locally (`npm.cmd run dev`): submitting a Bangla article, inspecting both model verdicts, separate overlap score, word chips, uncertainty & non-overwriting mismatch alerts on out-of-distribution input, and our Methodology/Limitations and History management."
- **Key terms:** Local Demo, Reproducibility, Backup Plan.
- **Simple English:** Let's see the real app running on this laptop right now.
- **Easy Bangla:** এখন আমি সরাসরি অ্যাপটি চালিয়ে লাইভ ডেমো দেখাবো—শিরোনাম ও খবর ইনপুট, ফলাফল, ব্যাখ্যা এবং সতর্কবার্তা।
- **Possible examiner question:** *What if the server takes time to start?* — "It takes ~10 seconds once at startup to load the `.joblib` models; `/api/health` confirms readiness."

### Slide 22 — Honest Limitations & Ethical Disclaimers
- **What the slide means:** Summarizes all 5 core limitations proactively before examiners ask.
- **What I should say:** "We classify every limitation honestly under strict categories: engineering issues like Bangla tokenization, ID 1417 exclusion impact (`0.8742` vs `0.8741`), calibration (`Platt random ECE 0.0104`), validation cutoffs (`0.55`/`0.42`), and `6` UI prediction statuses are FIXED or MITIGATED; however, canonical publisher collapse (`29.17%`, `LOGO 2.59%` Facebook Page & `0.38%` Earki.com), `Earki.com` holding `98.3%` of Unrelated rows, and `4,000`-article scale are DATASET-INTRINSIC and need new human-labelled data—for which our Cohen's Kappa annotation workflow is already built."
- **Key terms:** §15 Strict Classification, Domain Confounding, Human Annotation Workflow, Ethical Boundary.
- **Simple English:** Being quantitative about what engineering fixed vs. what genuinely needs new human-labelled data makes our science trustworthy.
- **Easy Bangla:** যেগুলো কোড ও মডেল দিয়ে সমাধান হয়েছে (`FIXED` ও `MITIGATED`) এবং যেগুলো নতুন ডেটা ছাড়া সমাধান সম্ভব নয় (`DATASET-INTRINSIC`: ২৯.১৭% সোর্স-গ্রুপড ও Earki ৯৮.৩% পক্ষপাত), সব আমরা প্রমাণ ও স্বচ্ছতা সহকারে উপস্থাপন করেছি।
- **Possible examiner question:** *Is a 29.17% grouped score a failure?* — "No—discovering `Cramér's V = 0.9862` and diagnosing it with canonical domains, GroupKFold, and LOGO instead of blindly claiming 95% accuracy is rigorous engineering."

### Slide 23 — Conclusion, Future Work & References
- **What the slide means:** Closes with project impact, realistic next steps, and verified references.
- **What I should say:** "Bangla NewsGuard delivers a working, explainable, CPU-friendly first-pass screening tool backed by reproducible experiments and honest evaluation. Future work includes evaluating BanglaBERT on the same grouped splits, collecting an independent multi-publisher test set, and benchmarking LIME against linear weights. Thank you—I welcome your questions."
- **Key terms:** Reproducibility, BanglaBERT Benchmark, Multi-Publisher Test Set.
- **Simple English:** We built a practical, honest, explainable system and mapped clear future improvements.
- **Easy Bangla:** সংক্ষেপে, Bangla NewsGuard একটি হালকা, ব্যাখ্যাযোগ্য ও সৎভাবে মূল্যায়িত বাংলা সংবাদ বিশ্লেষণ সিস্টেম। ভবিষ্যতে বহিঃস্থ মাল্টি-পাবলিশার ডেটাসেট ও BanglaBERT তুলনা যোগ করা যাবে।
- **Possible examiner question:** *Which future improvement is top priority?* — "Collecting balanced articles from independent unseen publishers so Module A & B can be evaluated without domain confounding."

### Slide 24 — Thank You / Questions
- **What the slide means:** Clean closing slide displaying your name, ID, and readiness for viva questions.
- **What I should say:** "Thank you very much for your time and attention. I am happy to answer any questions."
- **Easy Bangla:** ধন্যবাদ স্যার/ম্যাম। আপনাদের যেকোনো প্রশ্ন ও পরামর্শের জন্য আমি প্রস্তুত।
