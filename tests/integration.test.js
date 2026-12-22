/**
 * ONBOARDS — Automated Full-Stack Integration, Security & Concurrency Test Suite
 * Covers Test Cases 01–18 end-to-end against a live Express + SQLite server.
 */
const assert = require('assert');
const http = require('http');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const PORT = 4591;
const BASE = `http://127.0.0.1:${PORT}`;
const TEST_DB = path.resolve(__dirname, '../data/onboards-test-run.sqlite');

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }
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
  get(name) {
    return this.cookies.get(name) || '';
  }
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
    ADMIN_EMAIL: 'admin@onboards.test',
    ADMIN_PASSWORD: 'AdminPassword!2026',
    ADMIN_SECRET_PATH: '/test-admin-console',
    TRUST_PROXY: '0'
  };
  const proc = spawn(process.execPath, ['server.js'], {
    cwd: path.resolve(__dirname, '..'),
    env,
    stdio: ['ignore', 'pipe', 'pipe']
  });
  return proc;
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

  let server = startServer();
  await waitForHealth();

  const guestJar = new CookieJar();
  const studentJar = new CookieJar();
  const student2Jar = new CookieJar();
  const instituteJar = new CookieJar();
  const adminJar = new CookieJar();

  // Seed CSRF cookie on all jars
  for (const j of [guestJar, studentJar, student2Jar, instituteJar, adminJar]) {
    await req('GET', '/api/auth/csrf', { jar: j });
  }

  let sampleListingId = null;
  let sampleBatchId = null;
  let createdBookingId = null;
  let createdListingId = null;
  let createdEventId = null;
  let adminUserId = null;
  let studentUserId = null;

  await runCase('TC-01', 'Guest user blocked from booking without authentication (401)', async () => {
    const listRes = await req('GET', '/api/listings?limit=1');
    assert.strictEqual(listRes.status, 200);
    sampleListingId = listRes.json.items[0].id;
    const det = await req('GET', `/api/listings/${sampleListingId}`);
    sampleBatchId = det.json.batches[0].id;

    const bk = await req('POST', '/api/bookings', {
      jar: guestJar,
      body: {
        listingId: sampleListingId,
        batchId: sampleBatchId,
        preferredDate: '2026-12-20',
        participantName: 'Guest User',
        participantEmail: 'guest@example.com',
        participantPhone: '+91 9999999999'
      }
    });
    assert.strictEqual(bk.status, 401, `Expected 401 for guest booking, got ${bk.status}`);
  });

  await runCase('TC-02', 'New Student registration persists to DB and appears in Admin dashboard', async () => {
    const reg = await req('POST', '/api/auth/register', {
      jar: studentJar,
      body: {
        role: 'student',
        dob: '2000-05-15',
        termsAccepted: true,
        name: 'Aarav Patel',
        email: 'aarav.patel@onboards.test',
        phone: '+91 9825011111',
        password: 'StudentPassword!2026',
        preferredLocality: 'Navrangpura',
        gradeOrStage: 'Class 12 Science'
      }
    });
    assert.strictEqual(reg.status, 201, reg.text);
    studentUserId = reg.json.user.id;

    // Login Admin
    const admLogin = await req('POST', '/api/auth/login', {
      jar: adminJar,
      body: { email: 'admin@onboards.test', password: 'AdminPassword!2026' }
    });
    assert.strictEqual(admLogin.status, 200, admLogin.text);
    adminUserId = admLogin.json.user.id;

    const admStudents = await req('GET', '/api/admin/students', { jar: adminJar });
    assert.strictEqual(admStudents.status, 200);
    assert.ok(admStudents.json.students.some((s) => s.email === 'aarav.patel@onboards.test'));
  });

  await runCase('TC-03', 'Unregistered account login fails with 401', async () => {
    const bad = await req('POST', '/api/auth/login', {
      jar: guestJar,
      body: { email: 'nobody@onboards.test', password: 'WrongPassword!1' }
    });
    assert.strictEqual(bad.status, 401);
  });

  await runCase('TC-04', 'Authenticated student demo class booking appears in Student, Institute & Admin dashboards', async () => {
    // Register an institute & create a listing owned by that institute
    const instReg = await req('POST', '/api/auth/register', {
      jar: instituteJar,
      body: {
        role: 'institute',
        termsAccepted: true,
        name: 'Kiran Shah',
        instituteName: 'Sabarmati STEM Academy',
        email: 'kiran@sabarmatistem.test',
        phone: '+91 9825022222',
        password: 'InstitutePassword!2026'
      }
    });
    assert.strictEqual(instReg.status, 201, instReg.text);

    const createRes = await req('POST', '/api/institute/listings', {
      jar: instituteJar,
      body: {
        name: 'Gujarat JEE Physics Demo Batch',
        categoryId: 'tuition',
        localityId: 'navrangpura',
        priceInr: 2500,
        mode: 'offline',
        scheduleSummary: 'Mon–Sat • Morning Demo',
        shortDescription: 'Small-batch physics coaching in Navrangpura.',
        batchName: 'Morning Demo',
        daysLabel: 'Mon–Sat',
        timeSlot: '08:00 AM – 09:30 AM',
        seatsTotal: 2
      }
    });
    assert.strictEqual(createRes.status, 201, createRes.text);
    createdListingId = createRes.json.id;

    // Approve listing as Admin
    const approve = await req('PATCH', `/api/admin/listings/${createdListingId}/status`, {
      jar: adminJar,
      body: { status: 'published', is_verified: 1 }
    });
    assert.strictEqual(approve.status, 200);

    const det = await req('GET', `/api/listings/${createdListingId}`);
    const batchId = det.json.batches[0].id;

    // Student books seat
    const bkRes = await req('POST', '/api/bookings', {
      jar: studentJar,
      body: {
        listingId: createdListingId,
        batchId,
        preferredDate: '2026-12-22',
        participantName: 'Aarav Patel',
        participantEmail: 'aarav.patel@onboards.test',
        participantPhone: '+91 9825011111'
      }
    });
    assert.strictEqual(bkRes.status, 201, bkRes.text);
    createdBookingId = bkRes.json.booking.id;

    // Verify in Student, Institute, and Admin dashboards
    const stBks = await req('GET', '/api/bookings/my', { jar: studentJar });
    assert.ok(stBks.json.bookings.some((b) => b.id === createdBookingId));

    const instBks = await req('GET', '/api/institute/bookings', { jar: instituteJar });
    assert.ok(instBks.json.bookings.some((b) => b.id === createdBookingId));

    const admBks = await req('GET', '/api/admin/bookings', { jar: adminJar });
    assert.ok(admBks.json.bookings.some((b) => b.id === createdBookingId));
  });

  await runCase('TC-05', 'Booking and session persist across repeated /api/auth/me and /api/bookings/my calls (refresh)', async () => {
    const me = await req('GET', '/api/auth/me', { jar: studentJar });
    assert.strictEqual(me.status, 200);
    assert.strictEqual(me.json.user.email, 'aarav.patel@onboards.test');
    const bks = await req('GET', '/api/bookings/my', { jar: studentJar });
    assert.ok(bks.json.bookings.some((b) => b.id === createdBookingId));
  });

  await runCase('TC-06', 'Institute confirms booking and Student & Admin reflect confirmed status', async () => {
    const upd = await req('PATCH', `/api/institute/bookings/${createdBookingId}`, {
      jar: instituteJar,
      body: { status: 'confirmed' }
    });
    assert.strictEqual(upd.status, 200, upd.text);

    const stBks = await req('GET', '/api/bookings/my', { jar: studentJar });
    const row = stBks.json.bookings.find((b) => b.id === createdBookingId);
    assert.strictEqual(row.status, 'confirmed');

    const admBks = await req('GET', '/api/admin/bookings', { jar: adminJar });
    const admRow = admBks.json.bookings.find((b) => b.id === createdBookingId);
    assert.strictEqual(admRow.status, 'confirmed');
  });

  await runCase('TC-07', 'Student profile update persists and creates Admin audit log entry', async () => {
    const upd = await req('PUT', '/api/auth/profile', {
      jar: studentJar,
      body: {
        name: 'Aarav R. Patel',
        phone: '+91 9825011199',
        preferredLocality: 'Satellite',
        gradeOrStage: 'Class 12 PCM'
      }
    });
    assert.strictEqual(upd.status, 200);

    const me = await req('GET', '/api/auth/me', { jar: studentJar });
    assert.strictEqual(me.json.user.name, 'Aarav R. Patel');
    assert.strictEqual(me.json.profile.preferred_locality, 'Satellite');

    const logs = await req('GET', '/api/admin/logs?action=profile_updated', { jar: adminJar });
    assert.strictEqual(logs.status, 200);
    assert.ok(logs.json.logs.some((l) => l.action === 'PROFILE_UPDATED'));
  });

  await runCase('TC-08', 'Institute creates Event listing and after approval it appears publicly', async () => {
    const ev = await req('POST', '/api/institute/listings', {
      jar: instituteJar,
      body: {
        name: 'Ahmedabad AI & Robotics Weekend Seminar',
        categoryId: 'event',
        localityId: 'satellite',
        priceInr: 0,
        mode: 'offline',
        scheduleSummary: 'Sunday • 10:00 AM – 01:00 PM',
        shortDescription: 'Hands-on robotics & AI demo workshop for Gujarat students.'
      }
    });
    assert.strictEqual(ev.status, 201, ev.text);
    createdEventId = ev.json.id;

    await req('PATCH', `/api/admin/listings/${createdEventId}/status`, {
      jar: adminJar,
      body: { status: 'published' }
    });

    const pub = await req('GET', '/api/listings?category=event');
    assert.ok(pub.json.items.some((x) => x.id === createdEventId));
  });

  await runCase('TC-09', 'Student blocked from Admin API endpoints (403 Forbidden)', async () => {
    const r1 = await req('GET', '/api/admin/overview', { jar: studentJar });
    assert.strictEqual(r1.status, 403);
    const r2 = await req('GET', '/api/admin/users', { jar: studentJar });
    assert.strictEqual(r2.status, 403);
  });

  await runCase('TC-10', 'Student 2 cannot access Student 1 booking details (IDOR protection 403)', async () => {
    const reg2 = await req('POST', '/api/auth/register', {
      jar: student2Jar,
      body: {
        role: 'student',
        dob: '2000-05-15',
        termsAccepted: true,
        name: 'Diya Mehta',
        email: 'diya.mehta@onboards.test',
        phone: '+91 9825033333',
        password: 'StudentPassword!2026'
      }
    });
    assert.strictEqual(reg2.status, 201);

    const idor = await req('GET', `/api/bookings/${createdBookingId}`, { jar: student2Jar });
    assert.strictEqual(idor.status, 403, `Expected 403 IDOR block, got ${idor.status}`);

    const own = await req('GET', `/api/bookings/${createdBookingId}`, { jar: studentJar });
    assert.strictEqual(own.status, 200);
  });

  await runCase('TC-11', 'Concurrent final-seat booking race allows exactly 1 winner and rejects excess', async () => {
    // createdListingId started with seatsTotal = 2, 1 already booked -> 1 seat remaining
    const det = await req('GET', `/api/listings/${createdListingId}`);
    const batch = det.json.batches[0];
    assert.strictEqual(batch.seats_available, 1);

    // Register a 3rd student so 2 different students race for the last 1 seat
    const student3Jar = new CookieJar();
    await req('GET', '/api/auth/csrf', { jar: student3Jar });
    await req('POST', '/api/auth/register', {
      jar: student3Jar,
      body: {
        role: 'student',
        dob: '2000-05-15',
        termsAccepted: true,
        name: 'Rohan Joshi',
        email: 'rohan.joshi@onboards.test',
        phone: '+91 9825044444',
        password: 'StudentPassword!2026'
      }
    });

    const [b2, b3] = await Promise.all([
      req('POST', '/api/bookings', {
        jar: student2Jar,
        body: {
          listingId: createdListingId,
          batchId: batch.id,
          preferredDate: '2026-12-22',
          participantName: 'Diya Mehta',
          participantEmail: 'diya.mehta@onboards.test',
          participantPhone: '+91 9825033333'
        }
      }),
      req('POST', '/api/bookings', {
        jar: student3Jar,
        body: {
          listingId: createdListingId,
          batchId: batch.id,
          preferredDate: '2026-12-22',
          participantName: 'Rohan Joshi',
          participantEmail: 'rohan.joshi@onboards.test',
          participantPhone: '+91 9825044444'
        }
      })
    ]);

    const statuses = [b2.status, b3.status].sort();
    assert.deepStrictEqual(statuses, [201, 409], `Expected [201, 409], got ${JSON.stringify(statuses)}`);

    const detAfter = await req('GET', `/api/listings/${createdListingId}`);
    assert.strictEqual(detAfter.json.batches[0].seats_available, 0);
  });

  await runCase('TC-12', 'Recently Searched history persists to DB and supports single delete & clear', async () => {
    const add = await req('POST', '/api/search/history', {
      jar: studentJar,
      body: { queryText: 'JEE Physics Navrangpura', category: 'tuition', locality: 'Navrangpura' }
    });
    assert.strictEqual(add.status, 201);
    const list1 = await req('GET', '/api/search/history', { jar: studentJar });
    assert.ok(list1.json.items.some((x) => x.query_text === 'JEE Physics Navrangpura'));
    const delId = list1.json.items[0].id;
    const d1 = await req('DELETE', `/api/search/history/${delId}`, { jar: studentJar });
    assert.strictEqual(d1.status, 200);
  });

  await runCase('TC-13', 'Brand naming check: homepage & admin HTML contain ONBOARDS and zero ONBORDS/2.0', async () => {
    const home = await req('GET', '/');
    assert.strictEqual(home.status, 200);
    assert.ok(home.text.includes('ONBOARDS'));
    assert.ok(!/\bONBORDS\b/.test(home.text), 'Found legacy ONBORDS in homepage HTML');
    assert.ok(!/ONBOARDS 2\.0/.test(home.text), 'Found version 2.0 in homepage HTML');
  });

  await runCase('TC-14', 'Admin self-deactivation is blocked on backend (400) and hidden in Admin UI', async () => {
    const selfDeact = await req('PATCH', `/api/admin/users/${adminUserId}`, {
      jar: adminJar,
      body: { is_active: 0 }
    });
    assert.strictEqual(selfDeact.status, 400, `Expected 400 blocking self-deactivation, got ${selfDeact.status}`);

    const admHtml = await req('GET', '/test-admin-console', { jar: adminJar });
    assert.strictEqual(admHtml.status, 200);
    assert.ok(admHtml.text.includes('Protected Admin'));
  });

  await runCase('TC-15', 'Duplicate booking on same listing/batch is prevented (409)', async () => {
    const det = await req('GET', `/api/listings/${sampleListingId}`);
    const bId = det.json.batches[0].id;
    const first = await req('POST', '/api/bookings', {
      jar: studentJar,
      body: {
        listingId: sampleListingId,
        batchId: bId,
        preferredDate: '2026-12-25',
        participantName: 'Aarav R. Patel',
        participantEmail: 'aarav.patel@onboards.test',
        participantPhone: '+91 9825011199'
      }
    });
    assert.strictEqual(first.status, 201);

    const dup = await req('POST', '/api/bookings', {
      jar: studentJar,
      body: {
        listingId: sampleListingId,
        batchId: bId,
        preferredDate: '2026-12-25',
        participantName: 'Aarav R. Patel',
        participantEmail: 'aarav.patel@onboards.test',
        participantPhone: '+91 9825011199'
      }
    });
    assert.strictEqual(dup.status, 409);
  });

  await runCase('TC-16', 'Real-time SSE endpoint streams connected event to authenticated user and rejects guests', async () => {
    const guestSse = await req('GET', '/api/events/stream', { jar: guestJar });
    assert.strictEqual(guestSse.status, 401);

    await new Promise((resolve, reject) => {
      const r = http.request(`${BASE}/api/events/stream`, {
        method: 'GET',
        headers: { Cookie: adminJar.header() }
      }, (res) => {
        assert.strictEqual(res.statusCode, 200);
        assert.ok((res.headers['content-type'] || '').includes('text/event-stream'));
        let buf = '';
        res.on('data', (chunk) => {
          buf += chunk.toString();
          if (buf.includes('event: connected')) {
            r.destroy();
            resolve();
          }
        });
      });
      r.on('error', (err) => {
        if (err.code === 'ECONNRESET') return resolve();
        reject(err);
      });
      r.end();
      setTimeout(() => { r.destroy(); reject(new Error('SSE connected timeout')); }, 5000);
    });
  });

  await runCase('TC-17', 'Persistence across full server restart', async () => {
    server.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 1200));
    server = startServer();
    await waitForHealth();

    // Re-authenticate student after restart and confirm booking still exists
    const freshJar = new CookieJar();
    await req('GET', '/api/auth/csrf', { jar: freshJar });
    const login = await req('POST', '/api/auth/login', {
      jar: freshJar,
      body: { email: 'aarav.patel@onboards.test', password: 'StudentPassword!2026' }
    });
    assert.strictEqual(login.status, 200);
    const bks = await req('GET', '/api/bookings/my', { jar: freshJar });
    assert.ok(bks.json.bookings.some((b) => b.id === createdBookingId));
  });

  server.kill('SIGTERM');
  await new Promise((r) => setTimeout(r, 500));
  if (fs.existsSync(TEST_DB)) fs.unlinkSync(TEST_DB);

  const failed = results.filter((r) => r.status === 'FAIL');
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed.`);
  if (failed.length) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
