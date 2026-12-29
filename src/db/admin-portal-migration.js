'use strict';

const fs = require('fs');
const path = require('path');
const db = require('./database');

const DEFAULT_ADMIN_SETTINGS = [
  ['app_city', 'Ahmedabad', 'string', 'platform', 'Single-city operational lock (66 Ahmedabad localities)', 1],
  ['app_timezone', 'Asia/Kolkata', 'string', 'platform', 'Canonical platform timezone (IST)', 1],
  ['vendor_removal_sla_hours', '24', 'number', 'compliance', 'Maximum business hours to act on vendor takedown requests', 0],
  ['qr_pickup_pass_enabled', 'true', 'boolean', 'safety', 'Auto-issue QR Pickup Pass for confirmed kids vertical bookings', 1],
  ['guest_booking_blocked', 'true', 'boolean', 'security', 'Require authenticated account before seat booking or birthday concierge', 0],
  ['minor_guardian_consent_required', 'true', 'boolean', 'compliance', 'Block under-18 bookings until verified parent/guardian consent', 0],
  ['allow_free_zero_pricing', 'true', 'boolean', 'pricing', 'Allow honest ₹0 free events (ban ₹1 placeholder fees)', 1],
  ['maintenance_mode', 'false', 'boolean', 'platform', 'Toggle platform-wide maintenance banner', 0]
];

const DEFAULT_ROLE_PERMISSIONS = [
  ['super_admin', 'database.explorer', 1, 1, 1, 1],
  ['super_admin', 'users.manage', 1, 1, 1, 1],
  ['super_admin', 'listings.moderate', 1, 1, 1, 1],
  ['super_admin', 'bookings.manage', 1, 1, 1, 1],
  ['super_admin', 'birthdays.concierge', 1, 1, 1, 1],
  ['super_admin', 'settings.platform', 1, 1, 0, 1],
  ['moderator', 'listings.moderate', 1, 1, 0, 1],
  ['moderator', 'reviews.moderate', 1, 1, 0, 0],
  ['moderator', 'birthdays.concierge', 1, 1, 0, 0],
  ['finance_admin', 'bookings.manage', 1, 1, 0, 1],
  ['finance_admin', 'reports.finance', 1, 0, 0, 1],
  ['support_agent', 'enquiries.manage', 1, 1, 0, 0],
  ['support_agent', 'bookings.manage', 1, 0, 0, 0]
];

const DEFAULT_MODERATION_ITEMS = [
  ['vendor_verification', 'vnd-bopal-01', 'Little Canopy Playzone — Safety & GST Check', 'Bopal Partner Desk', 'high', 'pending'],
  ['listing', 'lst-stem-02', 'Weekend Mini-Rover Robotics Lab — Batch Verification', 'Vastrapur Maker Academy', 'normal', 'pending'],
  ['birthday_inquiry', 'bday-sbr-01', 'Sindhu Bhavan Road Birthday Venue Quote Match', 'Ahmedabad Parent Concierge', 'normal', 'pending']
];

const DEFAULT_ANNOUNCEMENTS = [
  [
    'Ahmedabad Single-City Guard Active',
    'All public listings, SEO routes, and sitemap entries are locked to Ahmedabad (66 localities) in Asia/Kolkata (IST). Out-of-city leads route to out_of_city_waitlist.',
    'info'
  ]
];

async function runAdminPortalMigrations() {
  const schemaFile = db.isPostgres ? 'admin-portal-schema.pg.sql' : 'admin-portal-schema.sql';
  const sql = fs.readFileSync(path.join(__dirname, schemaFile), 'utf8');
  await db.exec(sql);

  for (const [key, val, type, cat, desc, isPub] of DEFAULT_ADMIN_SETTINGS) {
    const existing = await db.get('SELECT setting_key FROM admin_settings WHERE setting_key = ?', [key]);
    if (!existing) {
      await db.run(
        'INSERT INTO admin_settings (setting_key, setting_value, value_type, category, description, is_public) VALUES (?, ?, ?, ?, ?, ?)',
        [key, val, type, cat, desc, db.isPostgres ? Boolean(isPub) : isPub]
      );
    }
  }

  for (const [role, perm, r, w, d, exp] of DEFAULT_ROLE_PERMISSIONS) {
    const existing = await db.get(
      'SELECT id FROM admin_role_permissions WHERE role_code = ? AND permission_key = ?',
      [role, perm]
    );
    if (!existing) {
      await db.run(
        'INSERT INTO admin_role_permissions (role_code, permission_key, can_read, can_write, can_delete, can_export) VALUES (?, ?, ?, ?, ?, ?)',
        [
          role,
          perm,
          db.isPostgres ? Boolean(r) : r,
          db.isPostgres ? Boolean(w) : w,
          db.isPostgres ? Boolean(d) : d,
          db.isPostgres ? Boolean(exp) : exp
        ]
      );
    }
  }

  const modCount = Number((await db.get('SELECT COUNT(*) AS c FROM admin_moderation_queue'))?.c || 0);
  if (modCount === 0) {
    const slaDue = new Date(Date.now() + 24 * 3600 * 1000).toISOString();
    for (const [etype, eid, title, sub, prio, status] of DEFAULT_MODERATION_ITEMS) {
      await db.run(
        'INSERT INTO admin_moderation_queue (entity_type, entity_id, title, submitted_by, priority, status, sla_due_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [etype, eid, title, sub, prio, status, slaDue]
      );
    }
  }

  const annCount = Number((await db.get('SELECT COUNT(*) AS c FROM admin_announcements'))?.c || 0);
  if (annCount === 0) {
    for (const [title, body, sev] of DEFAULT_ANNOUNCEMENTS) {
      await db.run(
        'INSERT INTO admin_announcements (title, body, severity, is_active) VALUES (?, ?, ?, ?)',
        [title, body, sev, db.isPostgres ? true : 1]
      );
    }
  }
}

module.exports = { runAdminPortalMigrations };
