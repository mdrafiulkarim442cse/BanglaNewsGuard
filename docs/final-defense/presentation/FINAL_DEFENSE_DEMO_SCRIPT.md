# Final Defense Live Demonstration Script — Bangla NewsGuard

**Student:** Md. Rafiul Karim (ID: 241-15-442)  
**Target Duration:** 3–4 minutes live demo (or backup screenshot walkthrough if projector/network prevents live launch)

---

## 1. Pre-Demo Preparation (10 Minutes Before Defense)

1. Close heavy background browsers/apps so the 8 GB RAM laptop stays snappy.
2. Start backend and frontend (either double-click `start.bat` in the project root, OR open two terminals):
   - **Terminal 1 (Backend):**
     ```powershell
     cd "C:\Users\RaFi\Downloads\banglanewsguard (1)"
     .\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
     ```
   - **Terminal 2 (Frontend):**
     ```powershell
     cd "C:\Users\RaFi\Downloads\banglanewsguard (1)\frontend"
     npm.cmd run dev -- --host 127.0.0.1 --port 5173
     ```
3. Verify `http://127.0.0.1:8000/api/health` returns `{"status": "ok", "model_loaded": true, ...}`.
4. Clear stale test history if needed via the **সব মুছুন / Clear all** button on `/history` so the demo starts clean.
5. Open Chrome/Edge tabs:
   - Tab 1: `http://127.0.0.1:5173/` (Home)
   - Tab 2: `http://127.0.0.1:8000/docs` (FastAPI OpenAPI Swagger UI)

---

## 2. Step-by-Step Live Walkthrough (12 Mandatory Demo Points)

1. **Application Running & Home Page (`/`):**
   - Show the Bangla-first Home page (`এই বাংলা খবরটি কি সত্য — নাকি ভুয়া-সদৃশ?`).
   - Point out the live `Model ready: Logistic Regression (calibrated: sigmoid) · version fake-real-v3-sigmoid` status banner and live DB count cards.
   - Click the top-right **English** button once to demonstrate instant bilingual switching, then switch back to **বাংলা**.
2. **Navigate to News Analyzer (`/analyze`):**
   - Point out input validation & character counters (`0/500` for Headline, `0/20,000` for Content).
3. **Sample 1 — Valid Real-like Bangla News (using built-in "নমুনা দেখুন / Try a sample" button):**
   - Click **নমুনা দেখুন** (loads verified weather report sample), then click **সংবাদ বিশ্লেষণ করুন**.
4. **Inspect Result Page (`/result/:id`):**
   - Point out **Fake/Real Assessment** card (`সম্ভাব্য সত্য`, class probabilities `P(Real)` / `P(Fake)`).
   - Point out **Headline–Content Consistency** card (`সম্পর্কিত`, independent Module B output).
   - Point out **Explanation** cards (green chips pushing toward prediction, red chips pushing against, plus explicit note that words are model signals, not proof of truth).
   - Point out the mandatory **Important Notice** in Bangla & English.
5. **Sample 2 — Real Dataset Fake-like Sample:**
   - Go back to `/analyze` and paste:
     - **Headline:** `রাজাকারের দল জামায়াত ইসলামীর সাথে এনসিপি জোট করলে আমি পদত্যাগ করব`
     - **Content:** `আসন্ন ত্রয়োদশ জাতীয় সংসদ নির্বাচন উপলক্ষে বাংলাদেশ জামায়াতে ইসলামীর নেতৃত্বাধীন হয়ে ১০ দল জোট বা সমঝোতা করেছে যার মধ্যে রয়েছে জাতীয় নাগরিক পার্টি-এনসিপি। এরই প্রেক্ষিতে জাতীয় নাগরিক পার্টির (এনসিপি) দক্ষিণাঞ্চলের মুখ্য সংগঠক হাসনাত আবদুল্লাহ বলেছেন, ‘রাজাকারের দল জামায়াত ইসলামীর সাথে এনসিপি জোট করলে আমি পদত্যাগ করব’।`
   - Show `সম্ভাব্য ভুয়া` (87% model score) and `সম্পর্কিত` (88% relation confidence), highlighting how the model relies on specific tokens like `সাথে`, `ইসলামীর`, `জামায়াত`.
