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
- **What I should say:** "Bangla NewsGuard executes four integrated modules. Module A classifies Fake vs. Real using our Platt-calibrated pipeline (`fake-real-v3-sigmoid`); Module B independently evaluates Related vs. Unrelated headline–content pairs (`relation-paired-v2`); Module C multiplies TF-IDF weights by averaged Logistic Regression fold coefficients for deterministic token explanations; and Module D warns on low confidence under 55%, short inputs under 25 words, or high out-of-vocabulary rates above 50%."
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
- **What I should say:** "We discovered scikit-learn's default word regex split Bangla words at vowel signs and hasanta—for example breaking `উপজেলা` into `উপজ`. Fixing `token_pattern` to `(?u)[\w\u0980-\u09FF]+` preserved whole words. We select `C=3.0` via group-aware nested validation, calibrate cleanly on a strict 3-way disjoint partition (`1,913 / 638 / 638`, zero overlap) selecting **Platt Sigmoid (`fake-real-v3-sigmoid`)**, pin `scipy==1.17.1` for reproducibility, and evaluate across random stratified, canonical source-grouped (`22` domains), nested `5`-fold `StratifiedGroupKFold`, `GroupKFold`, `22`-domain `Leave-One-Publisher-Out`, and time-based splits."
- **Key terms:** Bangla Tokenization Regex, Validation Selection (`C=3.0`), `GroupKFold`, `LOGO`.
- **Simple English:** We fixed a word-splitting bug, tuned parameters safely without peeking at test sets, and tested five ways including completely withholding whole publishers.
- **Easy Bangla:** আমরা বাংলা শব্দ-ভাঙার বাগ ঠিক করে ভ্যালিডেশন সেটে `C=3.0` বাছাই করেছি এবং র‍্যান্ডম, ক্যাননিক্যাল সোর্স-গ্রুপড, ৫-ফোল্ড GroupKFold, Leave-One-Publisher-Out ও টাইম-বেজড পরীক্ষায় যাচাই করেছি।
- **Possible examiner question:** *Why keep Logistic Regression over Linear SVM in production?* — "Logistic Regression natively produces calibrated probabilities for uncertainty alerting (`Brier = 0.0436`) and exact linear feature weights, whereas LinearSVC only outputs margins."

### Slide 13 — Module A Results: Model, Publisher & Length Diagnostics
- **What the slide means:** Compares promoted Platt Sigmoid (`fake-real-v3-sigmoid`), uncalibrated `LogReg C=3.0` ref (`fake_real_raw_logreg`), Isotonic, Word+Char, CPU semantic LSA (`TruncatedSVD 64`), SVM, Content-Only, Near-Dup grouped, `StratifiedGroupKFold(5)` Pooled OOF, and length error diagnostics.
- **What I should say:** "On the random split, promoted **Platt Sigmoid (`fake-real-v3-sigmoid`)** scores **95.24%** and cuts ECE from `0.1065` to **0.0181** (`Brier 0.0364`, uncalibrated `LogReg C=3.0` ref `95.11%`, `Word+Char 95.86%`, `Linear SVM 95.61%`). On Near-Dup grouped (`n=797`) raw `C=3.0` reaches `96.49%` (`Word+Char 96.99%`), and on time-based excluding ID 1417 (`n=2,447`), clean-split Platt hits `98.45%` (`ECE 0.0161`), while full-split `LogReg C=3.0` reaches `87.41%` (`SVM 90.68%`, `Word+Char+LSA(64) 92.40%`). Crucially, nested `StratifiedGroupKFold(5)` drops from `70.18%` mixed-fold mean to **`50.51%` Pooled OOF**, canonical grouped collapses to `29.17%`, and 22-domain `LOGO` averages **`50.01%` OOF** (`93.41%–98.63%` mainstream vs `Facebook Page` `2.31%`, `Earki.com` `0.19%`). Finally, truncation triples Long-Fake misses to `72.98%` (`35.86%` raw LogReg vs `21.72%` SVM vs `14.14%` LSA), so we keep full text and warn under 25 words."
- **Key terms:** Zero-Leakage Calibration (ECE/Brier), `StratifiedGroupKFold` Pooled OOF, `LOGO`, Long-Fake Error Rate.
- **Simple English:** Disjoint Platt calibration sharpens probabilities (`ECE 0.1065 -> 0.0181`), while pooled out-of-fold grouped splits confirm unseen-domain failure comes from dataset publisher silos.
- **Easy Bangla:** শূন্য-লিকেজ Platt ক্যালিব্রেশন (`fake-real-v3-sigmoid`) সম্ভাব্যতাকে নির্ভরযোগ্য করে (random ECE `০.০১৮১`), আর `StratifiedGroupKFold(5)` Pooled OOF (`৫০.৫১%`) ও `LOGO` (`Facebook Page ২.৩১%`, `Earki ০.১৯%`) প্রমাণ করে প্রকাশক-পক্ষপাত মূলত ডেটাসেটের গঠনগত সীমাবদ্ধতা।

