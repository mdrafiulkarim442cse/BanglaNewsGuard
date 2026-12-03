# Final Defense Viva Preparation — Question & Answer Guide

**Project:** Bangla NewsGuard — *Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection*  
**Student:** Md. Rafiul Karim (ID: 241-15-442)  
**Department:** CSE, Daffodil International University  

> **How to prepare:** For each question, memorize only the **Short Direct Answer** and understand the **Easy Explanation** (English & Bangla). Never claim results or capabilities that were not actually built and measured.

---

## Category A — Project Understanding

### A1. What is Bangla NewsGuard?
1. **Short Direct Answer:** Bangla NewsGuard is a locally runnable, explainable web application that evaluates Bangla news headlines and articles to classify fake-like vs. real-like patterns and check headline–content consistency.
2. **Easy Explanation:**
   - *English:* You paste a Bangla news headline and article body; the app gives two independent estimates (Fake-like vs. Real-like, and Related vs. Unrelated headline), highlights which Bangla words drove the decision, and warns when uncertain.
   - *বাংলা:* Bangla NewsGuard হলো একটি লোকাল ওয়েব অ্যাপ, যেখানে বাংলা খবরের শিরোনাম ও মূল লেখা দিলে এটি (১) খবরটি ভুয়া-সদৃশ না সত্য-সদৃশ, (২) শিরোনামের সাথে খবরের মিল আছে কি না, (৩) কোন শব্দগুলো সিদ্ধান্তে প্রভাব ফেলেছে, এবং (৪) অনিশ্চয়তা থাকলে সতর্কবার্তা দেখায়।
3. **Technical Explanation:** A monolithic React 19 + FastAPI + SQLite web system serving calibrated and paired scikit-learn TF-IDF + Logistic Regression pipelines across `ml/artifacts/` (`fake_real_production.joblib` running **`fake-real-v3-sigmoid`** + `fake_real_calibrated.joblib` alias, historical raw baseline `fake_real_raw_logreg.joblib`, `fake_real_content_only.joblib`, `fake_real_svm.joblib`, and `headline_consistency.joblib` / `relation.joblib`), coefficient/margin-based feature attribution, and validation-tuned OOV/confidence/overlap alerts.
4. **Example:** Submitting a viral fake claim yields `সম্ভাব্য ভুয়া` (87%) + `সম্পর্কিত` (88%) along with word chips (`H:`/`C:`/`pair:`) and explicit `prediction_status` (`Normal prediction`, `Low confidence`, `Short input`, `High unseen vocabulary`, `Unusual input`, or `Model unavailable`).
5. **Important Point to Remember:** Always call it a **screening tool / probability estimate**, never an automated fact-checker.

### A2. Why did you select this project and what problem are you solving?
1. **Short Direct Answer:** Bangla social media suffers from both fabricated news stories and misleading clickbait headlines, yet ordinary Bangla readers have no lightweight, explainable local tool to screen both issues together.
2. **Easy Explanation:**
   - *English:* People judge news from Facebook headlines without opening the link, and existing research papers only publish offline models without UI or explanations.
   - *বাংলা:* ফেসবুক ও অনলাইন পোর্টালে ভুয়া খবর ও বিভ্রান্তিকর শিরোনাম খুব দ্রুত ছড়ায়। আমাদের ডেটাসেট অডিটেই ৫৩৬টি (১৩.৪%) অসম্পর্কিত শিরোনাম পাওয়া গেছে, কিন্তু সাধারণ মানুষের ব্যবহারের জন্য কোনো ব্যাখ্যাযোগ্য সহজ টুল ছিল না।
3. **Technical Explanation:** Addresses the lack of an end-user Bangla NLP tool uniting binary credibility pattern classification (Module A), headline–content relation classification (Module B), linear XAI (Module C), and uncertainty alerting (Module D).
4. **Example:** A clickbait headline attached to a largely ordinary article body is a distinct failure mode from a completely fabricated body.
5. **Important Point to Remember:** Emphasize the **dual problem** (content credibility + headline–content mismatch) backed by the measured `536 / 4,000 = 13.4%` figure.

