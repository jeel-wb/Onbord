# ONBORDS 2.0 — Secure Education Discovery & Booking Platform

Hyper-local education discovery and booking platform for **Ahmedabad, Gujarat** combining BookMyShow-style discovery with ONBORDS's original brand identity, 3D WebGL hero, **MiniRedis OTP caching**, **real SMTP Email OTP**, **hidden configurable Admin Control Center**, and **branded PDF/CSV exports**.

## Quick Start

1. **Install Node.js dependencies** (Node 18+):
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` to set:
   - `ADMIN_SECRET_PATH` (e.g., `/control-center-<your-random-secret>`)
   - `OTP_SECRET` (long random string)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` (for real Email OTP delivery)
3. **Initialize database & create an Admin user**:
   ```bash
   npm run db:init
   npm run create-admin
   ```
4. **(Optional, Recommended) Start MiniRedis for OTP & rate-limit caching**:
   ```bash
   java -jar /path/to/MiniRedis/target/miniredis.jar
   ```
   MiniRedis listens on `127.0.0.1:6379`. If MiniRedis is offline, ONBORDS automatically falls back to the `otp_tokens` SQLite/PostgreSQL table without crashing.
5. **Start ONBORDS**:
   ```bash
   npm start
   ```
   - Public Site: `http://localhost:3000`
   - Hidden Admin Console: `http://localhost:3000<ADMIN_SECRET_PATH>` (direct `/admin` and `/admin.html` return `404`).

## Key Features & Security Architecture

- **Universal Password Visibility Toggles** (`public/js/password-toggle.js`): Accessible eye / eye-off button on every password input (Student Login/Register, Institute Login/Register, Forgot/Reset Password, Change Password, and Admin Login/Change Password).
- **Hidden Configurable Admin Portal**: Served strictly at `ADMIN_SECRET_PATH` from `.env`, excluded from public HTML/JS/navigation, rate-limited, role-guarded (`requireRole('admin')`), and audit-logged.
- **Email OTP & Password Reset** (`src/services/otp.js`, `src/services/mailer.js`):
  - Crypto-random 6-digit OTPs hashed with HMAC-SHA256.
  - 10-minute expiry, 60-second resend cooldown, max 5 attempts, single-use invalidation.
  - Stored in **MiniRedis** (`SETEX`, `INCR`, `TTL`, `DEL`) with automatic database fallback.
- **Admin PDF & CSV Exports** (`src/services/pdfExport.js`): Branded ONBORDS PDF reports (logo, filters, repeating table headers, `Page X of Y` footers) and CSV downloads for Students, Institutes, Listings, Bookings, Enquiries, Reviews, Categories, Localities, Activity Logs, and Executive Summary.
- **Real-World Photography**: Creative Commons / Public Domain educational photographs in `public/assets/images/` with full attribution in `public/assets/images/IMAGE_CREDITS.md`.
