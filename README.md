# ONBORD — Advanced Creative Animation Upgrade (`ONBORD-ANIMATION-ENHANCED`)

ONBORD is a hyper-local education discovery platform for **Ahmedabad, Gujarat**, connecting Students, Parents, and Colleges & Institutes across **66 Ahmedabad neighbourhoods** and **5 curated education streams** (**Tuition**, **Course**, **Event**, **Institution**, and **Other**).

This release preserves 100% of ONBORD's approved design, palette, typography, data, filters, and multi-page functionality while upgrading the motion architecture with Manhar Creatives-inspired card interactions, layered 3D WebGL depth, and scroll choreography.

## Modular Animation Architecture (`js/animations/` + `js/onbord-3d.js`)

- `js/animations/motion-core.js`: Centralizes `prefers-reduced-motion` + `#reduce-motion-btn` sync, fine-pointer detection, and the top `#scroll-progress-bar` indicator.
- `js/animations/scroll-animations.js`: Animated counters on `.facts strong` (`65`, `5`, `30`), staggered section entrances (`.category-chip-card`, `.area-pill-btn`, `.exp-card`, `.auth-card`), and `.split-media` clip-path reveals.
- `js/animations/card-effects.js`: Single delegated pointer-position 3D perspective tilt + cursor-following radial spotlight (`--mx`, `--my`) + counter-parallax media zoom on `.listing-card`, `.category-chip-card`, `.pcard`, `.exp-card`, and `.auth-card`, plus `MutationObserver` cascade on `#listings-grid` when filters update.
- `js/animations/interaction-effects.js`: Delegated magnetic pull on `.btn` and `.pill-book` (desktop fine pointers only), bounded so clicks and touch interactions are never obstructed.
- `js/onbord-3d.js`: Dual-layer WebGL1/WebGL2 3D geodesic lattice + 5 orbiting 3D stream octahedra, scroll-linked 3D camera zoom & rotation, layered hero text depth, automatic 2D-projected 3D Canvas fallback, and `IntersectionObserver` + `visibilitychange` offscreen pausing.

## How to Run Locally

```bash
cd ONBORD-ANIMATION-ENHANCED
python3 -m http.server 8000
```

Open `http://localhost:8000` in your browser.

## Verification Notes

- `node --check` passed on all 12 JavaScript files with zero syntax errors.
- Static link and asset integrity audit across all 9 HTML pages found `0` missing local references.
- Headless Chromium inside the build container could not render pages due to container sandbox restrictions, so final live visual/pointer verification across desktop (`1920`–`1024px`) and mobile (`768`–`360px`) viewports should be run locally via `python3 -m http.server 8000`.
