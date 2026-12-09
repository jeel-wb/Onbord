const { v4: uuidv4 } = require('uuid');
const { get, run } = require('../db/database');

const SESSION_COOKIE = 'onbords_sid';
const CSRF_COOKIE = 'onbords_csrf';

function nowUtcString() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

async function attachSession(req, _res, next) {
  try {
    const sid = req.cookies?.[SESSION_COOKIE];
    if (!sid) {
      req.user = null;
      req.session = null;
      return next();
    }
    const nowStr = nowUtcString();
    const row = await get(
      `SELECT s.id AS sid, s.csrf_token, s.expires_at,
              u.id, u.name, u.email, u.phone, u.is_active, u.email_verified, r.name AS role
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       JOIN roles r ON r.id = u.role_id
       WHERE s.id = ? AND CAST(s.expires_at AS TEXT) > ?`,
      [sid, nowStr]
    );
    if (!row || !row.is_active) {
      req.user = null;
      req.session = null;
      return next();
    }
    req.session = { id: row.sid, csrfToken: row.csrf_token, expiresAt: row.expires_at };
    req.user = {
      id: row.id,
      name: row.name,
      email: row.email,
      phone: row.phone,
      role: row.role,
      emailVerified: Boolean(row.email_verified)
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  return next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied for your account role.' });
    }
    return next();
  };
}

function verifyCsrf(req, res, next) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }
  const headerToken = req.headers['x-csrf-token'];
  const cookieToken = req.cookies?.[CSRF_COOKIE];
  const expected = req.session ? req.session.csrfToken : cookieToken;

  if (!headerToken || !expected || headerToken !== expected) {
    return res.status(403).json({ error: 'Invalid or missing CSRF token. Refresh and try again.' });
  }
  return next();
}

async function createSession(res, userId, maxAgeMs = 7 * 24 * 60 * 60 * 1000) {
  const sid = uuidv4();
  const csrfToken = uuidv4();
  const expiresAt = new Date(Date.now() + maxAgeMs).toISOString().replace('T', ' ').slice(0, 19);
  await run('INSERT INTO sessions (id, user_id, csrf_token, expires_at) VALUES (?, ?, ?, ?)', [sid, userId, csrfToken, expiresAt]);

  const isProd = process.env.COOKIE_SECURE === 'true';
  res.cookie(SESSION_COOKIE, sid, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: maxAgeMs
  });
  res.cookie(CSRF_COOKIE, csrfToken, {
    httpOnly: false,
    sameSite: 'lax',
    secure: isProd,
    maxAge: maxAgeMs
  });
  return { sid, csrfToken };
}

module.exports = {
  SESSION_COOKIE,
  CSRF_COOKIE,
  attachSession,
  requireAuth,
  requireRole,
  verifyCsrf,
  createSession
};