### Slide 14 — Module B Results: Paired Architecture & Non-Overwriting Mismatch Warning
- **What the slide means:** Reports the upgraded Paired Module B architecture, independent within-Fake evaluation (`Label=0`), domain-grouped within-Fake collapse, and isolated swapped-Real benchmark results.
- **What I should say:** "We upgraded Module B to a Paired model (`relation-paired-v2`) with separate Headline TF-IDF (`8k`), Content TF-IDF (`16k`), and 6 pairwise Bangla-stemmed similarity features (`class_weight='balanced'`), reaching 98.62% accuracy and 97.04% Macro-F1 randomly (`95.71%` temporally; `98.75%` with CPU LSA cosine). Evaluating randomly inside Fake articles (`n=399`) achieves 94.99% accuracy and 96.28% Balanced Accuracy, while grouping Fake domains (`1,435` rows) drops to `2.23%` because `Earki.com` holds `98.32%` of Unrelated training rows. Accordingly, on `200` isolated swapped Real pairs, the binary classifier catches `1.5%` alone (`50`-pair stress `6.0%`), whereas our validation-calibrated non-overwriting 3-way triage & `possible_mismatch_warning` (`0.42` cutoff) flags **`96.5%`** (`50`-pair **`100.0%`**) at `2.0%` false alarm."
- **Key terms:** Paired FeatureUnion, Within-Fake vs Domain-Grouped, 3-Way Hybrid Triage, Non-Overwriting Warning.
- **Simple English:** Module B compares headline and body separately plus similarity scores, and displays separate 3-way mismatch triage (`Related` / `Possibly Unrelated` / `Insufficient Evidence`) without altering the model verdict.
- **Easy Bangla:** আপগ্রেড করা পেয়ার্ড মডিউল B র‍্যান্ডম স্প্লিটে ৯৮.৬২% অ্যাকুরেসি ও ৯৭.০৪% ম্যাক্রো-F1 পেয়েছে; মডেলের উত্তর ওভাররাইট না করেই আলাদা ৩-স্তরের ট্রায়াজ ও `possible_mismatch_warning` ২০০-জোড়া অদলবদল পরীক্ষায় **`৯৬.৫%`** (`৫০`-জোড়ায় `১০০.০%`) গরমিল ধরে (মাত্র `২.০%` ফলস অ্যালার্ম সহ)।

