# BanglaNewsGuard v1.0 — Documentation Consistency Report (`docs/FYDP_DOCUMENTATION_CONSISTENCY_REPORT.md`)

**Project:** BanglaNewsGuard **v1.0** (`fake-real-v3-sigmoid` & `relation-paired-v2`)  
**Developer:** Md. Rafiul Karim (ID: 241-15-442, DIU CSE FYDP)  
**Authoritative Source of Truth:** `ml/reports/*.json`, `ml/artifacts/*.metadata.json`, and live automated test outputs.

---

## 1. Ground-Truth Values Enforced Across Current Documentation

| Metric / Field | Outdated Stale Claim Replaced | Authoritative Current Value Enforced |
|---|---|---|
| **Live Production Module A** | `fake-real-v2` (raw `C=3.0` LogReg) | **`fake-real-v3-sigmoid`** (`fake_real_production.joblib`, `CalibratedClassifierCV(sigmoid, cv=5)` over `LogReg C=3.0`, SHA `93f254719cd8a32c...`; `fake_real_raw_logreg.joblib` kept explicitly as historical raw baseline) |
| **Disjoint 3-Way Calibration (`train_base=1913 / cal_fit=638 / cal_val=638`)** | Same-split Isotonic (`val ECE 0.0000`, Random Platt `95.49%` / `ECE 0.0104` / `Brier 0.0336`) | Zero-overlap **Platt Sigmoid**: Random `95.24%` Acc, `Brier 0.0364`, `ECE 0.0181` (vs raw `0.1065`), `LogLoss 0.1276`; Time `98.45%`, `ECE 0.0161`; `cal_val LogLoss 0.1020`; sweep `conf=0.55` -> `99.06%` cov / `97.63%` sel acc; `oov_val` `mean 0.1365, p95 0.2407, p99 0.3057, max 0.6078` |
| **Nested `StratifiedGroupKFold(5)` & `22`-Domain `LOGO`** | Mixed-fold averages alone (`69.4%–70.7%`; LOGO `2.59% / 0.38%`) | **`SGKF(5)` Pooled OOF `50.51%`** (`35.85%` Macro-F1; `70.18%` mixed-fold mean; `Word+Char` `51.39%` OOF), **`22`-domain `LOGO` OOF `50.01%`** (`Facebook Page` `2.31%`, `Earki.com` `0.19%`, mainstream `93.41%–98.63%`) |
| **CPU Semantic LSA & Swapped-Real Benchmarks** | Missing `word_char_lsa` / only `50`-pair `100%` | `logreg_word_char_lsa` (`95.24%` rand / `92.40%` time, `14.14%` Long-Fake time miss); `within_fake_domain_grouped` `2.23%`; `200`-pair swapped Real **`96.5%`** hybrid triage (`1.5%` binary ML alone) + `50`-pair `100.0%` warn (`6.0%` ML) |
| **History Storage, UI Cap & Dependencies** | Concatenated `headline + content` in DB `content`; inconsistent `100%` rounding; unpinned SciPy | Separate `headline` & `content` columns + nullable `details_json` (`ALTER TABLE` safe); `99.9%` display cap (`formatConfidencePct`); `scipy==1.17.1`; Vite `--bypass-lock` |
| **QA & Automated Test Counts** | `94/94` (`38` pytest + `41` int + `15` E2E) or `136 passed` (`48` + `44` + `44`) | **`49` pytest + `7` frontend unit + `45` integration = `101/101` post-finalization local checks** (`oxlint 0/0` `24` files, `vite build 459ms` / `308.88 kB` main chunk, preceded by `44` passing `v1.0` Playwright E2E checks) |

---

## 2. Files Synchronized vs. Deliberately Untouched

