# BanglaNewsGuard v1.0 — Motion & Animation Specification

BanglaNewsGuard reserves motion exclusively for optical clarity, active analysis state feedback, and smooth spatial hierarchy transitions (`~10%` of the overall visual system).

## 1. Keyframe Catalog (`frontend/src/index.css`)

| Keyframe | Target Class | Duration & Timing | Purpose |
| :--- | :--- | :--- | :--- |
| `fade-up` | `.animate-fade-up`, `-1`, `-2`, `-3` | `0.24s cubic-bezier(0.22, 0.8, 0.35, 1)` (`0s`–`0.15s` stagger) | Crisp entrance for page headers, summary cards, and banners. |
| `bng-float-lens` | `.bng-lens-core` | `8s ease-in-out infinite` (`±7px` Y) | Gentle optical breathing motion for the Hero Signal Lens. |
| `bng-spin-slow` | `.bng-halo-dashed` | `32s linear infinite` | Slow peripheral calibration ring rotation. |
| `bng-orbit-drift` / `b` | `.bng-orbit-one`, `.bng-orbit-two` | `14s` / `16s ease-in-out alternate` | Subtle parallax tilt of dual module tracks. |
| `bng-scan-beam` | `.bng-lens-beam`, `.bng-scan-line` | `3.8s` (lens) / `1.6s` (analyzer overlay) | Horizontal scanning sweep symbolizing active token evaluation. |

## 2. Mobile Simplification & Reduced-Motion Compliance

- **Mobile (`@media (max-width: 640px)`):** `.bng-lens-badge` tags hide cleanly, scene scales to `max-width: 300px`, and `.bng-orbit-two` / `.bng-halo-dashed` animations stop to conserve battery and keep viewport chrome uncluttered.
- **Reduced Motion (`@media (prefers-reduced-motion: reduce)`):** Disables all keyframes (`animation: none !important`) across entrance reveals, `SignalLens` orbits/float/beams, and the Analyzer scanning overlay sweep, and sets `html { scroll-behavior: auto; }`.
- **Recharts Stability:** `Dashboard.jsx` renders its `Pie` donut with `isAnimationActive={false}` for deterministic accessibility and crisp instant paint during thesis demos.
