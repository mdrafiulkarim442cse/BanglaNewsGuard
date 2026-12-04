# BanglaNewsGuard v1.0 — Design Tokens Reference

All palette tokens, typography scales, radii, and elevation rules are defined in `frontend/index.html` and `frontend/src/index.css` using Tailwind CSS v4 `@theme` and root CSS variables activated by `<html class="dark">`.

## 1. Color Palette

### Light Mode (`:root`)
| Token | Hex Value | Usage |
| :--- | :--- | :--- |
| `--bng-bg` | `#F5F7FB` | Primary application canvas background |
| `--bng-surface` | `#FFFFFF` | Card and elevated workspace panel background |
| `--bng-surface-2` | `#F0F4F8` | Inset container, table header, hover surface |
| `--bng-text` | `#172B43` | Primary high-contrast body and display text |
| `--bng-text-2` | `#63748A` | Secondary prose, descriptions, metadata |
| `--bng-border` | `#DFE6EF` | Hairline container borders and dividers |
| `--bng-teal` | `#167C83` | Primary Signal Teal (CTAs, active nav, metrics) |
| `--bng-cyan` | `#24A8B4` | Secondary Signal Cyan (lens glow, progress gradients) |
| `--bng-blue` | `#5978D8` | Atmospheric accent & calibration banners |
| `--bng-violet` | `#8471D8` | Module B Paired Consistency accent |
| `--bng-success` | `#25866E` | Real-like / Related status semantics |
| `--bng-warning` | `#B7791F` | Uncertainty, short-input alerts, disclaimers |
| `--bng-error` | `#B84F55` | Fake-like classification & destructive alerts |

### Dark Mode (`.dark` on `<html>`)
| Token | Hex Value | Usage |
| :--- | :--- | :--- |
| `--bng-bg` | `#0B1422` | Deep slate-navy twilight canvas (no `#000000`) |
| `--bng-surface` | `#142238` | Elevated card background |
| `--bng-surface-2` | `#1A2B42` | Hover surface & nested container background |
| `--bng-text` | `#EDF3FA` | Crisp primary foreground copy |
| `--bng-text-2` | `#A4B3C5` | Secondary metadata & supporting text |
| `--bng-border` | `#2A3C53` | Subtle midnight border contrast |
| `--bng-teal` | `#42C8D3` | Luminous dark-mode Signal Teal CTA & highlights |
| `--bng-cyan` | `#4ADBE5` | Optical highlight accent |
| `--bng-blue` | `#8097FF` | Soft slate-indigo accent |
| `--bng-violet` | `#9B86F5` | Module B violet indicator |
| `--bng-success` | `#34C79B` | Real-like / Related foreground & chart fill |
| `--bng-warning` | `#F2B65D` | Caution & non-verification callouts |
| `--bng-error` | `#F07178` | Fake-like classification & chart fill |

## 2. Typography Stack (`frontend/index.html` + `index.css`)

- **Display Headings (`--font-display`):** `Manrope`, `Hind Siliguri`, `Noto Sans Bengali`, sans-serif
- **UI Body (`--font-sans`):** `Inter`, `Hind Siliguri`, `Noto Sans Bengali`, sans-serif
- **Bangla Editor & Article Prose (`--font-bengali`):** `Hind Siliguri`, `Noto Sans Bengali`, `Inter`, sans-serif (`16px` / `leading-[1.85]` inside `#content`)
- **Telemetry & Code (`--font-mono`):** `JetBrains Mono`, monospace
- **Minimum Readability Guard:** Interactive badges, chips, and eyebrows maintain `>= 12px` (`text-xs`) across desktop and mobile viewports with `tabular-nums` on all scores, counts, and metrics.

## 3. Shared Surface Classes (`frontend/src/index.css`)

- `.card` / `.card-glass` — `rounded-2xl` surface with `--bng-border` and theme-appropriate ambient shadow
- `.btn-primary` / `.btn-ghost` / `.btn-ghost-dark` — `min-h-[42px]` accessible keyboard focus buttons (`focus-visible:ring-2`)
- `.input-field` — High-legibility Bangla/ASCII form control with `focus:ring-2` ring states
- `.chip` — Compact rounded metadata and metric pills
