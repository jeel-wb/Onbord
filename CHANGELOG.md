# CHANGELOG — ONBOARDS

## 2026-12-17 — Midnight Navy, Crimson & Warm Peach Redesign (`ONBOARDS-MIDNIGHT-CRIMSON-REDESIGN.zip`)
- **Unified Brand Color System (`public/assets/css/premium-refresh.css`, `public/assets/css/framer-experience.css`, `public/index.html`, `public/about.html`, `public/js/framer-experience.js`)**:
  - Replaced the previous cobalt/lime & Digital Blue accents across all 17 public HTML pages, all Framer interactive modules, and `src/views/admin.html` with the user-specified 6-color palette:
    - `#161E2F` (Midnight Navy — primary ink, dark hero/footer/preloader base)
    - `#242F49` (Slate Navy — raised dark surfaces, dark overlays)
    - `#384358` (Steel Navy — secondary text, muted borders, inactive nodes)
    - `#FFA586` (Warm Peach — luminous dark-surface accent, ticker, active indicators)
    - `#B51A2B` (Crimson Red — primary CTA, interactive brand accent, KPI callouts; 6.38:1 contrast with white)
    - `#541A2E` (Deep Burgundy — primary CTA hover, dark gradient stop, rich badges; 12.4:1 contrast with white)
  - Harmonized light surfaces to warm alabaster (`#FAF7F5`), pure white cards (`#FFFFFF`), and soft peach tints (`#FFF3EE` / `#FFE2D6`).
  - Added protective light pill framing for `onbord-logo.png` whenever placed on dark surfaces (preloader/footer) so the dark wordmark maintains crisp contrast.
  - Updated the Live Token Studio swatches, SVG Wave Journey path/nodes, Inspect Mode highlights, Before/After slider, Learning Plan Builder, Terminal FAQ prompt, and About page inline colors to match the unified palette.
  - Added responsive breakpoints down to `320px` and `360px` alongside `prefers-reduced-motion: reduce` fallbacks and Gujarati script line-height support (`Noto Sans Gujarati`).
- **Backend, Routes, Auth & Database**:
  - Zero breaking changes to Express routes, API contracts, CSRF/session security, SQLite/PostgreSQL schemas, or Student/Institute/Admin dashboard logic.
  - Verified `17/17` integration tests and `5/5` static/HTTP audit checks passing.

## 2026-12-16 — Premium Visual Refresh (`ONBOARDS-PREMIUM-REDESIGN.zip`)
- Added `public/assets/css/premium-refresh.css` as a visual layer across all 17 public pages and `src/views/admin.html`.
- Preserved HTML structure, JavaScript interactions, API hooks, routes, authentication, database code, and dashboard behavior.

## 2026-12-15 — Complete Framer-Reference Transformation (`ONBOARDS-FRAMER-EXPERIENCE-FINAL.zip`)
- Added `public/assets/css/framer-experience.css` and `public/js/framer-experience.js` across all 17 public HTML pages and `src/views/admin.html`.
- Implemented interactive homepage modules (3D wordmark & perspective carousel, Physics Category Toolbox, 5-Stop SVG Wave Journey, Listing Inspect Mode, Before/After Comparison Slider, Learning Plan Builder, Searchable Terminal FAQ, Interactive Spotlight Footer).
- Redesigned `public/about.html` to the two-column editorial layout (note: `about.html` intentionally uses `framer-experience.css` + `premium-refresh.css` and does not load the standalone `about-3d.js` Three.js scene).