### Slide 15 — Explainable AI & Uncertainty Caution
- **What the slide means:** Shows actual learned feature weights (`top_tfidf_features.png`) across `fake-real-v3-sigmoid`, `LinearSVC`, raw LogReg, and Paired Module B.
- **What I should say:** "This chart shows exact averaged fold coefficients from calibrated `fake-real-v3-sigmoid` and paired `relation-paired-v2` (`H:`, `C:`, and `pair:` similarity cues), plus `LinearSVC` unwrapping and bilingual plain-language summaries (`explanation_summary_en`/`bn`). Meanwhile, distinct-unigram OOV on untouched `cal_val` averages `13.65%` (`p95 = 24.07%`, `p99 = 30.57%`, `max = 60.78%`) vs. `80%+` on English text, supporting our `50%` OOV threshold."
- **Key terms:** Fold-Averaged Token Attribution, Bilingual XAI Summaries, OOV Calibration, Framing Cues.
- **Simple English:** Explanations show exact model weights in plain English and Bangla—revealing dataset framing cues openly rather than pretending words prove truth.
- **Easy Bangla:** এই চিত্রে ক্যালিব্রেটেড মডেলের আসল ফোল্ড-গড় ওজন দেখা যাচ্ছে—যা সহজ বাংলা ও ইংরেজি ব্যাখ্যার সাথে মডেলের সীমাবদ্ধতা ও পক্ষপাত পরিষ্কারভাবে দেখায়।
- **Possible examiner question:** *Why did `C: আমাদের` get a strong negative weight in Module B?* — "Because 98.32% of Unrelated examples in `BanglaFakeNews2025 v3` come from first-person satire on `Earki.com`."

### Slide 16 — Actual Experimental Results (Charts & Matrices)
- **What the slide means:** Displays `model_comparison_splits.png`, `confusion_matrices.png`, plus Priority 1–2 diagnostic figures.
- **What I should say:** "Across splits, tuned `LogReg C=3.0` (`fake_real_raw_logreg`) gets 370/399 Fake and 389/399 Real right on random holdout (`fake-real-v3-sigmoid` reaches `95.24%` calibrated), 1,048/1,347 Fake and 1,091/1,100 Real cleanly on `time_based` (`Word+Char+LSA(64)` `1,182/1,347` Fake & `1,079/1,100` Real), and paired Module B catches 102/107 Unrelated items—while the canonical source-grouped matrix misclassifies 1,434/1,441 unseen-domain fake articles as Real, visual proof of why single random splits should never be overstated."
- **Key terms:** Confusion Matrix, False Positive / False Negative, LOGO Breakdown.
- **Simple English:** These charts and matrices verify every score cleanly, including where unseen-domain evaluation fails.
- **Easy Bangla:** কনফিউশন ম্যাট্রিক্স ও ডায়াগনস্টিক চার্টগুলোতে আসল টেস্ট ফলাফলের পাশাপাশি অদেখা প্রকাশকে ব্যর্থতার কারণও পরিষ্কার দেখা যাচ্ছে।
- **Possible examiner question:** *Why did you include failure matrices and LOGO bars?* — "Honest engineering evaluation requires diagnosing root causes with evidence rather than only showing best-case random accuracy."

### Slide 17 — Calibration & Generalization Analysis
- **What the slide means:** Shows `calibration_reliability.png` explaining 3-way disjoint probability reliability and low-confidence triggers.
- **What I should say:** "Our reliability diagram evaluates strictly on untouched `cal_val` (`1,913 / 638 / 638`, zero fit/eval overlap): Raw LogReg (`cal_val ECE 0.1212`, `LogLoss 0.1979`, `random ECE 0.1065`) improves sharply under **Platt Sigmoid (`fake-real-v3-sigmoid`: `cal_val LogLoss 0.1020`, `random ECE 0.0181`, `Brier 0.0364`, `Acc 95.24%`; `time ECE 0.0161`)**. Using our validation confidence cutoff (`0.55`), `cal_val` coverage remains `99.06%` with `97.63%` selective accuracy (`25.00%` errors flagged) behind 6 explicit status labels."
- **Key terms:** Disjoint 3-Way Calibration, Log-Loss / Brier / ECE, Temporal Drift.
- **Simple English:** Disjoint Platt calibration lowered calibration error roughly 6x without test leakage while low-confidence warnings flag ambiguous inputs.
- **Easy Bangla:** শূন্য-লিকেজ ৩-ভাগ ক্যালিব্রেশনে (`fake-real-v3-sigmoid`) Random ECE `০.১০৬৫` থেকে `০.০১৮১`-এ নেমেছে এবং `০.৫৫` কাটঅফে ৯৯.০৬% কভারেজ বজায় থাকে।
- **Possible examiner question:** *What is a Brier score?* — "Mean squared error between predicted probabilities and binary true labels—lower means better calibrated probabilities."