### A3. Who benefits from Bangla NewsGuard and what is your actual contribution?
1. **Short Direct Answer:** Ordinary Bangla readers, students, educators, and fact-check triage teams benefit; the contribution is integrating dual models, coefficient XAI, uncertainty warnings, and a verified dataset audit into one reproducible local app.
2. **Easy Explanation:**
   - *English:* Instead of inventing a new LLM, I built a practical, CPU-friendly tool where every score comes with word-level reasons and honest limitations.
   - *বাংলা:* সাধারণ পাঠক, শিক্ষার্থী ও সাংবাদিকরা প্রাথমিক যাচাইয়ের জন্য এটি ব্যবহার করতে পারবেন। আমার প্রকৃত অবদান হলো দুটি আলাদা মডেল, ব্যাখ্যাযোগ্যতা, অনিশ্চয়তা সতর্কতা এবং সৎ ডেটাসেট অডিট একসাথে একটি চালু ওয়েব অ্যাপে নিয়ে আসা।
3. **Technical Explanation:** Combines whole-word Bangla regex tokenization fix (`[\w\u0980-\u09FF]+`), identical train/serve preprocessing, metadata isolation, dual independent pipelines, and multi-split diagnostics (random vs. source-grouped vs. time-based).
4. **Example:** Fixing scikit-learn's default tokenizer fragmentation (`উপজেলা` -> `উপজ`) improved random-split accuracy from `93.36%` to `94.74%` and made explanations readable whole words.
5. **Important Point to Remember:** Frame contributions humbly and concretely—no "world's first" hype.

---

## Category B — Dataset

### B1. Why did you choose BanglaFakeNews2025, what is its version, DOI, and attributes?
1. **Short Direct Answer:** Selected `BanglaFakeNews2025` Version 3 (Mendeley Data, DOI `10.17632/c6hf7g5f3t.3`, CC BY 4.0) because it is balanced (2,000 Real / 2,000 Fake) and uniquely provides explicit `Relation` and `F-Type` labels.
2. **Easy Explanation:**
   - *English:* Older datasets like BanFakeNews were imbalanced (97% real) and lacked headline–content Relation tags. Version 3 gives 4,000 Bangla articles across 10 columns including `Headline`, `Content`, `Label`, `Relation`, `F-Type`, `Domain`, `Source`, `Date`, `Category`, and `Article ID`.
   - *বাংলা:* BanFakeNews-এ ৯৭% সত্য খবর ছিল এবং শিরোনাম-মিলের লেবেল ছিল না। BanglaFakeNews2025 v3-তে ২,০০০ সত্য ও ২,০০০ ভুয়া খবরসহ `Relation` (Related/Unrelated) এবং `F-Type` লেবেল রয়েছে।
3. **Technical Explanation:** Two original Bangla Excel files (`Bangla_Real_News_Dataset.xlsx`, `Bangla_Fake_News_Dataset.xlsx`) totaling 4,000 rows (`2021-01-01` to `2026-12-18`). English translations (`data/raw/english/`) were strictly excluded.
4. **Example:** Fake items break down into 1,418 Fabricated, 524 Satire, 30 Altered, and 28 Clickbaits.
5. **Important Point to Remember:** Note our audit caught that `README.txt` inside the v3 zip still listed the v1 DOI `.1`, while Mendeley's v3 DOI is `10.17632/c6hf7g5f3t.3`.

### B2. How did you handle missing values, duplicates, data leakage, and Relation labels?
1. **Short Direct Answer:** Zero missing values existed in raw columns; 13 normalized duplicate rows were removed *before* splitting; metadata never enters features; and Module B uses only existing explicit `Relation` labels (`3,451` Related / `536` Unrelated after deduplication).
2. **Easy Explanation:**
   - *English:* Data leakage means letting test answers leak into training—either through duplicate articles across train/test or by giving the model publisher names (`Domain`/`Source`). We blocked both.
   - *বাংলা:* ডেটা লিকেজ মানে পরীক্ষার তথ্য ট্রেইনিংয়ে চলে যাওয়া। আমরা স্প্লিটের আগেই ১৩টি ডুপ্লিকেট বাদ দিয়েছি এবং `Domain`, `Source`, `F-Type`, `Article ID` কখনোই মডেলের ফিচার হিসেবে দিইনি।
