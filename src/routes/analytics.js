/**
 * ONBOARDS — Privacy-by-Design Session Replay & Funnel Analytics (src/routes/analytics.js)
 * Strict deny-by-default rules:
 * - Default OFF; requires authenticated ADULT (age_group === 'adult') with analytics_opt_in === 1.
 * - Never records guests, minors, age-unknown accounts, auth, checkout/booking, profile, admin, or institute routes.
 * - Allowlisted public discovery routes ONLY; strips all text inputs, query strings, emails, phones, DOBs, and identifiers.
 * - Short retention (default 30 days) with admin audit logging on viewing/purging.
 */
const express = require('express');
const rateLimit = require('express-rate-limit');
const { v4: uuidv4 } = require('uuid');
const { all, get, run } = require('../db/database');
const { requireAuth, requireRole, verifyCsrf } = require('../middleware/auth');
const audit = require('../services/audit');

const router = express.Router();

const ALLOWED_ROUTE_GROUPS = new Set(['home', 'category', 'institutes', 'listing_detail', 'about']);
const ALLOWED_EVENT_TYPES = new Set(['pageview', 'scroll_depth', 'nav_click', 'filter_select', 'card_view', 'cta_click']);
const ALLOWED_DEVICES = new Set(['mobile', 'tablet', 'desktop']);
const RETENTION_DAYS = Math.min(30, Math.max(1, Number(process.env.ANALYTICS_RETENTION_DAYS || 30)));

const collectLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false
});