6. **Sample 3 — Uncertainty / Out-of-Distribution Trigger:**
   - Submit an English or very short text (e.g., `"Breaking alien spaceship spotted"` / `"Short text outside Bangla training data"`).
   - Show the amber **Caution: uncertain result — অনিশ্চিত ফলাফল** banner explaining high OOV rate (`> 50%`) and reminding that confidence is not truth verification.
7. **Error Handling Demonstration:**
   - Click `/analyze` and hit **Analyze** with empty fields -> shows accessible inline validation error (no crash).
   - Optional: show FastAPI `/docs` returning `422` on invalid input (`POST /api/analyze` with `{}`).
8. **Model Information & Limitations (`/methodology` & `/limitations`):**
   - Open `/methodology` showing live metrics from `/api/model/metrics` (`95.24%` calibrated / `95.11%` raw random vs. `29.17%` canonical grouped vs. `50.51%` `StratifiedGroupKFold(5)` Pooled OOF vs. `87.41%` raw / `92.40%` LSA / `98.45%` clean-split Platt time-based excl. `ID 1417`, `Platt ECE 0.1065 -> 0.0181`, `Leave-One-Publisher-Out` `50.01%` OOF, Long-Fake error rates, and `98.62%` Paired Module B / `94.99%` Within-Fake).
   - Open `/limitations` (showing §15 classification tags `FIXED` / `MITIGATED` / `DATASET-INTRINSIC` / `NEEDS NEW HUMAN-LABELLED DATA` / `OUTSIDE SCOPE`) and `/references` showing transparent citations & DOI `10.17632/c6hf7g5f3t.3`.
9. **Analysis History & Dashboard (`/dashboard` & `/history`):**
   - Open `/dashboard` to see live SQLite statistics & donut chart update immediately (consistent `99.9%` display cap across UI cards/tables).
   - Open `/history` (clicking a saved row reloads full XAI, triage, and uncertainty cleanly from separate SQLite `headline`/`content` + `details_json`), delete one single row, or demonstrate **Clear all / সব মুছুন**.

---

## 3. Safe Demonstration Checklist

- [ ] `.venv` exists and contains `uvicorn`, `fastapi`, `scikit-learn==1.5.2`, `scipy==1.17.1`, `joblib`, `pandas`, `openpyxl`.
- [ ] `ml/artifacts/` contains verified `fake_real_production.joblib` (`fake-real-v3-sigmoid`), `fake_real_calibrated.joblib`, `fake_real_raw_logreg.joblib`, `fake_real_content_only.joblib`, `fake_real_svm.joblib` (`fake_real_svc.joblib`), and `headline_consistency.joblib` (`relation.joblib`) on disk.
- [ ] Port `8000` (backend) and `5173` (frontend) are free before launch.
- [ ] Browser zoomed cleanly (100% scale) with `docs/screenshots/` open in an Explorer window as instant fallback.

---

## 4. Troubleshooting Guide During Demo

| Symptom | Fast Fix |
|---|---|
| Backend says `Address already in use` on port 8000 | Run `Get-NetTCPConnection -LocalPort 8000` or restart terminal / pick a free port (`--port 8000` after stopping stray python). |
| Frontend says `Backend unavailable` right after launch | Wait 10–15 seconds for scikit-learn model loading to finish, then refresh browser (`F5`). |
| PowerShell blocks `npm` (`npm.ps1 cannot be loaded`) | Always use `npm.cmd` or double-click `start.bat` from project root. |
| `429 Too many requests` during rapid demo clicks | Built-in rate limiter (30/min); wait 60s or explain it as a security feature! |

---

## 5. Backup Demonstration Plan

If live execution is interrupted (e.g., laptop battery/OS glitch or committee asks to move quickly):
1. Calmly inform the committee: *"To save time, let me show our verified local screenshots and OpenAPI / test logs captured from the live system."*
2. Open the pre-captured screenshots in `docs/screenshots/`:
   - `home-bn.png`, `analyzer.png`, `result.png`, `result-uncertainty.png`, `methodology.png`, `limitations.png`, `references.png`, `dashboard.png`, `history.png`.
3. Show the 5 evaluation figures in `docs/figures/` and `TEST-REPORT.md` proving reproducible verification.
