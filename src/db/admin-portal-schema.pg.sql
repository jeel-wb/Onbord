-- ============================================================================
-- ONBOARDS Admin Portal Database Schema (PostgreSQL)
-- Production PostgreSQL DDL for Admin Portal governance & database management.
-- ============================================================================

CREATE TABLE IF NOT EXISTS admin_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL,
  value_type TEXT NOT NULL DEFAULT 'string',
  category TEXT NOT NULL DEFAULT 'platform',
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  updated_by INTEGER,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_role_permissions (
  id SERIAL PRIMARY KEY,
  role_code TEXT NOT NULL,
  permission_key TEXT NOT NULL,
  can_read BOOLEAN NOT NULL DEFAULT TRUE,
  can_write BOOLEAN NOT NULL DEFAULT FALSE,
  can_delete BOOLEAN NOT NULL DEFAULT FALSE,
  can_export BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(role_code, permission_key)
);

CREATE TABLE IF NOT EXISTS admin_moderation_queue (
  id SERIAL PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  title TEXT NOT NULL,
  submitted_by TEXT,
  priority TEXT NOT NULL DEFAULT 'normal',
  status TEXT NOT NULL DEFAULT 'pending',
  sla_due_at TIMESTAMPTZ,
  assigned_admin_id INTEGER,
  resolution_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS admin_db_snapshots (
  id SERIAL PRIMARY KEY,
  table_name TEXT NOT NULL,
  export_format TEXT NOT NULL DEFAULT 'csv',
  row_count INTEGER NOT NULL DEFAULT 0,
  checksum_sha256 TEXT,
  exported_by INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_announcements (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_by INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_admin_mod_status ON admin_moderation_queue(status, priority);
CREATE INDEX IF NOT EXISTS idx_admin_mod_entity ON admin_moderation_queue(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_admin_snap_table ON admin_db_snapshots(table_name, created_at);
CREATE INDEX IF NOT EXISTS idx_admin_ann_active ON admin_announcements(is_active);
