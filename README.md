# ONBOARDS — Ahmedabad Education & Events Platform (Billboard Redesign Edition)

ONBOARDS is an Ahmedabad-first discovery and booking platform for **Education** (Institutes, Tuitions, Skill Courses) and **Events** (Workshops, Libraries, Hackathons, Seminars) across **66 Ahmedabad localities**.

This edition preserves the complete Node.js/Express backend, SQLite + PostgreSQL compatibility, Render production fixes, authentication, role isolation, Student & Institute Portals, Admin Control Center, and existing database records — while removing promotional KidzCamp banners from the visible homepage and introducing the signature **Ahmedabad Outdoor Billboard (`@onbords`)** scroll experience.

## What Changed in This Redesign
- **KidzCamp Promo Removed (Visible UI Only)**: Removed the `ONBOARDS × KidzCamp • Ahmedabad Only` badge, `Explore Kids Hub`, `Plan a Birthday`, and KidsCamp/Playzones/Birthday nav links from `public/index.html`. Backend routes and existing database records remain completely untouched.
- **Signature Outdoor Billboard (`@onbords`)**:
  - Realistic steel-framed Ahmedabad twilight hoarding (`public/assets/css/onboards-billboard.css` & `public/js/onboards-billboard.js`) with catwalk lip, 4 LED floodlights, subtle 3-sheet vinyl seams, twin columns (desktop/tablet) / monopole (mobile), skyline silhouette, and exact **`@onbords`** handle on the bottom fascia bar.
  - Real DOM typography + real photography (no AI-distorted text inside images).
  - 4 interactive storytelling beats (`01 • ONBOARDS`, `02 • Education`, `03 • Events`, `04 • How Booking Works`) with progress indicator, functional CTAs, desktop 2.5D pointer tilt, and a lightweight **Three.js** (`public/vendor/three/three.module.js`) twilight particle backdrop that pauses off-screen and respects `prefers-reduced-motion`.
- **Chitra-Inspired Editorial Scroll Journey**:
  - Expanding circular video mask (`#ob-cinema-section`) over oversized outlined `ONBOARDS • AHMEDABAD` typography using `/assets/videos/student-library-hero.mp4`.
  - Offset staggered 4-card category gallery (`#ob-editorial`) with `GSAP ScrollTrigger` parallax.
- **Interactive 5-Step Booking Timeline (`#jb-process`)**:
  - Replaced the plain "Five steps from search to seat" layout with an interactive 5-step visual timeline (`01 Discover` → `02 Availability` → `03 Select Slot` → `04 Sign In` → `05 Confirmed`) with crisp SVG icons, spotlight detail panel, and clean floating-dock clearance.
- **High-Contrast & Responsive Fixes**:
  - Enforced accessible dark-on-mint (`#051F20` on `#DAF1DE`) and white-on-forest (`#FFFFFF` on `#051F20`) contrast across buttons, billboard slides, and footer social pills.
  - Fixed tablet single-row top navigation (`white-space: nowrap`), mobile vertical billboard photo framing, and dock horizontal scrollbar hiding.
  - Zero Google Fonts (`fonts.googleapis.com` = 0); all fonts and vendor scripts are self-hosted.

## Reference Techniques Adapted
- **Outdoor Billboard Architecture**: Built natively from the supplied Ahmedabad hoarding reference photos using crisp HTML/CSS geometry, real photography, and real DOM typography.
- **Scroll-Driven Scene Storytelling**: Adapted the continuous scroll-choreographed storytelling approach (from `scroll-world` principles) using native **GSAP ScrollTrigger** + **Three.js** ES modules + CSS 2.5D fallback (no external Higgsfield/Monid CLI dependency required at runtime).
- **Editorial Motion Language**: Inspired by the Chitra Publicity recording (expanding circular video mask, oversized outlined display headings, offset parallax photography gallery), reinterpreted completely in ONBOARDS' forest-green/ivory identity with original assets.

## Windows Setup (Local Development)

1. Extract the ZIP to a short path (e.g., `C:\onboards\`).
2. Open **PowerShell** or **Command Prompt** inside the extracted folder:
   ```powershell
   npm install
   copy .env.example .env
   npm run db:init
   npm run create-admin
   npm start
   ```
3. Open your browser at:
   - Public site: `http://localhost:3000`
   - Admin Control Center: `http://localhost:3000/control-center-9f4a8c2e` (or your configured `ADMIN_SECRET_PATH`)
   - Health check: `http://localhost:3000/api/health`

## Environment Variables (SQLite vs PostgreSQL / Render)

- **SQLite (default local dev)**: Leave `DATABASE_URL` empty in `.env`. Data persists under `data/onboards.db`.
- **PostgreSQL (Render / Production)**: Set `DATABASE_URL=postgres://...` and `NODE_ENV=production`.
  - Safe, idempotent, additive migrations (`ALTER TABLE ... ADD COLUMN IF NOT EXISTS`) run automatically on startup for both KidzCamp and Admin Portal schemas without dropping or resetting existing records.
  - Express `trust proxy` is set to `1` for Render's proxy topology so `express-rate-limit` runs cleanly without `ERR_ERL_UNEXPECTED_X_FORWARDED_FOR`.
- **Security**: Always replace `OTP_SECRET` and `ADMIN_SECRET_PATH` with strong production values before deploying.

## Upgrading an Existing Installation
Back up your existing `.env` and `data/` folder before extracting. Restore them into the new directory, then run `npm install` and `npm start`. Additive migrations preserve all existing users, bookings, listings, and admin accounts.

## Automated Verification Suites
```bash
node tests/integration.test.js
node tests/security-privacy.test.js
```
Latest verified run: **17/17 integration tests passed**, **9/9 security & privacy tests passed**.

## Notes on Pre-Launch Verification
- Automated suites run against SQLite; headless Chromium QA verified Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`) with **0 console errors** and **0 HTTP >=400 requests**.
- Before public launch, test against your live Render PostgreSQL instance, test on real iOS/Android phones, configure live SMTP credentials for OTP/guardian consent emails, and have legal counsel review `public/terms.html` and `public/privacy.html`.
