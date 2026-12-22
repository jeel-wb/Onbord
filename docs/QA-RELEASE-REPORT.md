# ONBOARDS — QA & Release Verification Report (2026-12-22)

## 1. Reference-to-Implementation Matrix
| Reference | Adopted / Adapted | Excluded |
|---|---|---|
| **HELM** (`helm.yt`) | Editorial `Instrument Serif` + `DM Sans` pairing, prominent search/locality/category discovery bar, image-led cards | Yacht imagery, third-party copy, single-vertical structure |
| **Three.js Journey** (`threejs-journey.com`) | Structured course/demo metadata, clear CTAs, interactive 3D presentation | External CDNs, third-party course assets |
| **Smart Cube Education** (`namastesites.in/project/smart-cube-education`) | Scroll-driven 3D motion discipline, admission/booking action clarity | Template branding and unrelated pages |
| **WaveForm** (`webraw.studio/work/waveform/`) | *Page unavailable to automated browser fetch*; applied documented ambient WebGL particle-field concept using original ONBOARDS campus/book/ticket geometry | Any music artwork or copied shaders |
| **Admin Reference Video** (`video_20261222_133511.mp4`) | Soft lavender-blue outer frame, rounded white workspace, fixed white left sidebar with pale-blue active pill, top greeting/period/export bar, 4 KPI sparkline tiles, area + donut charts, photo-led Education & Events grid | Starloom branding, fabricated metrics, SaaS e-commerce labels |

## 2. Automated Backend & Security Test Results
- **`tests/integration.test.js`**: **17/17 PASSED** (guest booking 401, student signup/login persistence, institute booking confirmation, audit logs, listing approval, RBAC 403, IDOR 403, final-seat race concurrency, search history, exact `ONBOARDS` branding, admin self-deactivation block, duplicate booking 409, SSE realtime, restart persistence).
- **`tests/security-privacy.test.js`**: **9/9 PASSED**:
  - `SP01`: Guest booking POST rejected (`401`).
  - `SP02`: Student signup without explicit Terms checkbox rejected (`400`).
  - `SP03`: Missing, invalid calendar (`2005-02-30`), and future DOB rejected (`400`).
  - `SP04`: Day-before-18th-birthday (`Asia/Kolkata`) classified as `minor`, requires guardian details, blocks booking (`403 GUARDIAN_CONSENT_REQUIRED`), forces `analyticsOptIn = false`.
  - `SP05`: Single-use guardian verification unlocks booking (`201`); token replay rejected (`400`); consent revocation immediately re-blocks booking (`403`).
  - `SP06`: Exact-18th-birthday (`Asia/Kolkata`) classified as `adult` and allowed to book directly (`201`).
  - `SP07`: Analytics default OFF (`403`), minor opt-in blocked (`403`), adult opt-in collects allowlisted public discovery routes only (`201`), rejects non-allowlisted routes (`400`), strips email/phone PII.
  - `SP08`: One-click opaque-token `/api/auth/email/unsubscribe` works without sign-in, is idempotent, rejects invalid tokens (`400`), and leaks no email/account data.
  - `SP09`: Admin `/api/admin/charts`, `/api/admin/email-preferences`, sanitized `/api/analytics/admin/sessions/:id`, zero raw `dob` in `/api/admin/students`, and CSV formula-injection neutralization (`'=` / `'+`).

## 3. Headless Chrome Visual & Runtime QA (1440x900, 768x1024, 390x844)
- **Console errors**: `0` | **Page exceptions**: `0` | **Google Fonts requests**: `0`
- **Horizontal overflow**: `false` across Desktop (`1440px`), Tablet (`768px`), Mobile (`390px`), Student Register, Listing Details, and Admin Dashboard.
- **WebGL 3D Hero**: `<canvas id="ob-hero-webgl-canvas">` verified live (`621x518` on desktop) via SwiftShader WebGL in headless Chrome; interactive open book, floating Education/Library/Events glass cards, orbital ring, and particles visually verified.
- **Defects Caught & Fixed During Visual QA Pass**:
  1. Legacy `#ob-fx-wave-section { min-height: 290vh }` in `premium-refresh.css` created empty space below the 3D Mobile Demo — overridden cleanly in `onboards-2026.css` and re-verified.
  2. Subpage `[data-split]` `<h1>` on `student-register.html` stayed shifted hidden before GSAP trigger — fixed in `onboards-2026.css` and re-verified visible.
  3. Promo banner heading (`Board & Competitive Tuition Near You`) clipped at top — fixed vertical centering & padding in `onboards-2026.css` and re-verified.
  4. Admin `.adm-login-shell` flex rule overrode HTML `[hidden]` after sign-in — added `[hidden] { display: none !important; }` in `admin-workspace.css` and visually verified the full logged-in Admin Workspace with 7 live Chart.js canvases and EN / ગુજરાતી toggle.

## 4. Known Limitations & Remaining Production Sign-Offs
- Simulated Gen Z & CCC-operator reviews were performed in headless Chrome; physical mobile device GPU testing and real-user testing have not yet been performed.
- Legal copy (`public/terms.html`, `public/privacy.html`) requires formal legal counsel review before production launch.
- SMTP email delivery and payment gateway keys are intentionally unconfigured in the deliverable `.env.example`; configure live credentials before deployment.