3. **Technical Explanation:** `near_duplicate_key` strips punctuation/whitespace after NFC normalization and drops duplicates before `train_test_split`, `GroupShuffleSplit`, or temporal cutoff (`<= 2023-12-31` vs `>= 2024-01-01`). `tests/test_ml_pipeline.py` asserts zero cleaned-text overlap across splits.
4. **Example:** Article IDs restart from 1 in both Excel files; using ID as a feature would leak or collide, so it is excluded.
5. **Important Point to Remember:** In `BanglaFakeNews2025 v3`, **all 536 Unrelated rows belong to the Fake file** (`Real` is 100% Related)—never hide this confounding!

---

## Category C — Machine Learning & NLP

### C1. What are Machine Learning, NLP, and TF-IDF?
1. **Short Direct Answer:** Machine Learning learns patterns from labeled examples; NLP enables computers to process human text like Bangla; TF-IDF converts text into weighted word/phrase numbers reflecting how distinctive each term is.
2. **Easy Explanation:**
   - *English:* TF-IDF gives higher scores to words that appear frequently in one news article (Term Frequency) but rarely across all other articles (Inverse Document Frequency).
   - *বাংলা:* মেশিন লার্নিং উদাহরণ থেকে প্যাটার্ন শেখে, NLP মানুষের ভাষা বুঝতে সাহায্য করে, আর TF-IDF প্রতিটি বাংলা শব্দ ও ২-শব্দের জোড়াকে গুরুত্ব অনুযায়ী সংখ্যায় রূপান্তর করে।
3. **Technical Explanation:** `TfidfVectorizer(token_pattern=r"(?u)[\w\u0980-\u09FF]+", ngram_range=(1, 2), max_features=20000, min_df=2, sublinear_tf=True)` for Word models, alongside Word+Character `(3–5g)` + dense LSA (`TruncatedSVD(64)`) comparison pipelines and Paired Headline/Content TF-IDF + `6` pairwise similarity & Bangla-stemmed overlap features for Module B.
4. **Example:** A common word like `এবং` receives a lower IDF weight than domain-specific terms like `দাবি` or `সোমবার`.
5. **Important Point to Remember:** Mention **sublinear TF** (`1 + log(tf)`), **whole-word Bangla regex** (`[\w\u0980-\u09FF]+`), and validation-only hyperparameter selection (`C=3.0` selected on inner validation set).

### C2. Why Logistic Regression and Linear SVM? Why compare Content-Only vs. Headline+Content?
1. **Short Direct Answer:** Logistic Regression is fast on CPU, outputs well-calibrated probabilities for uncertainty checks, and yields exact linear weights for explanations; Linear SVM and Word+Char TF-IDF serve as systematic comparisons; comparing Content-Only vs. Headline+Content vs. Fixed-Length truncation tests length and headline effects.
2. **Easy Explanation:**
   - *English:* Logistic Regression draws a linear boundary and gives 0–100% probabilities; SVM finds the widest margin boundary. Testing Content-Only and truncated lengths separately proves how headlines and article lengths affect generalization.
   - *বাংলা:* Logistic Regression কম র‍্যামে দ্রুত চলে, সম্ভাব্যতা (probability) দেয় এবং প্রতিটি শব্দের ওজন সরাসরি দেখায়। আর হেডলাইন ছাড়া বনাম হেডলাইন সহ তুলনা করে আমরা দেখেছি টাইম-স্প্লিটে হেডলাইন +৪.৪১% (C=3.0 বনাম C=1.0 বেসলাইনের ওপর) ও সামগ্রিকভাবে অ্যাকুরেসি বাড়ায়।
