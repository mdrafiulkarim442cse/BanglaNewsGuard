# BanglaNewsGuard v1.0 — Frontend Component Inventory

All UI modules reside cleanly inside `frontend/src/components/` and integrate directly with React 19, React Router 7, local `@fontsource` typography, accessible inline SVG visualizations, and the FastAPI API client (`frontend/src/api/client.js`).

## 1. Shell & Brand Components

| Component | Path | Responsibility |
| :--- | :--- | :--- |
| `Layout` | `frontend/src/components/Layout.jsx` | Persistent `260px` desktop sidebar (`aria-label="Main"`), mobile drawer toggle, `72px` sticky frosted topbar, `[data-testid="theme-toggle"]` cycle button, bilingual language switcher, and `Footer` host. |
| `Footer` | `frontend/src/components/Footer.jsx` | Renders `[data-testid="app-footer"]`, locked `Designed & Developed by` / `Md. Rafiul Karim` (`footer-credit-label`, `footer-developer-name`), `BanglaNewsGuard v1.0`, copyright `© 2026 Md. Rafiul Karim. All rights reserved.`, navigation links, and third-party dataset attribution. |
| `SignalLens` | `frontend/src/components/SignalLens.jsx` | CSS 3D optical focal orb & dual orbital rings symbolizing Module A (`fake-real-v3-sigmoid`) and Module B (`relation-paired-v2`). Supports `variant="hero" | "compact"` and `decorative` prop. |
| `HistoryTable` | `frontend/src/components/HistoryTable.jsx` | Bilingual localized tabular history list (`Date`, `News`, `Prediction`, `Score`, `View`/`Delete` actions) shared between `Dashboard.jsx` and `History.jsx`. |
| `HighlightedBanglaText` | `frontend/src/components/HighlightedBanglaText.jsx` | Lossless whole-word Bangla Unicode `<mark>` inline XAI highlighter (`buildHighlightedSegments`) with positive/negative/neutral legend (`XaiHighlightLegend`) and unmapped-token chip fallback. |
| `MethodologyVisuals` | `frontend/src/components/MethodologyVisuals.jsx` | Telemetry visualizations fed from `GET /api/model/metrics`: `DatasetOverviewSection`, `GeneralizationSummaryVisual`, `CalibrationReliabilitySvg`, `ConfusionAndErrorVisual`, and `CandidateComparisonSection`. |

## 2. Shared UI Primitives (`frontend/src/components/ui.jsx`)

| Symbol | Role & Required Attributes |
| :--- | :--- |
| `Icon` | Inline Heroicons-style vector icon switcher (`shield`, `alert`, `chart`, `doc`, `sparkles`, `check`, `search`). |
| `LoadingSpinner` | Accessible status indicator (`role="status"`, `aria-live="polite"`). |
| `ErrorBanner` | Alert banner (`role="alert"`) with optional `onRetry` action. |
| `EmptyState` | Centered placeholder surface with icon, message, and CTA slot. |
| `StatCard` | Metric card with semantic top accent stripe (`indigo`, `rose`, `emerald`, `slate`) and tabular numerals. |
| `ConfidenceBar` | Accessible `role="progressbar"` rendering `formatConfidencePct(score)` capped at `99.9%` (`[data-testid="confidence-pct-label"]`). |
| `ResultCard` | Verdict hero card displaying Fake-like/Real-like prediction badge, `ConfidenceBar`, dual `P(Real)`/`P(Fake)` bars, `Calibrated: sigmoid` badge, `[data-testid="extreme-confidence-note"]` (`>= 0.95`), and `[data-testid="result-ai-disclaimer"]`. |
| `UncertaintyBanner` | Caution banner rendered whenever `uncertainty.uncertain` is truthy (`role="alert"`). |
| `RelationCard` | Module B Paired Consistency + lexical overlap card rendering `Related` / `Possibly Unrelated` / `Insufficient Evidence`, matched/unmatched headline terms & numbers, and non-overwriting mismatch warning (`role="alert"`). |
| `ExplanationCard` | Deterministic linear XAI attribution chips showing tokens that pushed toward vs. against the prediction with exact coefficient weights. |
| `ModelStatusBanner` | Live connection banner driven by `GET /api/health`. |
| `PageHeader` & `PrimaryLink` | Standardized editorial header block and primary teal link CTA. |
