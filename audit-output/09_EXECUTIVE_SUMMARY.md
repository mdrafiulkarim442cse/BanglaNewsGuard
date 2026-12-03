# 09 — Executive Summary (For Student & Project Supervisor)

**Project:** BanglaNewsGuard v1.0 (`1.0.0`)  
**Title:** *"Design and Development of an Explainable Bangla News Analysis System for Fake-News Classification and Headline–Content Mismatch Detection"*  
**Developer:** Md. Rafiul Karim  
**Audit Date:** 2026-12-03 (`upgrade/thesis-reliability` branch, commit `74ae5e0`)

---

## 1. Plain-Language Verdict: Where BanglaNewsGuard Stands Today

BanglaNewsGuard v1.0 is a **well-engineered, honest, locally working academic software application** that already goes far beyond typical undergraduate machine-learning demos. Instead of hiding data biases behind a single inflated `95%` accuracy number, the system explicitly audits duplicate leakage, calibrates probabilities without test leakage (`Platt Sigmoid`, lowering `ECE` from `0.1065` to `0.0181`), exposes word-level linear explanations, runs cleanly on an `8 GB` CPU laptop in **`~65 ms` per article**, and honestly warns users that statistical screening is **not fact-checking**.

At the same time, this independent read-only audit found **important statistical limits caused by the public dataset** as well as **specific engineering, security, UI, and deployment bugs** that should be addressed clearly before public hosting or further upgrades.

---

## 2. Verified Strengths (What Works Very Well)

1. **Methodological Integrity & Transparency:**  
   - Original `BanglaFakeNews2025 v3` Excel files (`4,000` rows, `DOI: 10.17632/c6hf7g5f3t.3`) are untouched.
   - Publisher/metadata columns (`Domain`, `Source`, `F-Type`, `Relation`, `Article ID`) never enter model features.
   - Calibration (`train_base=1913 / cal_fit=638 / cal_val=638`, `fit_eval_overlap_count=0`) and group-aware inner hyperparameter tuning are cleanly isolated.
2. **Whole-Word Bangla NLP & Hardware Efficiency:**  
   - Custom regex `[\w\u0980-\u09FF]+` fixes scikit-learn's Bangla vowel-sign fragmentation, achieves **`428 ms` model cold-load**, **`65.34 ms` mean inference latency**, and uses only **`172.88 MB` RAM** on an `Intel Core i5-1240P / 7.68 GB RAM` laptop.
3. **Rule + Model Hybrid Catch for Headline Mismatch:**  
   - Combining `relation.joblib` with Bangla suffix-stem/digit lexical overlap catches **`96.5%`** (`193/200`) of mismatched Real headlines (with only `2.0%` false alarms).
4. **Modern Frontend & Verified Core Suite:**  
   - React `19.3.1` + Vite `8.4.0` + Tailwind CSS `4.3.5` UI has **`0` lint errors (`oxlint`)**, **`0` npm vulnerabilities**, responsive `v1.0` academic branding/footer (`About.jsx`, `Footer.jsx`), and **`48 / 48` passing `pytest` tests**.

---

## 3. Critical Honest Limitations (For Academic Defense Readiness)

1. **Unseen-Publisher Collapse Is Dataset-Intrinsic (Cannot Be Fixed by Code Alone):**  
   - In `BanglaFakeNews2025 v3`, **`Facebook Page` (`1,432`) and `Earki.com` (`527`) make up `97.95%` of all Fake articles** (`Cramér's V = 0.9862`). Because the dataset partitions outlets by label, in-domain accuracy (`95.24%` Random) drops to **`50.51%` Pooled OOF (`StratifiedGroupKFold(5)`)** and **`29.17%` (`GroupShuffleSplit`)** on completely unseen publishers.
   - Furthermore, Real articles are much longer than Fake ones (`253` vs `53` median words), letting a length-only baseline reach `82.96%`.
