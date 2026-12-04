# Reproducibility Manifest — BanglaNewsGuard v1.0

**Deterministic Random Seed:** `42`  
**Verification Run Timestamp:** `2026-12-03T20:42:52Z` (`2026-12-04 02:44 AM +06:00`)

---

## 1. Runtime Environment & Core Pinned Dependencies

- **OS:** Windows (`BanglaNewsGuard-1.0.0`)
- **Python Environment:** Local `.venv` (`scikit-learn==1.5.2`, `scipy==1.17.1`, FastAPI, Pydantic, SQLAlchemy 2.x, SQLite WAL mode)
- **Frontend Build Stack:** React `19.3.1`, React Router `7.18.7`, Vite `8.4.0`, Tailwind CSS `4.3.5`, Vitest `5.1.2`, `oxlint`, locally bundled `@fontsource/{manrope,hind-siliguri,inter,jetbrains-mono}`

---

## 2. Verified Raw Dataset SHA-256 Digests

| File | Rows | SHA-256 Digest |
|---|---:|---|
| `data/raw/Bangla_Real_News_Dataset.xlsx` | 2,000 | `e0cc6d5a9522ab738c0ea8f7ebb95e1a54fa2c7ef5e84b81344442dbdf5dac4e` |
| `data/raw/Bangla_Fake_News_Dataset.xlsx` | 2,000 | `95d6cf3782cb4884df1cfb4665b56b4c5fafe4a4ff2e50d5e0e0c645800a7009` |

---

## 3. Regenerated Production & Experimental Artifacts (`ml/artifacts/`)

| Artifact Filename | Size (Bytes) | SHA-256 Digest | Role | Round-Trip Verified |
|---|---:|---|---|---|
| `fake_real_production.joblib` | 1,816,390 | `b9dc384160a2a6bae2e4dc776fce379f07bd2fda2696c935d479d9ced4d14bee` | Active Module A (`fake-real-v3-sigmoid`) | Yes (`true`) |
| `fake_real_calibrated.joblib` | 1,816,390 | `b9dc384160a2a6bae2e4dc776fce379f07bd2fda2696c935d479d9ced4d14bee` | Alias matching production artifact | Yes |
| `fake_real_raw_logreg.joblib` | 1,173,569 | `7a04601a65b5639fc6f3e7fe4ad91b4a086fae7a743d7231beb18c602511e8cf` | Uncalibrated reference baseline | Yes |
| `fake_real_content_only.joblib` | 1,173,025 | `41077ccd5b385c6328cb5ba6a5f4705270a8f5b08bbf755aab8c8c475635ca1e` | Content-only ablation artifact | Yes |
| `fake_real_svc.joblib` / `fake_real_svm.joblib` | 1,173,485 | `695c405926d07ae786606a993c81185fd29c07e7ee7b3b77a5de40b4d07aa630` | LinearSVC ablation artifact | Yes |
| `fake_real_word_char_lsa.joblib` | 14,235,490 | `6a17bf20e61ecb80a23ed43716f3a3050bef8bdcf68cff6b0a4b2c70aa912efe` | Experimental dense LSA candidate | Yes (`true`) |
| `relation.joblib` / `headline_consistency.joblib` | 2,747,117 | `e9b814c07eca2340b3e280d7f3e4d5a0ccfe120fc8b52c8769d9e53feb7bb420` | Active Module B (`relation-paired-v2`) | Yes |

---

## 4. Exact Reproduction Commands

```powershell
# 1. Regenerate all evaluation JSONs, leak-free calibration tables & Joblib artifacts
.\.venv\Scripts\python.exe -u -m ml.experiments

# 2. Run full backend + ML test suite
.\.venv\Scripts\python.exe -m pytest backend/tests tests -v

# 3. Run frontend unit, branding, parity, lint & bundle checks
cd frontend
npm.cmd run test
npx.cmd vitest run
npm.cmd run lint
npm.cmd run build

# 4. Run full-stack integration & headless Microsoft Edge E2E tests
npm.cmd run integration
$env:PLAYWRIGHT_CHANNEL='msedge'; npm.cmd --prefix tests\e2e test
```