function sanitizeLabel(val) {
  let s = String(val || '').trim().slice(0, 64);
  // Strip emails, phone numbers, dates, and query-like fragments
  s = s.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted]');
  s = s.replace(/\b\d{4}-\d{2}-\d{2}\b/g, '[redacted]');
  s = s.replace(/\+?\d[\d\s\-]{7,15}\d/g, '[redacted]');
  s = s.replace(/\?.*$/, '');
  return s.replace(/[^\w\s\-\/:.#]/g, '').slice(0, 64);
}

function sanitizeEvents(rawEvents) {
  if (!Array.isArray(rawEvents)) return [];
  const out = [];
  for (const ev of rawEvents.slice(0, 60)) {
    if (!ev || typeof ev !== 'object') continue;
    const type = String(ev.type || '').trim();
    if (!ALLOWED_EVENT_TYPES.has(type)) continue;
    const routeGroup = String(ev.routeGroup || '').trim();
    if (!ALLOWED_ROUTE_GROUPS.has(routeGroup)) continue;
    // Never accept text input values, DOM snapshots containing PII, or raw URLs
    out.push({
      t: Math.max(0, Math.min(3600000, Math.round(Number(ev.t) || 0))),
      type,
      routeGroup,
      target: sanitizeLabel(ev.target || ''),
      scrollPct: ev.scrollPct !== undefined ? Math.max(0, Math.min(100, Math.round(Number(ev.scrollPct) || 0))) : undefined
    });
  }
  return out;
}

async function purgeExpiredSessions() {
  try {
    await run("DELETE FROM analytics_sessions WHERE expires_at <= datetime('now')");
  } catch {
    // Ignore purge error
  }
}

router.post('/collect', collectLimiter, requireAuth, verifyCsrf, async (req, res) => {
  try {
    const userRow = await get(
      'SELECT age_group, analytics_opt_in FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!userRow || userRow.age_group !== 'adult' || Number(userRow.analytics_opt_in) !== 1) {
      return res.status(403).json({
        recorded: false,
        reason: 'Analytics collection requires confirmed adult eligibility and explicit opt-in.'
      });
    }

    const routeGroup = String(req.body.routeGroup || '').trim();
    if (!ALLOWED_ROUTE_GROUPS.has(routeGroup)) {
      return res.status(400).json({
        recorded: false,
        reason: 'Route is not allowlisted for public discovery analytics.'
      });
    }

    const deviceClass = ALLOWED_DEVICES.has(String(req.body.deviceClass || ''))
      ? String(req.body.deviceClass)
      : 'desktop';
    const durationMs = Math.max(0, Math.min(3600000, Math.round(Number(req.body.durationMs) || 0)));
    const funnelStage = sanitizeLabel(req.body.funnelStage || routeGroup);
    const events = sanitizeEvents(req.body.events || []);

    if (events.length === 0) {
      return res.status(400).json({ recorded: false, reason: 'No valid sanitized discovery events provided.' });
    }

    const sessionId = 'an_' + uuidv4().replace(/-/g, '').slice(0, 16);
    const expiresAt = new Date(Date.now() + RETENTION_DAYS * 86400000).toISOString().replace('T', ' ').slice(0, 19);

    await purgeExpiredSessions();
    await run(
      `INSERT INTO analytics_sessions (id, route_group, device_class, duration_ms, event_count, funnel_stage, events_json, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [sessionId, routeGroup, deviceClass, durationMs, events.length, funnelStage, JSON.stringify(events), expiresAt]
    );

    return res.status(201).json({ recorded: true, sessionId, eventCount: events.length });
  } catch (err) {
    console.error('Analytics collect error:', err);
    return res.status(500).json({ recorded: false, error: 'Failed to store sanitized session summary.' });
  }
});

// Admin-only read & replay routes
router.get('/admin/summary', requireRole('admin'), async (req, res) => {
  await purgeExpiredSessions();
  const totalSessions = Number((await get('SELECT COUNT(*) AS c FROM analytics_sessions'))?.c || 0);
  const optedInAdults = Number(
    (await get("SELECT COUNT(*) AS c FROM users WHERE age_group = 'adult' AND analytics_opt_in = 1"))?.c || 0
  );
  const byRoute = await all(
    'SELECT route_group, COUNT(*) AS sessions, AVG(duration_ms) AS avg_duration_ms FROM analytics_sessions GROUP BY route_group ORDER BY sessions DESC'
  );
  const byDevice = await all(
    'SELECT device_class, COUNT(*) AS sessions FROM analytics_sessions GROUP BY device_class ORDER BY sessions DESC'
  );
  const funnel = await all(
    'SELECT funnel_stage, COUNT(*) AS sessions FROM analytics_sessions GROUP BY funnel_stage ORDER BY sessions DESC'
  );
  return res.json({
    retentionDays: RETENTION_DAYS,
    totalSessions,
    optedInAdults,
    byRoute,
    byDevice,
    funnel
  });
});

router.get('/admin/sessions', requireRole('admin'), async (req, res) => {
  await purgeExpiredSessions();
  const rows = await all(
    `SELECT id, route_group, device_class, duration_ms, event_count, funnel_stage, created_at, expires_at
     FROM analytics_sessions
     ORDER BY created_at DESC LIMIT 50`
  );
  await audit.recordActivity({
    actorId: req.user.id,
    actorRole: 'admin',
    action: 'ANALYTICS_SESSIONS_VIEWED',
    targetType: 'analytics',
    targetId: 'list',
    details: `Viewed ${rows.length} pseudonymous consented discovery sessions`
  });
  return res.json({ sessions: rows });
});

router.get('/admin/sessions/:id', requireRole('admin'), async (req, res) => {
  const row = await get(
    'SELECT id, route_group, device_class, duration_ms, event_count, funnel_stage, events_json, created_at, expires_at FROM analytics_sessions WHERE id = ?',
    [req.params.id]
  );
  if (!row) return res.status(404).json({ error: 'Session not found.' });
  let events = [];
  try { events = JSON.parse(row.events_json || '[]'); } catch { events = []; }
  await audit.recordActivity({
    actorId: req.user.id,
    actorRole: 'admin',
    action: 'ANALYTICS_REPLAY_VIEWED',
    targetType: 'analytics_session',
    targetId: row.id,
    details: `Viewed sanitized replay timeline for pseudonymous session ${row.id}`
  });
  return res.json({
    session: {
      id: row.id,
      routeGroup: row.route_group,
      deviceClass: row.device_class,
      durationMs: row.duration_ms,
      eventCount: row.event_count,
      funnelStage: row.funnel_stage,
      createdAt: row.created_at,
      expiresAt: row.expires_at,
      events
    }
  });
});

router.delete('/admin/purge', requireRole('admin'), verifyCsrf, async (req, res) => {
  const result = await run('DELETE FROM analytics_sessions');
  await audit.recordActivity({
    actorId: req.user.id,
    actorRole: 'admin',
    action: 'ANALYTICS_PURGED',
    targetType: 'analytics',
    targetId: 'all',
    details: `Purged ${result.changes} pseudonymous analytics sessions`
  });
  return res.json({ ok: true, deleted: result.changes });
});

module.exports = router;
