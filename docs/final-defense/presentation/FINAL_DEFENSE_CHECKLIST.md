# Final Defense Preparation Checklist — Bangla NewsGuard

**Student:** Md. Rafiul Karim (ID: 241-15-442)  
**Supervisors:** Nazia Nuzhat (Lecturer) & Chayti Saha (Lecturer)  

---

## A. Technical Readiness
- [x] Primary dataset `BanglaFakeNews2025 v3` verified intact in `data/raw/` (`2,000` Real + `2,000` Fake).
- [x] Dataset audit complete: `docs/DATASET_AUDIT.md`, `backend/ml/reports/dataset_audit.json`, `backend/ml/reports/dataset_statistics.csv`.
- [x] Trained artifacts present in `ml/artifacts/` (`fake-real-v3-sigmoid` live + calibration alias + raw baseline + comparisons + `relation-paired-v2` + aliases): `fake_real_production.joblib`, `fake_real_calibrated.joblib`, `fake_real_raw_logreg.joblib`, `fake_real_content_only.joblib`, `fake_real_svm.joblib` (`fake_real_svc.joblib`), `headline_consistency.joblib` (`relation.joblib`).
- [x] All `8` evaluation & diagnostic figures generated in `docs/figures/` + tabular CSV & `docs/results/*.md` reports synced (`ml/requirements.txt` pins `scipy==1.17.1`).
- [x] Backend, API migration & ML `pytest` passes (**49 passed, 0 failed**, `25.41s`).
- [x] Frontend unit & navigation tests (`node --test`: **7 passed, 0 failed**), `oxlint` (**0 errors, 0 warnings**, `24` files, `55ms`) and code-split build (`vite build`, `459ms`, `308.88 kB` main bundle, **0 chunk warnings**) pass.
- [x] Cross-platform live integration tests pass (**45 passed, 0 failed**, `14` no-model + `31` real-model via `--bypass-lock`; **101 post-finalization checks passed** alongside `44` passing `v1.0` Playwright UI checks).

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