### Updated Current-System Markdown Docs (`20` files)
- [`README.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/README.md)
- [`TEST-REPORT.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/TEST-REPORT.md), [`docs/TEST-REPORT.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/TEST-REPORT.md), [`docs/results/TEST-REPORT.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/results/TEST-REPORT.md)
- [`docs/API_DOCUMENTATION.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/API_DOCUMENTATION.md), [`docs/DEPLOYMENT_GUIDE.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/DEPLOYMENT_GUIDE.md), [`docs/USER_MANUAL.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/USER_MANUAL.md)
- [`docs/FINAL_PROJECT_COMPLETION_REPORT.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/FINAL_PROJECT_COMPLETION_REPORT.md), [`docs/PROJECT_LIMITATIONS.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/PROJECT_LIMITATIONS.md)
- [`docs/results/CALIBRATION_REPORT.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/results/CALIBRATION_REPORT.md), [`docs/results/MODEL_COMPARISON.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/results/MODEL_COMPARISON.md), [`docs/results/SOURCE_GENERALIZATION.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/results/SOURCE_GENERALIZATION.md)
- [`docs/final-defense/FINAL_PROJECT_REPORT.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/final-defense/FINAL_PROJECT_REPORT.md), [`docs/final-defense/FINAL_DEFENSE_QA.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/final-defense/FINAL_DEFENSE_QA.md), [`docs/final-defense/PROJECT_EXPLANATION_IN_BANGLA.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/final-defense/PROJECT_EXPLANATION_IN_BANGLA.md)
- [`docs/final-defense/presentation/FINAL_DEFENSE_CHECKLIST.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/final-defense/presentation/FINAL_DEFENSE_CHECKLIST.md), [`FINAL_DEFENSE_DEMO_SCRIPT.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/final-defense/presentation/FINAL_DEFENSE_DEMO_SCRIPT.md), [`FINAL_DEFENSE_PRESENTATION_OUTLINE.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/final-defense/presentation/FINAL_DEFENSE_PRESENTATION_OUTLINE.md), [`FINAL_DEFENSE_SLIDE_CONTENT.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/final-defense/presentation/FINAL_DEFENSE_SLIDE_CONTENT.md), [`FINAL_DEFENSE_SPEAKER_NOTES.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/final-defense/presentation/FINAL_DEFENSE_SPEAKER_NOTES.md)

### Updated Editable Office Files (Formatting & Layouts Preserved)
- [`docs/final-defense/BanglaNewsGuard_Final_Project_Report.docx`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/final-defense/BanglaNewsGuard_Final_Project_Report.docx) (`P[21]`, `P[76]`, Table `7`, Table `8`)
- [`docs/final-defense/presentation/BanglaNewsGuard_Final_Defense_Presentation.pptx`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/final-defense/presentation/BanglaNewsGuard_Final_Defense_Presentation.pptx) (Slides `4`, `7`, `12`, `13`, `14`, `20`, `22`)

### Historical Files Annotated (Original Evidence Preserved)
- [`docs/ULTIMATE_PROJECT_AUDIT.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/ULTIMATE_PROJECT_AUDIT.md) — Annotated as the `2026-12-02` historical pre-3-way-calibration optimization snapshot.
- [`docs/UPGRADE_AUDIT.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/docs/UPGRADE_AUDIT.md) — Annotated as the historical pre-upgrade `v0.2.0` repository audit snapshot.
- [`DOCUMENTATION.md`](file:///C:/Users/RaFi/Downloads/banglanewsguard%20(1)/DOCUMENTATION.md) — Preserved untouched as historical `v0.1.0` snapshot (`README.md` already marks it superseded).
- `docs/title-defense/*` — Preserved untouched as Title Phase deliverables.

### PDF Export Notice (Left Untouched)
- `docs/final-defense/BanglaNewsGuard_Final_Project_Report.pdf` and `docs/final-defense/presentation/BanglaNewsGuard_Final_Defense_Presentation.pdf` were **deliberately not overwritten** programmatically to prevent layout/font corruption. Please re-export both PDFs directly from Microsoft Word and PowerPoint using the updated `.docx` and `.pptx` source files before defense submission.
