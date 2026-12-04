# BanglaNewsGuard v1.0 — Frontend Visual & UX Design Specification

**Project:** BanglaNewsGuard — An Explainable Machine Learning-Based Bangla Fake News Detection System  
**Type:** Final Year Design Project (FYDP) · Department of Computer Science and Engineering (CSE), Daffodil International University  
**Developer Credit:** Designed & Developed by Md. Rafiul Karim (`Student & Project Developer`)  
**Academic Supervision:** Nazia Nuzhat (`Lecturer`, `Supervisor`) & Chayti Saha (`Lecturer`, `Co-Supervisor`)  

---

## 1. Visual Philosophy & 70 / 20 / 10 Composition Balance

BanglaNewsGuard adopts a **70% Research Usability / 20% Optical Intelligence Identity (`SignalLens`) / 10% Restrained Motion** hierarchy designed for clarity during live academic thesis demonstrations and extended Bangla reading:

- **70% Research Usability:** High-contrast light (`#F5F7FB` canvas / `#FFFFFF` elevated cards) and deep twilight slate-navy dark (`#0B1422` canvas / `#142238` cards) surfaces with clean `1px` borders (`#DFE6EF` / `#2A3C53`), large generous Bengali typography (`Hind Siliguri` + `Noto Sans Bengali`), and `tabular-nums` alignment across all calibration tables and probabilities.
- **20% Optical Signal Identity:** `frontend/src/components/SignalLens.jsx` introduces a CSS 3D layered refraction lens centerpiece representing dual-pipeline screening (Fake/Real style classification + Paired Headline–Content consistency) with zero WebGL or external 3D asset bloat.
- **10% Restrained Motion:** Smooth entrance transitions, calm horizontal scanning overlays during live inference, and full `prefers-reduced-motion: reduce` support.

## 2. Shell Architecture & Responsiveness

- **Desktop (`>= 1024px`):** Fixed `260px` persistent left navigation sidebar (`Layout.jsx`), `72px` sticky frosted top header with theme (`Light` / `Dark` / `System`) and language (`বাংলা` / `English`) controls, scrollable `max-w-6xl` analytical canvas, and institutional `Footer.jsx`.
- **Tablet & Mobile (`< 1024px`):** Single-tap collapsible navigation drawer in `Layout.jsx`, zero horizontal overflow, simplified `SignalLens` geometry below `640px` (secondary orbits/badges hidden), and horizontally scrollable data tables (`overflow-x-auto`).

## 3. Data Honesty & Calibration Rules

- Confidence probabilities displayed in the UI (`formatConfidencePct`) are **capped at `99.9%`** and backed exclusively by live `/api/analyze`, `/api/model/metrics`, `/api/statistics`, and `/api/history` endpoints.
- All statistical outputs display explicit non-verification notices clarifying that statistical pattern matching never proves independent factual truth.
- `Designed & Developed by` / `Md. Rafiul Karim` attribution remains immutable and visually separated from `Academic Supervision`.