3. **Technical Explanation:** Disjoint 3-way calibration (`train_base=1,913 / cal_fit=638 / cal_val=638`, zero overlap) promoted **Platt Sigmoid (`fake-real-v3-sigmoid`, `cv=5` over `LogReg C=3.0`)** into production: **Random Acc `95.24%`** (`ECE` cut `0.1065 -> 0.0181`, `Brier` `0.0525 -> 0.0364`, `LogLoss` `0.2094 -> 0.1276`) and **Time Acc `98.45%`** (`ECE 0.1242 -> 0.0161`). The uncalibrated `LogReg C=3.0` reference (`fake_real_raw_logreg.joblib`) scores `95.11%` random / `87.41%` time-based excluding anomalous `Article ID 1417` (`n=2,447`; `87.42%` including `1417`) and `96.49%` on near-duplicate-grouped (`n=797`). `Word+Char LogReg` scores `95.86%` random / `89.50%` time; `Word+Char+LSA(64)` lifts time accuracy to `92.40%` (`14.14%` Long-Fake miss); `LinearSVC` reaches `95.61%` random / `90.68%` time (`21.72%` Long-Fake miss, no native `predict_proba`). Content-Only scores `94.99%` random / `81.90%` time.
4. **Example:** `LinearSVC` achieved `90.68%` and `Word+Char+LSA(64)` `92.40%` on `time_based` vs. raw `LogReg C=3.0` `87.41%`, while **Platt-calibrated `LogisticRegression` (`fake-real-v3-sigmoid`)** stays primary in production because disjoint-validated probabilities (`Platt random ECE = 0.0181`, `cal_val LogLoss = 0.1020`) power abstention cutoffs (`conf < 0.55`) alongside direct token-weight XAI via fold averaging.
5. **Important Point to Remember:** Emphasize **inner-validation selection (`C=3.0`)** (never tuned on test data) and why LogReg stays in production.

### C3. What are Training/Test sets, Stratified Splitting, Macro-F1, and Confusion Matrix?
1. **Short Direct Answer:** Training set teaches the model, validation tunes `C`, test set evaluates unseen rows; Stratified splitting preserves exact class ratios; Macro-F1 and Balanced Accuracy weight minority classes equally; Confusion Matrix counts TP, TN, FP, and FN.
2. **Easy Explanation:**
   - *English:* If 87% of headlines are Related, guessing "Related" always gives 87% accuracy—Macro-F1 and Balanced Accuracy prevent cheating by scoring both classes equally.
   - *বাংলা:* ট্রেইনিং সেট মডেল শেখানোর জন্য, ভ্যালিডেশন `C` বাছাইয়ের জন্য, টেস্ট সেট পরীক্ষা করার জন্য। স্ট্র্যাটিফায়েড স্প্লিট দুই শ্রেণির অনুপাত ঠিক রাখে। আর Macro-F1 ও Balanced Accuracy উভয় শ্রেণির (সত্য/ভুয়া বা Related/Unrelated) ভারসাম্যপূর্ণ স্কোর দেয়।
3. **Technical Explanation:** Seed `42` 80/20 split (`3,189` train / `798` test after dedup). Paired `relation-paired-v2` (`headline_consistency.joblib`, separate Headline `8k` + Content `16k` + `6` Bangla-stemmed & lexical similarity features) scores **`98.62%` accuracy / `97.23%` balanced accuracy / `97.04%` Macro-F1** (`102/107` Unrelated caught, `685/691` Related caught, Brier `0.0269`) and achieves **`94.99%` accuracy / `96.28%` balanced accuracy / `93.92%` Macro-F1** when evaluated independently strictly inside `Label=0 (Fake)` rows (`n=399`).
4. **Example:** Paired Module B achieves `Within-Fake Unrelated recall = 99.07%` (`106/107`) without relying on Fake/Real label shortcuts, outperforming flat concatenation (`98.12%` / `96.06%`).
5. **Important Point to Remember:** Quote **Macro-F1** and **Balanced Accuracy** especially for imbalanced Module B (`3,451` vs. `536`).

---

## Category D — Explainable AI (XAI)

