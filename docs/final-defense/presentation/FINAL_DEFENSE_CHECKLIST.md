# Final Defense Preparation Checklist — Bangla NewsGuard

**Student:** Md. Rafiul Karim (ID: 241-15-442)  
**Supervisors:** Nazia Nuzhat (Lecturer) & Chayti Saha (Lecturer)  

---

## A. Technical Readiness
- [x] Primary dataset `BanglaFakeNews2025 v3` verified intact in `data/raw/` (`2,000` Real + `2,000` Fake).
- [x] Dataset audit complete: `docs/DATASET_AUDIT.md`, `backend/ml/reports/dataset_audit.json`, `backend/ml/reports/dataset_statistics.csv`.
- [x] Trained artifacts present in `ml/artifacts/` (`5` required models + compatibility aliases): `fake_real_production.joblib`, `fake_real_calibrated.joblib`, `fake_real_content_only.joblib`, `fake_real_svm.joblib` (`fake_real_svc.joblib`), `headline_consistency.joblib` (`relation.joblib`).
- [x] All `8` evaluation & diagnostic figures generated in `docs/figures/` + tabular CSV & `docs/results/*.md` reports synced.
- [x] Backend & ML `pytest` passes (**38 passed, 0 failed**, `10.24s`).
- [x] Cross-platform live integration tests pass (**41 passed, 0 failed**).
- [x] Frontend `oxlint` (**0 errors, 0 warnings**, `123ms`) and code-split build (`vite build`, `466ms`, `299.57 kB` main bundle, **0 chunk warnings**) pass.
- [x] Browser UI checks pass (**15/15 passed**, **94 total automated checks**) and live screenshots updated in `docs/screenshots/`.

## B. Academic Documents & Presentation
- [x] Title Phase Report (`BanglaNewsGuard_Title_Phase_Evaluation_Report.docx/.pdf`) & Slides (`BanglaNewsGuard_Title_Phase_Presentation.pptx/.pdf`) ready.
- [x] Final Project Report (`docs/final-defense/FINAL_PROJECT_REPORT.md`, `.docx`, `.pdf`) with Chapters 1–9 + Preliminary Pages + References.
- [x] Final Defense PowerPoint (`BanglaNewsGuard_Final_Defense_Presentation.pptx` + `.pdf`) visually checked.
- [x] Speaker Notes, Outline, Demo Script, Viva Q&A (`FINAL_DEFENSE_QA.md`), and Bangla Mentor Guide (`PROJECT_EXPLANATION_IN_BANGLA.md`) ready.
- [ ] Print bound/printed copies per department notice and review Supervisor/Examiner signature pages.
- [ ] Rehearse 12-minute talk aloud with timer and practice live demo 2–3 times before defense day.

## C. Things to Bring on Defense Day
- [ ] Laptop charged + charger + offline copy of repo & slides on USB drive.
- [ ] Printed copies of the report (check DIU notice whether hardbound/spiral/printed copy is required).
- [ ] PowerPoint `.pptx` + backup `.pdf` copy ready on desktop.
- [ ] Student ID card and formal attire.