### Slide 18 — Live Web Application Showcase (Core Flow)
- **What the slide means:** Walks through actual screenshots of the working Bangla-first UI (`home-bn.png`, `result.png`, `result-uncertainty.png`).
- **What I should say:** "Here is the live application running locally in Bangla by default (`BanglaNewsGuard v1.0`). Submitting a sample produces the Fake-like card (`fake-real-v3-sigmoid`, confidence formatted up to `99.9%` cap without misleading `100%`), paired Headline–Content card (`সম্পর্কিত` + 3-way triage & matched/missing headline terms), plain-language bilingual summaries, word chips, and mandatory disclaimer. On the right, English text triggers Uncertainty Alert (`Unusual input`) AND non-overwriting `Possible Headline–Content Mismatch Warning`, and opening any saved record from History restores all explanations from separate SQLite `headline`/`content` + `details_json`."
- **Key terms:** `99.9%` Display Cap, 3-Way Hybrid Triage, Lossless SQLite History Reload.
- **Simple English:** Users see both model predictions intact (`<= 99.9%` display cap), separate mismatch triage, exact feature chips, bilingual summaries, and automatic uncertainty alerts—all persisted faithfully in local History.
- **Easy Bangla:** এখানে `BanglaNewsGuard v1.0`-এর লাইভ স্ক্রিনশট দেখা যাচ্ছে—যেখানে ৯৯.৯% কনফিডেন্স ক্যাপ, ৩-স্তরের হেডলাইন-সংবাদ ট্রায়াজ, বাংলা/ইংরেজি ব্যাখ্যা, OOV/দৈর্ঘ্য সতর্কতা এবং SQLite হিস্ট্রি থেকে পূর্ণ ফলাফল পুনরুদ্ধার কাজ করে।
- **Possible examiner question:** *Can users switch the interface to English?* — "Yes, one click on the top-right language toggle switches UI labels between Bangla and English."

### Slide 19 — Full Application Pages
- **What the slide means:** Demonstrates that all 9 specification pages (`Home`, `Analyzer`, `Result`, `Methodology`, `Limitations`, `References`, `Dashboard`, `History`, `About`) are live and integrated.
- **What I should say:** "Beyond analysis, the web app includes SPA React Router navigation (`<Link>`) to dedicated pages for live Methodology metrics (`fake-real-v3-sigmoid`, nested `StratifiedGroupKFold(5)` Pooled OOF, `22`-domain `LOGO`, Length Diagnostics, `word_char_lsa`, Paired Module B, `200`-pair Swapped Real), §15 Project Limitations, verified Academic References, a live SQLite Dashboard, clearable separate-field History, and our `v1.0` About Project page."
- **Key terms:** SPA Navigation, Live API Metrics, Clearable Lossless History.
- **Simple English:** Every diagnostic table, limitation, and lossless saved analysis is live inside the app itself under clean `v1.0` branding.
- **Easy Bangla:** অ্যানালাইসিসের পাশাপাশি অ্যাপের ভেতরেই লাইভ মেট্রিক্স, `SGKF(5)`/`LOGO`, দৈর্ঘ্য-পক্ষপাত ও ২০০-জোড়া স্ট্রেস-টেস্ট ফলাফলসহ সীমাবদ্ধতা, তথ্যসূত্র এবং About পাতা রয়েছে।
- **Possible examiner question:** *Are Dashboard numbers hardcoded?* — "No—every metric and history row comes live from SQLite via `/api/statistics` and `/api/history`."