### D1. What is Explainable AI, how does Module C work, and why aren't influential words factual proof?
1. **Short Direct Answer:** Explainable AI makes model decisions understandable to humans; Module C multiplies each word's TF-IDF score by its Logistic Regression coefficient; these words show statistical model signals, NOT real-world truth.
2. **Easy Explanation:**
   - *English:* Every word in the input gets a weight (`tfidf × coefficient`). Positive contributions push toward the predicted label; negative ones push away. However, a fake-news word might appear simply because a fact-checker wrote "this viral claim on Facebook...".
   - *বাংলা:* XAI মডেলের সিদ্ধান্তের কারণ মানুষের ভাষায় দেখায়। মডিউল C প্রতিটি শব্দের `TF-IDF × কো-এফিশিয়েন্ট` গুণফল বের করে শীর্ষ শব্দগুলো দেখায়। তবে এই শব্দগুলো মডেলের পরিসংখ্যানগত সংকেত মাত্র, কোনো ঘটনার বাস্তব প্রমাণ নয়।
3. **Technical Explanation:** Deterministic exact attribution for linear models (`ml/explain.py`). Preferred over LIME because LIME word deletion perturbs Bangla morphology and yields stochastic variance across runs.
4. **Example:** `ফেসবুকে` has coefficient `-2.839` toward Fake-like because rumor-debunking items mention Facebook frequently—not because mentioning Facebook makes a real news article false!
5. **Important Point to Remember:** Know both reasons for **Coefficient XAI over LIME** (linear exactness/determinism + Bangla morphological safety).

---

## Category E — Software Architecture

### E1. Why FastAPI, React/Vite, and SQLite? How do they connect and handle missing models?
1. **Short Direct Answer:** FastAPI gives fast Python validation + automatic OpenAPI docs; React + Vite preserves the verified existing UI; SQLite gives zero-config local history; if models are missing, the API stays up in `degraded` health and returns HTTP `503` (never inventing scores).
2. **Easy Explanation:**
   - *English:* Frontend sends JSON (`headline`, `content`) to `/api/analyze`; FastAPI checks size limits with Pydantic, runs the loaded `.joblib` models in memory, saves to local SQLite, and returns JSON back.
   - *বাংলা:* ফ্রন্টএন্ড `POST /api/analyze`-এ JSON পাঠায়, FastAPI ইনপুট যাচাই করে মেমোরিতে লোড করা `.joblib` মডেল চালায় এবং ফলাফল লোকাল SQLite-এ সেভ করে রেসপন্স পাঠায়। মডেল না থাকলে ভুয়া উত্তর না দিয়ে ৫0৩ এরর দেয়।
3. **Technical Explanation:** `Predictor.load()` loads artifacts during FastAPI `lifespan`. Empty inputs fail Pydantic validation (`422`); rate limiting triggers `429` (>30/min); unhandled exceptions return generic `500` without leaking paths or tracebacks.
4. **Example:** Opening `http://127.0.0.1:8000/docs` shows live interactive Swagger schemas for every endpoint.
5. **Important Point to Remember:** Be ready to explain why React + Vite was retained instead of rewriting in Next.js (preserving working tested code).

---

## Category F — Experimental Results

