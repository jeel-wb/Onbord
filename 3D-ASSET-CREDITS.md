# ONBOARDS — 3D Assets, Vendor Libraries & Design Reference Credits

## Bundled Local Runtime Dependencies (Zero Runtime CDNs)
All browser scripts and fonts are hosted locally under `public/vendor/` and `public/assets/fonts/` (built via `npm run build` / `scripts/build-vendor.js`):

| Asset / Library | Version | License | Usage |
|---|---|---|---|
| **Three.js** (`three`) | `0.170.0` (bundled `three.module.js`, `three.core.js`) | MIT | Real WebGL 3D Ahmedabad campus hero scene (`public/js/hero-3d-campus.js`) |
| **GSAP** (`gsap`) | `3.12.7` (`gsap.min.js`, `ScrollTrigger.min.js`) | Standard GSAP License | Scroll-triggered transitions and motion choreography |
| **Chart.js** (`chart.js`) | `4.4.7` (`chart.umd.js`) | MIT | Live DB-backed Admin KPI sparklines, trend area chart, and category donut chart |
| **DM Sans** (`dm-sans-latin-wght-normal.woff2`) | Local WOFF2 | SIL Open Font License (see `public/assets/fonts/DM-LICENSE`) | Primary UI & body typography |
| **Instrument Serif** (`instrument-serif-latin-400-*.woff2`) | Local WOFF2 | SIL Open Font License (see `public/assets/fonts/Instrument-LICENSE`) | Editorial display headings |
| **Gujarati Fallback** (`Noto Sans Gujarati`, `Shruti`, system-ui) | System | System | Bilingual EN / ગુજરાતી Admin helper labels |

## Original Procedural 3D Geometry
- `public/js/hero-3d-campus.js`: 100% original procedural Three.js WebGL geometry (open 3D book, glowing orbital Ahmedabad ring, floating glass Education/Library/Events cards, and ambient starfield particles). No third-party copyrighted 3D models or scraped textures are used.
- `public/js/mobile-demo-3d.js`: Original interactive 4-scene 3D smartphone demonstration (`DISCOVER -> SELECT -> BOOK -> CONFIRMED`). Note: external Google Flow video generation is not available in this sandbox environment; the interactive 3D DOM/WebGL-styled phone walkthrough provides zero-buffering, reduced-motion-safe parity with illustrative sample booking screens.

## Design Methodology & Open-Source Reference Attributions
- **UNSLOP** (`https://github.com/heydamir/unslop`, CC BY 4.0): Used as a design discipline checklist for deliberate color hierarchy, spacing, typography, and eliminating generic template clutter.
- **HALLMARK** (`https://github.com/Nutlope/hallmark`, MIT): Used as an anti-generic visual audit methodology across desktop, tablet, and mobile screenshots.
- **Astryx** (`https://github.com/meta/astryx`, MIT): Studied for accessible component patterns (ARIA, focus rings, keyboard interactions) adapted to ONBOARDS's native Express + vanilla HTML/CSS/JS stack without migrating to React.