2. **Supervised Relation Model Relies on `Earki.com` Satire Rather Than Semantic Mismatch:**  
   - `98.32%` (`527/536`) of `Unrelated` labels belong to one satire site (`Earki.com`) and `0` Real news rows are `Unrelated`. Consequently, the supervised classifier `relation.joblib` alone detects only **`1.5%`** of swapped-Real mismatched headlines — the deterministic Bangla overlap triage rule (`overlap < 0.42`) is doing nearly all real mismatch detection (`96.5%`).
3. **High Confidence Scores (`99.6%`) Mean Statistical Style Match, Not Factual Proof:**  
   - Platt calibration is empirically well-calibrated *within the dataset distribution* (`99.1%` actual rate in the `0.9–1.0` bin), which is why extreme linear margins score `>99%` even when average dataset accuracy is `~95%`. However, this assumes incoming text resembles training outlets and **does not verify factual truth**.

---

## 4. Concrete Code, Security & UX Bugs Found in This Audit

1. **Security & Install Risks in Python Dependencies:**
   - Pinned `fastapi==0.115.6` locks `starlette==0.41.3`, which carries **`14` OSV advisories** (`7` GHSAs, including Host header path poisoning & DoS vectors).
   - `ml/requirements.txt` does **not** pin `scipy`, while PyPI now serves `scipy 1.18.1` and `scikit-learn 1.5.2` warns that `SciPy 1.18` removes L-BFGS-B options used by `LogisticRegression` (`DeprecationWarning` observed). Plus upgrading `scikit-learn` (`1.9.1`) breaks unpickling unless all `.joblib` models are retrained.
2. **UI & History Bugs:**
   - While `ResultCard` caps confidence display at `99.9%`, **`HistoryTable.jsx` (`L34`) and `Dashboard.jsx` (`L77`) still show `100%`** via `Math.round(score * 100)%`.
   - `routes.py` (`L142`) saves `headline + " " + content` into SQLite `content`, **duplicating the headline inside the body** when reloaded from History, and word-level explanations/triage details disappear when revisiting `/result/:id`.
   - `Home.jsx` (`L64`) uses `<a href="/dashboard">` (full reload instead of SPA `<Link>`); Dark Mode does not exist; secondary pages are not localized to Bangla when `BN` is active.
3. **Vite `8.4.0` Integration Test Conflict:**
   - `scripts/run_integration_tests.py` fails (`0/2`) whenever the user's Vite dev server (`:5173`) is already running because Vite `8.4.0` enforces a project `command-lock` unless `--bypass-lock` is passed.
4. **Cloud Deployment Gaps (Vercel):**
   - Not yet ready for public Vercel deploy: `vercel.json` lacks SPA `rewrites` (direct route refresh -> `404`), `.vercelignore` excludes `data/` (breaking `Load Sample`), `/tmp` SQLite wipes history across serverless restarts, and `DELETE /api/history` has no authentication.
5. **Minor Documentation Drift:**
   - Secondary docs (`API_DOCUMENTATION.md`, `FINAL_PROJECT_REPORT.md`, `DEPLOYMENT_GUIDE.md`, defense slides) still cite `fake-real-v2` and older test counts in places alongside the `v1.0` headers.

---

## 5. Recommended First Actions (Student & Supervisor Guide)
1. **Immediate Engineering Polish (`P0`):** Pin `scipy==1.17.1` (or bump FastAPI + ML stack together with clean retrain), upgrade `fastapi`/`starlette`, pass `--bypass-lock` in `run_integration_tests.py`, cap `HistoryTable`/`Dashboard` at `99.9%`, save `payload.content` cleanly without prepending `headline`, and sync remaining `fake-real-v2` references in defense docs.
2. **Primary Scientific Contribution (`P1`):** Use the ready `data/annotations/` workflow (`ml/annotation_workflow.py`) to collect balanced Fake & Real articles across *shared* Bangla outlets and non-satire mismatched headline pairs — this is the single upgrade that unlocks true unseen-publisher generalization and justifies future quantized `BanglaBERT` (`onnxruntime` CPU) experiments.