### F1. What are the actual accuracies, which model won, and why do models fail?
1. **Short Direct Answer:** On random holdout (`n=798`), promoted **Platt Sigmoid (`fake-real-v3-sigmoid`)** scores **`95.24%`** (`ECE 0.0181`, `Brier 0.0364`; uncalibrated `LogReg C=3.0` ref `95.11%`), `Word+Char` `95.86%`, `Linear SVM` `95.61%`, and Paired `relation-paired-v2` `98.62%` (`97.04%` Macro-F1; `94.99%` / `96.28%` BalAcc inside Fake)—but on unseen canonical publishers, Module A collapses to `29.17%` (`StratifiedGroupKFold(5)` **`50.51%` Pooled OOF** vs `70.18%` mixed-fold mean; `LOGO Facebook Page 2.31%`, `Earki.com 0.19%`), and `within_fake_domain_grouped` drops to `2.23%`.
2. **Easy Explanation:**
   - *English:* Under temporal shift excluding anomalous `ID 1417` (`n=2,447`), `Platt Sigmoid` (`fake-real-v3-sigmoid`) reaches `98.45%` (`ECE 0.0161`) on the clean base split and `Word+Char+LSA(64)` leads holdout at `92.40%` (`SVM 90.68%`, `Word+Char 89.50%`, raw `LogReg C=3.0 87.41%`), staying in production with LogReg calibrated probabilities (`conf < 0.55`). Canonical domain auditing (`22` domains, `Cramér's V = 0.9862`) and 22-domain LOGO (`50.01%` OOF) prove `Facebook Page` (`1,432` Fake) and `Earki.com` (`527` Fake) drive unseen-domain failure.
   - *বাংলা:* র‍্যান্ডম স্প্লিটে প্রোডাকশন `fake-real-v3-sigmoid` ৯৫.২৪% (`ECE 0.0181`; র বেসলাইন ৯৫.১১%, `Word+Char` ৯৫.৮৬%) এবং পেয়ার্ড মডিউল B ৯৮.৬২% (`Within-Fake` ৯৪.৯৯% / BalAcc ৯৬.২৮%)। টাইম-বেজড (`n=2,447`) স্প্লিটে `Word+Char+LSA(64)` ৯২.৪০%, `Linear SVM` ৯০.৬৮% ও র `LogReg C=3.0` ৮৭.৪১% পেয়েছে। তবে ক্যাননিক্যাল সোর্স-গ্রুপড স্প্লিটে স্কোর ২৯.১৭%-এ নেমে আসে (`StratifiedGroupKFold(5)` Pooled OOF ৫০.৫১%, `Facebook Page` LOGO ২.৩১%, `Earki.com` ০.১৯%)।
3. **Technical Explanation:** Canonical source-grouped (`n=2,036`) scores `29.17%` (`49.57%` balanced acc, `22.92%` Macro-F1). Nested `StratifiedGroupKFold(5)` (`logreg_word_balanced`) shows `70.18%` mixed-fold mean but **`50.51%` Pooled OOF** (`35.85%` Macro-F1; `Word+Char 51.39%`), while `5`-fold `GroupKFold` (`78.06%` on `4` mixed folds) averages `50.24%` Pooled OOF. `LOGO` hits `93.41%–98.63%` across `7` mainstream portals vs. `2.31%` `Facebook Page` and `0.19%` `Earki.com` (`50.01%` 22-domain OOF). Long-Fake False-Real rates reach `13.83%` (`13/94`) random / `35.86%` (`142/396`) time on `LogReg C=3.0` (`14.14%` LSA; `72.98%` when truncated `100w`). On isolated `200`-pair swapped-Real articles, binary `relation.joblib` catches `1.5%` alone (`50`-pair stress `6.0%`), whereas non-overwriting 3-way triage & `possible_mismatch_warning` (`0.42` val cutoff) flags **`96.5%`** (`50`-pair `100.0%`) at `2.0%` false alarm.
4. **Example:** A legitimate short breaking-news blurb (`< 25` words) gets a non-overwriting `Short input` status and caution without changing the verdict, and an unrelated English/swapped headline triggers `Possibly Unrelated` + `possible_mismatch_warning` without overwriting `relation_model_prediction`.
5. **Important Point to Remember:** Quote **random, near-dup grouped, time-based excl. `1417`, `StratifiedGroupKFold(5)` Pooled OOF (`50.51%`), canonical grouped (`29.17%`), `LOGO` (`2.31%`/`0.19%`), and disjoint Platt calibration (`ECE 0.1065 -> 0.0181`)**—never hide any confound!

---

## Category G — Limitations & Future Work

