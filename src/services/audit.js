/**
 * ONBOARDS — Unified Persistent Audit Logging Service (src/services/audit.js)
 * Records meaningful user, institute, and admin events without ever storing secrets.
 * Automatically broadcasts new audit events to connected Admin SSE dashboards.
 */
const { run } = require('../db/database');
const realtime = require('./realtime');

const SECRET_KEY_RE = /(password|pass|otp|token|secret|cookie|hash|authorization)/i;

function sanitizeChangedFields(obj) {
  if (!obj || typeof obj !== 'object') return null;
  const clean = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SECRET_KEY_RE.test(k)) continue;
    clean[k] = v;
  }
  return Object.keys(clean).length ? JSON.stringify(clean) : null;
}

async function recordActivity({
  actorId = null,
  actorRole = 'system',
  action,
  targetType = '',
  targetId = '',
  details = '',
  changedFields = null
}) {
  const safeFields = sanitizeChangedFields(changedFields);
  try {
    const ins = await run(
      `INSERT INTO admin_activity_logs (admin_user_id, actor_role, action, target_type, target_id, details, changed_fields)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [actorId, actorRole, action, targetType, String(targetId || ''), String(details || ''), safeFields]
    );

    realtime.emitToAdmins('activity', {
      id: ins.lastID,
      actorId,
      actorRole,
      action,
      targetType,
      targetId: String(targetId || ''),
      details: String(details || ''),
      changedFields: safeFields
    });
    return ins.lastID;
  } catch (err) {
    console.error('Audit log error:', err.message);
    return null;
  }
}

module.exports = {
  recordActivity,
  sanitizeChangedFields
};
