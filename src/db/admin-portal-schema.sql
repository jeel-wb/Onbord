-- ============================================================================
-- ONBOARDS Admin Portal Database Schema (SQLite)
-- Adds dedicated Admin Portal governance, configuration, moderation queue,
-- RBAC permission matrix, announcements, and snapshot audit tables.
-- ============================================================================

CREATE TABLE IF NOT EXISTS admin_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL,
  value_type TEXT NOT NULL DEFAULT 'string',
  category TEXT NOT NULL DEFAULT 'platform',
  description TEXT,
  is_public INTEGER NOT NULL DEFAULT 0,
  updated_by INTEGER,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_role_permissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role_code TEXT NOT NULL,
  permission_key TEXT NOT NULL,
  can_read INTEGER NOT NULL DEFAULT 1,
  can_write INTEGER NOT NULL DEFAULT 0,
  can_delete INTEGER NOT NULL DEFAULT 0,
  can_export INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(role_code, permission_key)
);

CREATE TABLE IF NOT EXISTS admin_moderation_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  title TEXT NOT NULL,
  submitted_by TEXT,
  priority TEXT NOT NULL DEFAULT 'normal',
  status TEXT NOT NULL DEFAULT 'pending',
  sla_due_at TEXT,
  assigned_admin_id INTEGER,
  resolution_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT
);

CREATE TABLE IF NOT EXISTS admin_db_snapshots (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  table_name TEXT NOT NULL,
  export_format TEXT NOT NULL DEFAULT 'csv',
  row_count INTEGER NOT NULL DEFAULT 0,
  checksum_sha256 TEXT,
  exported_by INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_by INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_admin_mod_status ON admin_moderation_queue(status, priority);
CREATE INDEX IF NOT EXISTS idx_admin_mod_entity ON admin_moderation_queue(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_admin_snap_table ON admin_db_snapshots(table_name, created_at);
CREATE INDEX IF NOT EXISTS idx_admin_ann_active ON admin_announcements(is_active);