### Slide 20 — Testing, QA & Security Verification
- **What the slide means:** Reports exact post-finalization test verification runs.
- **What I should say:** "All automated suites passed cleanly on Windows 11 after our final edits: 49 backend/ML/DB-migration pytest tests passed (`25.41s`, verifying 503/422, 3-way zero-overlap calibration, artifacts SHA/round-trip, separate `headline`/`content` + `details_json` SQLite migration, sample loader & Cohen's kappa), 7 frontend unit/navigation tests passed (`formatConfidencePct` `99.9%` cap & `<Link>` routing), 45 live integration tests passed (`14` no-model + `31` real-model via Vite `--bypass-lock`), `oxlint` passed with 0 errors/warnings across 24 files, and `vite build` succeeded cleanly in `459ms` (`308.88 kB` main chunk)—101 post-finalization local checks passed, 0 failed, preceded by 44 passing Playwright E2E checks."
- **Key terms:** Fail-closed 503, Zero-Overlap Calibration Tests, SQLite Migration Tests, Vite `--bypass-lock`.
- **Simple English:** We verified unit tests, SQLite migration tests, frontend confidence/navigation tests, live integration tests, lint, and production build—all 101 post-finalization checks passed cleanly.
- **Easy Bangla:** ফাইনাল ফাইনালাইজেশনের পর ৪৯টি pytest, ৭টি ফ্রন্টএন্ড ইউনিট টেস্ট, ৪৫টি লাইভ ইন্টিগ্রেশন টেস্টসহ মোট **১০১টি স্বয়ংক্রিয় পরীক্ষাই ০ ফেল-সহ পাস করেছে** (`oxlint` ও `vite build` সম্পূর্ণ ক্লিন)।

### Slide 21 — Live Demonstration Plan
- **What the slide means:** Prepares the committee for the live demo (plus safe backup).
- **What I should say:** "I will now demonstrate the live application running locally (`npm.cmd run dev`): submitting alternating real/fake dataset samples, inspecting `fake-real-v3-sigmoid` predictions, 3-way triage, XAI chips & Disclaimer, English OOV/short-text uncertainty (`Unusual input`) + mismatch alert, live Methodology/Limitations, and reloading/clearing separate SQLite History records."
- **Key terms:** Local Demo, Reproducibility (`scipy==1.17.1`), Backup Plan.
- **Simple English:** Let's see the real app running on this laptop right now.
- **Easy Bangla:** এখন আমি সরাসরি অ্যাপটি চালিয়ে লাইভ ডেমো দেখাবো—শিরোনাম ও খবর ইনপুট, ফলাফল, ব্যাখ্যা, সতর্কবার্তা এবং হিস্ট্রি।
- **Possible examiner question:** *What if the server takes time to start?* — "It takes ~10 seconds once at startup to load the `.joblib` models; `/api/health` confirms readiness."

### Slide 22 — Honest Limitations & Ethical Disclaimers
- **What the slide means:** Summarizes all core limitations under §15 classification proactively before examiners ask.
- **What I should say:** "We classify every limitation honestly under strict categories: engineering issues like Bangla tokenization, ID 1417 exclusion, zero-overlap 3-way Platt calibration (`fake-real-v3-sigmoid`, `ECE 0.0181`), separate SQLite history persistence, `99.9%` display cap, and `101/101` local checks are FIXED; Paired consistency + 3-way triage (`96.5%` on 200 swapped Real) + LSA (`14.14%` Long-Fake miss) are MITIGATED; however, canonical publisher collapse (`29.17%`, `SGKF(5) 50.51% OOF`, `LOGO 2.31%` Facebook Page & `0.19%` Earki.com), `Earki.com` holding `98.32%` of Unrelated rows (`2.23%` domain-grouped), and `4,000`-article scale are DATASET-INTRINSIC and need new human-labelled data."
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
