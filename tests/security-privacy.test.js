/**
 * ONBOARDS — Security, Privacy, Age/Guardian Consent, Marketing Unsubscribe,
 * Adult-Only Analytics, CSV Injection, & Admin Charts Verification Suite
 */
const assert = require('assert');
const http = require('http');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PORT = 4592;
const BASE = `http://127.0.0.1:${PORT}`;
const TEST_DB = path.resolve(__dirname, '../data/onboards-security-test.sqlite');

class CookieJar {
  constructor() { this.cookies = new Map(); }
  ingest(setCookieHeader) {
    if (!setCookieHeader) return;
    const list = Array.isArray(setCookieHeader) ? setCookieHeader : [setCookieHeader];
    for (const raw of list) {
      const pair = raw.split(';')[0];
      const eq = pair.indexOf('=');
      if (eq > 0) {
        const k = pair.slice(0, eq).trim();
        const v = pair.slice(eq + 1).trim();
        if (v === '') this.cookies.delete(k);
        else this.cookies.set(k, v);
      }
    }
  }
  header() {
    return Array.from(this.cookies.entries()).map(([k, v]) => `${k}=${v}`).join('; ');
  }
  get(name) { return this.cookies.get(name) || ''; }
}

function req(method, urlPath, { body, jar, headers = {} } = {}) {
  return new Promise((resolve, reject) => {
    const payload = body !== undefined ? JSON.stringify(body) : null;
    const reqHeaders = { ...headers };
    if (payload) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }
    if (jar) {
      const ch = jar.header();
      if (ch) reqHeaders['Cookie'] = ch;
      const csrf = jar.get('onbords_csrf');
      if (csrf && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        reqHeaders['X-CSRF-Token'] = csrf;
      }
    }
    const r = http.request(`${BASE}${urlPath}`, { method, headers: reqHeaders }, (res) => {
      if (jar) jar.ingest(res.headers['set-cookie']);
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        let json = null;
        try { json = JSON.parse(data); } catch (_e) {}
        resolve({ status: res.statusCode, headers: res.headers, text: data, json });
      });
    });
    r.on('error', reject);
    if (payload) r.write(payload);
    r.end();
  });
}

function getTodayKolkataParts() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const y = Number(parts.find((p) => p.type === 'year').value);
  const m = Number(parts.find((p) => p.type === 'month').value);
  const d = Number(parts.find((p) => p.type === 'day').value);
  return { y, m, d };
}

function formatYMD(y, m, d) {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function waitForHealth(timeoutMs = 15000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const r = await req('GET', '/api/health');
        if (r.status === 200) return resolve();
      } catch (_e) {}
      if (Date.now() - start > timeoutMs) return reject(new Error('Server health check timed out'));
      setTimeout(tick, 300);
    };
    tick();
  });
}

function startServer() {
  const env = {
    ...process.env,
    PORT: String(PORT),
    DATABASE_PATH: TEST_DB,
    SQLITE_PATH: TEST_DB,
    NODE_ENV: 'test',
    MAILER_TEST_MODE: 'true',
    ADMIN_EMAIL: 'admin@onboards.test',
    ADMIN_PASSWORD: 'AdminPassword!2026',
    ADMIN_SECRET_PATH: '/test-admin-console',
    TRUST_PROXY: '0'
  };
  return spawn(process.execPath, ['server.js'], {
    cwd: path.resolve(__dirname, '..'),
    env,
    stdio: ['ignore', 'pipe', 'pipe']
  });
}

const results = [];
async function runCase(id, name, fn) {
  try {
    await fn();
    results.push({ id, name, status: 'PASS' });
    console.log(`PASS [${id}] ${name}`);
  } catch (err) {
    results.push({ id, name, status: 'FAIL', error: err.message });
    console.error(`FAIL [${id}] ${name}: ${err.message}`);
  }
}

