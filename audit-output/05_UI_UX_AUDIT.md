# 05 — Frontend & UI/UX Audit

**Stack Audited:** React `19.3.1`, React Router `7.18.7`, Vite `8.4.0`, Tailwind CSS `4.3.5`, Recharts `3.11.3`, `oxlint 1.95.0` (`0` warnings / `0` errors on `20` source files).  
**Visual Evidence Reviewed:** [about-v1.png](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/docs/screenshots/about-v1.png), [footer-desktop.png](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/docs/screenshots/footer-desktop.png), [footer-mobile.png](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/docs/screenshots/footer-mobile.png).

---

## 1. Status of Required UI/UX Capabilities

| Capability | Status | Evidence & Exact Behavior Observed |
|---|---|---|
| **Light Mode** | **Implemented (Only Mode)** | Clean `#f8fafc` slate background with white elevated cards (`index.css`), dark hero (`#0b1026`), and dark footer (`bg-ink-950`). |
| **Dark Mode** | **Not Implemented** | Zero `dark:` CSS utilities, zero `prefers-color-scheme` theme overrides, and no dark/light theme switch exists anywhere in `frontend/src/`. |
| **Theme Persistence** | **Not Implemented** | No theme state or `localStorage` theme key exists. |
| **Bangla Language (`bn`)** | **Implemented (Default)** | `i18n.jsx` defaults to `'bn'`, sets `<html lang="bn">`, and translates `Home`, `Analyzer`, `Limitations`, `References`, `History` headers, `Dashboard` KPI headers, and prediction status labels. |
| **English Language (`en`)** | **Partially Unified** | Navbar toggle switches `bn <-> en`; however **many components ignore `useLang()`** (`About.jsx`, `Methodology.jsx`, `Footer.jsx`, `NotFound.jsx`, `HistoryTable.jsx`, `ResultCard`, `RelationCard`, `ExplanationCard`, `UncertaintyBanner`, `ErrorBanner`, `ModelStatusBanner` stay mostly English or fixed bilingual). |
| **Language Persistence** | **Implemented** | Persisted cleanly via `localStorage.getItem('bng-lang')` and synced with `document.documentElement.lang` (`i18n.jsx` L138–144). |
| **Original Headline Preservation** | **BUG FOUND (Backend Persistence Duplication)** | `Analyzer.jsx` submits `{ headline, content }` cleanly. **However**, [routes.py](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/backend/app/api/routes.py#L142-L145) concatenates `content = " ".join([payload.headline, payload.content])` before saving `AnalysisRecord.content` to SQLite. Reloading `/result/:id` from History renders `headline` AND **repeats the same headline inside `content`** (`HistoryTable` excerpt also repeats headline!). |
| **Page Title Preservation** | **Static Only** | `frontend/index.html` sets a fixed `<title>BanglaNewsGuard v1.0 — A Machine Learning-Based Bangla Fake News Detection System</title>`. Navigating between `/analyze`, `/result/:id`, `/methodology`, or `/about` does not update `document.title` dynamically. |

---

## 2. Page-by-Page & Component Audit Findings

### High / Medium UI/UX Issues Identified
1. **`100%` Rounding Leak in `HistoryTable.jsx` & `Dashboard.jsx` (Contradicts `99.9%` Cap):**
   - `ui.jsx` (`formatProbLabel` L105–111) caps confidence labels at `99.9%` (`0.1%` floor) to prevent false `100%` certainty.
   - **However**, [HistoryTable.jsx](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/frontend/src/components/HistoryTable.jsx#L34) (`{Math.round(item.model_score * 100)}%`) and [Dashboard.jsx](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/frontend/src/pages/Dashboard.jsx#L77) (`{Math.round(stats.average_model_score * 100)}%`) **still render `100%`** whenever raw score or average score $\ge 0.995$.
2. **Ephemeral `/result/:id` Reload Data Loss:**
   - [Result.jsx](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/frontend/src/pages/Result.jsx#L22-L42) displays word-level `ExplanationCard`, `RelationCard` overlap/triage details, `UncertaintyBanner`, `model_calibration_method`, and `plain-language summaries` **only from React Router `location.state`**. Refreshing `/result/:id` or opening an entry from `/history` fetches `/api/history/{id}`, where those fields are `null` and lost permanently unless re-analyzed.
3. **Hard Full-Page Reload on `Home.jsx` Secondary CTA:**
   - [Home.jsx](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/frontend/src/pages/Home.jsx#L64) uses `<a href="/dashboard">` instead of React Router `<Link to="/dashboard">`, forcing a full browser reload (which also fails on static hosts lacking SPA fallback rewrites).
4. **Google Fonts Offline Degradation:**
   - `frontend/index.html` loads `Inter`, `Noto Sans Bengali`, and `Plus Jakarta Sans` from `fonts.googleapis.com`. While advertised as "works fully offline", offline environments fall back to Windows system Bangla fonts (`Vrinda`/`Nirmala UI`), causing minor metric/line-height shifts if disconnected.
5. **Browser Blocking `window.confirm()` & Unlocalized Table Headers:**
   - [History.jsx](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/frontend/src/pages/History.jsx#L51-L59) uses native `window.confirm()`, while [HistoryTable.jsx](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/frontend/src/components/HistoryTable.jsx#L9-L13) has English-only headers (`Date`, `News`, `Prediction`, `Score`) and actions (`View`, `Delete`).
6. **Dense Desktop/Mobile Top Nav Wrapping:**
   - [Layout.jsx](file:///C:/Users/RaFi/Downloads/banglanewsguard%20%281%29/frontend/src/components/Layout.jsx#L30-L55) renders `8` route links + `1` language button inside `flex-wrap`. It avoids horizontal overflow at `390px` (verified in Playwright), but wraps vertically on narrow screens without a collapsible menu drawer.

### Verified Strengths
- **Typography & Bangla Rendering:** Crisp Bengali Unicode rendering (`Noto Sans Bengali` + `leading-relaxed`) with zero character clipping across `About`, `Analyzer`, `Result`, and `Limitations`.
- **Responsive Design & Accessibility:** Clean semantic HTML landmarks (`header`, `nav`, `main`, `footer`), `role="progressbar"` with ARIA min/max/now, `role="alert"` / `role="status"`, `prefers-reduced-motion` support (`index.css` L98–104), and clean states (`LoadingSpinner`, `ErrorBanner`, `EmptyState`, `ModelStatusBanner`).
- **v1.0 Branding Consistency (`footer-desktop.png`, `footer-mobile.png`, `about-v1.png`):** Clean contrast, balanced responsive two-column -> stacked mobile footer, clear academic AI disclaimer and dataset attribution.