### G1. What are the main limitations, publisher generalization behavior, and future improvements?
1. **Short Direct Answer:** Under strict §15 classification, preprocessing, dedup, `ID 1417` exclusion, Isotonic/Platt calibration, validation cutoffs (`0.55`/`0.42`), and `6` prediction statuses are **FIXED**, and paired consistency + overlap warning + SVM/Content-Only artifacts are **MITIGATED**; however, publisher confounding (`22` canonical domains, `Cramér's V = 0.9862`, `29.17%` unseen-domain accuracy), `Earki.com` holding `98.3%` of all `Unrelated` rows, length disparity (`250` vs. `53` words), and `4,000`-row scope remain **DATASET-INTRINSIC / NEEDS NEW HUMAN-LABELLED DATA** (with structured CSV annotation + Cohen's Kappa templates prepared in `ml/annotation_workflow.py` without fabricating labels).
2. **Easy Explanation:**
   - *English:* Because dataset publishers cleanly split Fake vs. Real, code alone cannot solve unseen-publisher generalization without multi-publisher data—instead we canonicalized names, audited LOGO/GroupKFold, upgraded Module B to paired inputs + separate mismatch warnings, and added `<25`-word short-input warnings without altering predictions.
   - *বাংলা:* ডেটাসেটের প্রকাশকরা আলাদা শ্রেণিতে থাকায় শুধু কোড দিয়ে অদেখা প্রকাশক সমস্যার সমাধান হয় না; তবে আমরা প্রকাশক-নাম নর্মালাইজ করে LOGO/GroupKFold অডিট করেছি, পেয়ার্ড Module B ও আলাদা non-overwriting `possible_mismatch_warning` যুক্ত করেছি এবং `<২৫` শব্দের সতর্কতা দিয়েছি।
3. **Technical Explanation:** Future roadmap: (1) curate a multi-publisher balanced external dataset where mainstream outlets contain both Real and verified Fake claims; (2) benchmark BanglaBERT/XLM-R under the exact same canonical grouped, `GroupKFold`, LOGO, and length-controlled protocols; (3) test cross-domain adversarial debiasing.
4. **Example:** Collecting real and fake news from the *same* portal eliminates domain-style shortcuts.
5. **Important Point to Remember:** Honest self-critique paired with quantitative LOGO, length-only, and isolated stress evidence is a strength in a CSE defense.

---

## Category H — Academic & Ethical Questions

### H1. What work was AI-assisted, and how can you reproduce every result?
1. **Short Direct Answer:** AI tools assisted with software implementation, test automation, chart generation, and documentation structuring under full student review; every number is 100% reproducible locally (using pinned `ml/requirements.txt` with `scipy==1.17.1`) by running `ml.audit_dataset`, `ml.annotation_workflow`, `ml.experiments`, `ml.generate_charts`, `pytest` (`49 passed`), frontend unit tests (`7 passed`), `oxlint`/`vite build`, and `run_integration_tests.py` (`45 passed`, **101/101 post-finalization local checks passed** alongside `44` pre-finalization Playwright browser checks).
2. **Easy Explanation:**
   - *English:* I guided the problem selection, official dataset choice, academic positioning, DIU requirements, Priority 1–3 fixes, and verification, and I understand how every module—preprocessing, canonical publisher auditing, paired features, LogReg, FastAPI, React, and tests—works end-to-end.
   - *বাংলা:* কোডিং, টেস্টিং ও ডকুমেন্টেশন তৈরিতে AI সহায়তা নেওয়া হয়েছে (যা একাডেমিক নীতিমালা অনুযায়ী স্বচ্ছভাবে উল্লেখ করা হয়েছে), তবে সম্পূর্ণ সিস্টেম আর্কিটেকচার, ডেটাসেট যাচাই ও প্রতিটি মডিউল আমি নিজে বুঝে ও পরীক্ষা করে যাচাই করেছি।
3. **Technical Explanation:** Reproducibility is guaranteed via fixed `SEED=42`, pinned `ml/requirements.txt` & `backend/requirements.txt`, unaltered `data/raw/*.xlsx` SHA-256 checksums, and deterministic CLI pipelines.
4. **Example:** Running `.\.venv\Scripts\python.exe -m ml.experiments` reproduces `ml/reports/fake_real_evaluation.json`, `length_bias_evaluation.json`, and `relation_evaluation.json` from scratch on an 8 GB RAM Windows 11 CPU laptop.
5. **Important Point to Remember:** Be able to open `ml/preprocess.py`, `ml/features.py`, `ml/experiments.py`, `ml/explain.py`, and `backend/app/api/routes.py` and explain any line calmly.