async function main() {
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
  const proc = startServer();
  let stderr = '';
  proc.stderr.on('data', (d) => { stderr += d.toString(); });

  try {
    await waitForHealth();
    const { y, m, d } = getTodayKolkataParts();
    const exact18Dob = formatYMD(y - 18, m, d);
    // Day after exact 18th birthday => turns 18 tomorrow => still minor today!
    const tomorrowDate = new Date(Date.UTC(y - 18, m - 1, d + 1));
    const dayBefore18Dob = formatYMD(
      tomorrowDate.getUTCFullYear(),
      tomorrowDate.getUTCMonth() + 1,
      tomorrowDate.getUTCDate()
    );
    const futureDob = formatYMD(y + 1, m, d);

    // Fetch a bookable listing
    const listRes = await req('GET', '/api/listings?limit=5');
    assert.strictEqual(listRes.status, 200);
    const listing = (listRes.json.items || [])[0];
    assert.ok(listing, 'Expected at least one seeded listing');
    const detailRes = await req('GET', `/api/listings/${listing.id}`);
    assert.strictEqual(detailRes.status, 200);
    const batch = (detailRes.json.batches || [])[0] || null;

    // SP01: Guest booking rejected server-side (401)
    await runCase('SP01', 'Guest booking POST rejected with 401', async () => {
      const jar = new CookieJar();
      await req('GET', '/api/auth/csrf', { jar });
      const res = await req('POST', '/api/bookings', {
        jar,
        body: { listingId: listing.id, batchId: batch?.id, preferredDate: '2026-12-28', participantName: 'Guest', participantPhone: '9876543210', participantEmail: 'test@onboards.test' }
      });
      assert.strictEqual(res.status, 401);
    });

    // SP02: Registration without Terms acceptance rejected (400)
    await runCase('SP02', 'Student signup without explicit Terms acceptance rejected (400)', async () => {
      const jar = new CookieJar();
      await req('GET', '/api/auth/csrf', { jar });
      const res = await req('POST', '/api/auth/register', {
        jar,
        body: {
          role: 'student',
          name: 'No Terms Student',
          email: 'noterms@onboards.test',
          phone: '9898000001',
          password: 'Password!123',
          dob: exact18Dob,
          termsAccepted: false
        }
      });
      assert.strictEqual(res.status, 400);
      assert.ok(/terms/i.test(res.json?.error || ''), `Unexpected error: ${res.text}`);
    });

    // SP03: Missing, invalid calendar date (Feb 30), and future DOB rejected (400)
    await runCase('SP03', 'Missing, invalid calendar (2005-02-30), and future DOB rejected (400)', async () => {
      const jar = new CookieJar();
      await req('GET', '/api/auth/csrf', { jar });
      for (const badDob of ['', '2005-02-30', futureDob]) {
        const res = await req('POST', '/api/auth/register', {
          jar,
          body: {
            role: 'student',
            name: 'Bad DOB Student',
            email: `baddob_${Math.random()}@onboards.test`,
            phone: '9898000002',
            password: 'Password!123',
            dob: badDob,
            termsAccepted: true
          }
        });
        assert.strictEqual(res.status, 400, `Expected 400 for dob="${badDob}", got ${res.status}: ${res.text}`);
      }
    });

    // SP04: Day-before-18th-birthday classified as minor, requires guardian details, blocks booking until verified
    const minorJar = new CookieJar();
    let minorUserId = null;
    let guardianToken = null;
    await runCase('SP04', 'Day-before-18th-birthday classified as minor & blocked from booking before guardian verification', async () => {
      await req('GET', '/api/auth/csrf', { jar: minorJar });
      // Without guardian info => 400
      const noGuard = await req('POST', '/api/auth/register', {
        jar: minorJar,
        body: {
          role: 'student',
          name: 'Minor Student',
          email: 'minor17@onboards.test',
          phone: '9898000003',
          password: 'Password!123',
          dob: dayBefore18Dob,
          termsAccepted: true
        }
      });
      assert.strictEqual(noGuard.status, 400);

      // With guardian info => 201 minor pending
      const okMinor = await req('POST', '/api/auth/register', {
        jar: minorJar,
        body: {
          role: 'student',
          name: 'Minor Student',
          email: 'minor17@onboards.test',
          phone: '9898000003',
          password: 'Password!123',
          dob: dayBefore18Dob,
          guardianName: 'Rajesh Patel',
          guardianEmail: 'parent.patel@onboards.test',
          termsAccepted: true,
          marketingOptIn: false,
          analyticsOptIn: true // must be ignored/forced false for minors
        }
      });
      assert.strictEqual(okMinor.status, 201, `Minor register failed: ${okMinor.text}`);
      assert.strictEqual(okMinor.json.user.ageGroup, 'minor');
      assert.strictEqual(okMinor.json.user.guardianConsentStatus, 'pending');
      assert.strictEqual(okMinor.json.user.analyticsOptIn, false, 'Minor must never be opted into analytics');
      assert.ok(okMinor.json.testGuardianToken, 'Expected testGuardianToken in test mode');
      minorUserId = okMinor.json.user.id;
      guardianToken = okMinor.json.testGuardianToken;

      // Booking attempt before verification => 403 GUARDIAN_CONSENT_REQUIRED
      const blockedBook = await req('POST', '/api/bookings', {
        jar: minorJar,
        body: {
          listingId: listing.id,
          batchId: batch?.id, preferredDate: '2026-12-28', participantName: 'Minor Student', participantPhone: '9898000003', participantEmail: 'minor17@onboards.test'
        }
      });
      assert.strictEqual(blockedBook.status, 403);
      assert.strictEqual(blockedBook.json?.code, 'GUARDIAN_CONSENT_REQUIRED');
    });

    // SP05: Guardian consent verification (single-use) unlocks minor booking, replay rejected, revocation re-blocks
    await runCase('SP05', 'Guardian verify unlocks booking, token replay fails (400), revoke immediately re-blocks (403)', async () => {
      const guardJar = new CookieJar();
      await req('GET', '/api/auth/csrf', { jar: guardJar });
      const verify1 = await req('POST', '/api/auth/guardian-consent/verify', {
        jar: guardJar,
        body: { token: guardianToken }
      });
      assert.strictEqual(verify1.status, 200, `Verify failed: ${verify1.text}`);
      assert.strictEqual(verify1.json.guardianConsentStatus, 'verified');

      // Replay same token => 400
      const verify2 = await req('POST', '/api/auth/guardian-consent/verify', {
        jar: guardJar,
        body: { token: guardianToken }
      });
      assert.strictEqual(verify2.status, 400, 'Reused token must be rejected');

      // Now minor can book => 201
      const okBook = await req('POST', '/api/bookings', {
        jar: minorJar,
        body: {
          listingId: listing.id,
          batchId: batch?.id, preferredDate: '2026-12-28', participantName: 'Minor Student', participantPhone: '9898000003', participantEmail: 'minor17@onboards.test'
        }
      });
      assert.strictEqual(okBook.status, 201, `Verified minor booking failed: ${okBook.text}`);

      // Revoke consent => immediately blocks next booking
      const revokeRes = await req('POST', '/api/auth/guardian-consent/revoke', {
        jar: minorJar,
        body: {}
      });
      assert.strictEqual(revokeRes.status, 200);
      assert.strictEqual(revokeRes.json.guardianConsentStatus, 'revoked');

      const reblocked = await req('POST', '/api/bookings', {
        jar: minorJar,
        body: {
          listingId: listing.id,
          batchId: batch?.id, preferredDate: '2026-12-28', participantName: 'Minor Student', participantPhone: '9898000003', participantEmail: 'minor17@onboards.test'
        }
      });
      assert.strictEqual(reblocked.status, 403);
      assert.strictEqual(reblocked.json?.code, 'GUARDIAN_CONSENT_REQUIRED');
    });

    // SP06: Exact-18th-birthday classified as adult & allowed to book directly
    const adultJar = new CookieJar();
    await runCase('SP06', 'Exact-18th-birthday (Asia/Kolkata) classified as adult and can book directly', async () => {
      await req('GET', '/api/auth/csrf', { jar: adultJar });
      const reg = await req('POST', '/api/auth/register', {
        jar: adultJar,
        body: {
          role: 'student',
          name: 'Adult 18 Student',
          email: 'adult18@onboards.test',
          phone: '9898000004',
          password: 'Password!123',
          dob: exact18Dob,
          termsAccepted: true,
          marketingOptIn: true,
          analyticsOptIn: false
        }
      });
      assert.strictEqual(reg.status, 201, `Adult register failed: ${reg.text}`);
      assert.strictEqual(reg.json.user.ageGroup, 'adult');
      assert.strictEqual(reg.json.user.guardianConsentStatus, 'not_required');
      assert.strictEqual(reg.json.user.marketingOptIn, true);
      assert.strictEqual(reg.json.user.analyticsOptIn, false);

      const okBook = await req('POST', '/api/bookings', {
        jar: adultJar,
        body: {
          listingId: listing.id,
          batchId: batch?.id, preferredDate: '2026-12-28', participantName: 'Adult 18 Student', participantPhone: '9898000004', participantEmail: 'adult18@onboards.test'
        }
      });
      assert.strictEqual(okBook.status, 201, `Adult booking failed: ${okBook.text}`);
    });

    // SP07: Adult-only opt-in analytics (default OFF rejected, minor opt-in rejected, adult opt-in allowed, PII stripped, non-allowlisted route rejected)
    let recordedSessionId = null;
    await runCase('SP07', 'Analytics default OFF, minor opt-in 403, adult opt-in collects allowlisted sanitized events only', async () => {
      // Minor attempting to opt-in to analytics => 403
      const minorOpt = await req('PUT', '/api/auth/preferences', {
        jar: minorJar,
        body: { analyticsOptIn: true }
      });
      assert.strictEqual(minorOpt.status, 403);

      // Adult with analyticsOptIn=false attempting collect => 403
      const offCollect = await req('POST', '/api/analytics/collect', {
        jar: adultJar,
        body: { routeGroup: 'home', deviceClass: 'desktop', durationMs: 4200, events: [{ t: 100, type: 'click', target: 'nav-edu' }] }
      });
      assert.strictEqual(offCollect.status, 403);

      // Adult opts in
      const optIn = await req('PUT', '/api/auth/preferences', {
        jar: adultJar,
        body: { analyticsOptIn: true }
      });
      assert.strictEqual(optIn.status, 200);
      assert.strictEqual(optIn.json.analyticsOptIn, true);

      // Non-allowlisted route (e.g., checkout/login) rejected => 400
      const badRoute = await req('POST', '/api/analytics/collect', {
        jar: adultJar,
        body: { routeGroup: 'student-login', deviceClass: 'desktop', durationMs: 1200, events: [{ t: 50, type: 'click', target: 'submit' }] }
      });
      assert.strictEqual(badRoute.status, 400);

      // Valid allowlisted route with PII attempted in target => accepted & PII scrubbed
      const okCollect = await req('POST', '/api/analytics/collect', {
        jar: adultJar,
        body: {
          routeGroup: 'home',
          deviceClass: 'desktop',
          durationMs: 8500,
          funnelStage: 'education_browse',
          events: [
            { t: 200, type: 'scroll_depth', routeGroup: 'home', scrollPct: 35 },
            { t: 900, type: 'cta_click', routeGroup: 'home', target: 'contact user@secret.com +919876543210' }
          ]
        }
      });
      assert.strictEqual(okCollect.status, 201, `Analytics collect failed: ${okCollect.text}`);
      assert.ok(okCollect.json.sessionId);
      recordedSessionId = okCollect.json.sessionId;
    });

    // SP08: One-click opaque-token unsubscribe requires no sign-in, is idempotent, and leaks no email/account data
    await runCase('SP08', 'One-click unsubscribe works without auth, is idempotent, and rejects invalid tokens cleanly', async () => {
      // Read adult's unsubscribe token directly from test SQLite DB (confirming we don't leak it via public API)
      const initSqlJs = require('sql.js');
      const SQL = await initSqlJs();
      const db = new SQL.Database(fs.readFileSync(TEST_DB));
      const stmt = db.prepare("SELECT marketing_unsubscribe_token FROM users WHERE email = 'adult18@onboards.test'");
      stmt.step();
      const row = stmt.getAsObject();
      stmt.free();
      db.close();
      const unsubToken = row.marketing_unsubscribe_token;
      assert.ok(unsubToken && unsubToken.length >= 24, 'Expected opaque unsubscribe token');

      // Invalid token => 400
      const badRes = await req('POST', '/api/auth/email/unsubscribe', { body: { token: 'invalid-token-1234567890' } });
      assert.strictEqual(badRes.status, 400);

      // Valid token without any cookies/session => 200, no email leaked
      const unsub1 = await req('POST', '/api/auth/email/unsubscribe', { body: { token: unsubToken } });
      assert.strictEqual(unsub1.status, 200, `Unsubscribe failed: ${unsub1.text}`);
      assert.strictEqual(unsub1.json.ok, true);
      assert.ok(!unsub1.text.includes('adult18@onboards.test'), 'Unsubscribe response must not leak email');

      // Idempotent second call => 200
      const unsub2 = await req('GET', `/api/auth/email/unsubscribe?token=${encodeURIComponent(unsubToken)}`);
      assert.strictEqual(unsub2.status, 200);
      assert.strictEqual(unsub2.json.ok, true);
    });

    // SP09: Admin charts, email-preferences, privacy-minimized students (no raw dob), analytics replay (PII scrubbed), & CSV injection guard
    await runCase('SP09', 'Admin charts, email-prefs, sanitized analytics replay, no raw DOB in students, & CSV formula neutralization', async () => {
      const adminJar = new CookieJar();
      await req('GET', '/api/auth/csrf', { jar: adminJar });
      const login = await req('POST', '/api/auth/login', {
        jar: adminJar,
        body: { email: 'admin@onboards.test', password: 'AdminPassword!2026', role: 'admin' }
      });
      assert.strictEqual(login.status, 200, `Admin login failed: ${login.text}`);

      const charts = await req('GET', '/api/admin/charts?days=30', { jar: adminJar });
      assert.strictEqual(charts.status, 200, `Admin charts failed: ${charts.text}`);
      assert.ok(Array.isArray(charts.json.bookingsTrend), 'Expected bookingsTrend array');
      assert.ok(Array.isArray(charts.json.listingsByCategory), 'Expected listingsByCategory array');
      assert.ok(charts.json.finance, 'Expected finance object');

      const prefs = await req('GET', '/api/admin/email-preferences', { jar: adminJar });
      assert.strictEqual(prefs.status, 200);
      assert.ok(typeof prefs.json.suppressedCount === 'number' && prefs.json.suppressedCount >= 1);

      const students = await req('GET', '/api/admin/students', { jar: adminJar });
      assert.strictEqual(students.status, 200);
      assert.ok((students.json.students || []).length >= 2);
      for (const s of students.json.students) {
        assert.strictEqual(s.dob, undefined, 'Raw DOB must not be exposed in admin students list');
      }

      const replay = await req('GET', `/api/analytics/admin/sessions/${recordedSessionId}`, { jar: adminJar });
      assert.strictEqual(replay.status, 200, `Replay fetch failed: ${replay.text}`);
      assert.ok(!replay.text.includes('user@secret.com'), 'Email PII must be scrubbed from replay');
      assert.ok(!replay.text.includes('9876543210'), 'Phone PII must be scrubbed from replay');

      // Direct unit check on CSV formula injection neutralization
      const pdfExport = require('../src/services/pdfExport');
      const csv = pdfExport.buildCsvBuffer(
        [{ key: 'name', label: 'Name' }, { key: 'note', label: 'Note' }],
        [{ name: '=HYPERLINK("http://evil.com","click")', note: '+CMD|test' }]
      ).toString('utf8');
      assert.ok(csv.includes("'=HYPERLINK"), `Expected neutralized formula in CSV: ${csv}`);
      assert.ok(csv.includes("'+CMD|test"), `Expected neutralized + formula in CSV: ${csv}`);
    });

    const failed = results.filter((r) => r.status === 'FAIL');
    console.log(`\nSecurity & Privacy Summary: ${results.length - failed.length}/${results.length} passed`);
    if (failed.length > 0) {
      console.error('Failures:', failed);
      process.exitCode = 1;
    }
  } finally {
    proc.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 400));
    if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);
    if (stderr.trim()) console.error('[server stderr]', stderr.trim().slice(0, 600));
  }
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
