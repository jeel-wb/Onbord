# ONBOARDS — Ahmedabad Education & Events Booking Platform

ONBOARDS is an Ahmedabad-first marketplace for **Education** (courses, tuition, trial/demo classes, institutes, library/reading-room seats) and **Events** (workshops, seminars, campus activities). It preserves the complete Node.js/Express + SQLite/PostgreSQL backend, authentication, CSRF protection, 66 Ahmedabad localities, and section order while delivering a real Three.js WebGL 3D hero, an interactive 4-step 3D Mobile Demonstration, privacy-by-design age/guardian consent & opt-in analytics, and a redesigned CCC-friendly Admin Workspace.

## Key Capabilities
- **Public 3D & Editorial Experience**:
  - Real WebGL Three.js 3D hero (`public/js/hero-3d-campus.js`) with pointer/touch/scroll camera arc, DPR clamp, offscreen pause, and `prefers-reduced-motion` static fallback.
  - 4-scene 3D Mobile Demonstration (`DISCOVER -> SELECT -> BOOK -> CONFIRMED`, illustrative only) replacing the old dot-line SVG timeline in `#ob-fx-wave-section`.
  - Differentiated Education & Events discovery navigation, 3D tilt cards, and zero Google Fonts dependencies (locally hosted `DM Sans` + `Instrument Serif` WOFF2 with Gujarati fallbacks).
- **Security, Age/Guardian Consent & Privacy**:
  - Guest booking rejected server-side (`401`).
  - Mandatory calendar-validated DOB on student signup with `Asia/Kolkata` server-side age classification; under-18 minors are blocked from booking (`403 GUARDIAN_CONSENT_REQUIRED`) until a parent/legal guardian verifies a single-use expiring token (revocable at any time).
  - Explicit unchecked Terms & Conditions + Privacy Policy consent on signup; independent unchecked Marketing Email opt-in with one-click opaque-token `/unsubscribe` requiring no sign-in.
  - Deny-by-default, adult-only opt-in Session Replay Analytics (`src/routes/analytics.js`) limited to allowlisted public discovery routes with PII redaction and 30-day retention.
- **Redesigned Admin Workspace (`src/views/admin.html`)**:
  - Soft lavender-blue outer canvas, rounded white workspace, fixed white left sidebar, real DB-backed Chart.js KPI sparklines/area/donut/bar charts, photo-led Education & Events catalog, CSV formula-injection protection, confirmation dialogs, and EN / ગુજરાતી helper toggle for CCC-trained operators.

## Fresh Installation

```bash
unzip ONBOARDS-FINAL-PREMIUM-3D-2026-12-22.zip
cd ONBOARDS-FINAL-PREMIUM-3D-2026-12-22
npm install
cp .env.example .env
npm run db:init
npm run create-admin
npm start
```

- Public site: `http://localhost:3000`
- Admin Control Center: `http://localhost:3000<ADMIN_SECRET_PATH>` (default `/control-center-9f4a8c2e`)
- One-click Email Unsubscribe: `http://localhost:3000/unsubscribe`

## Upgrading an Existing Installation
Back up your existing `.env` and `data/` folder before extracting. Restore them into the new directory, then run `npm install` and `npm start` (additive SQLite/PostgreSQL migrations run automatically on startup without deleting existing users or bookings).

## Automated Verification Suites

```bash
node tests/integration.test.js
node tests/security-privacy.test.js
```

## Production Pre-Launch Checklist
1. Replace `OTP_SECRET` and `ADMIN_SECRET_PATH` in `.env` with strong production values.
2. Configure live SMTP credentials (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`) for OTP, password reset, guardian consent, and opt-in marketing emails.
3. Have legal counsel review `public/terms.html` and `public/privacy.html` before public launch.
4. Connect a verified payment gateway if collecting paid fees online (no real cards are charged in the default build).
