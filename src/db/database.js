const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const isPostgres = Boolean(process.env.DATABASE_URL);
const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || './data/onbords.sqlite');

const RETRYABLE_FS_ERRORS = new Set(['EPERM', 'EBUSY', 'EACCES', 'ENOTEMPTY']);
const MAX_RENAME_RETRIES = 10;
const BASE_BACKOFF_MS = 25;
const MAX_BACKOFF_MS = 350;

let SQL = null;
let dbInstance = null;
let initPromise = null;
let pgPool = null;
let writeQueue = Promise.resolve();
let tmpCounter = 0;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function enqueueWrite(fn) {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => {});
  return next;
}

function convertSqlForPg(sql) {
  let idx = 0;
  let out = sql.replace(/\?/g, () => `$${++idx}`);
  out = out.replace(/datetime\('now'\)/gi, 'CURRENT_TIMESTAMP');
  out = out.replace(/INSERT OR IGNORE INTO/gi, 'INSERT INTO');
  if (/INSERT INTO/i.test(sql) && /INSERT OR IGNORE/i.test(sql) && !/ON CONFLICT/i.test(out)) {
    out = out.replace(/;?\s*$/, ' ON CONFLICT DO NOTHING');
  }
  return out;
}

async function getPgPool() {
  if (!pgPool) {
    const { Pool } = require('pg');
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_SSL === 'false' ? false : { rejectUnauthorized: false }
    });
  }
  return pgPool;
}

async function getDb() {
  if (isPostgres) return getPgPool();
  if (dbInstance) return dbInstance;
  if (!initPromise) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    initPromise = (async () => {
      SQL = await initSqlJs();
      if (fs.existsSync(dbPath)) {
        const fileBuf = fs.readFileSync(dbPath);
        dbInstance = new SQL.Database(fileBuf);
      } else {
        dbInstance = new SQL.Database();
      }
      dbInstance.exec('PRAGMA foreign_keys = ON;');
      return dbInstance;
    })();
  }
  return initPromise;
}

async function writeTempFileDurable(tmpPath, buf) {
  const fh = await fs.promises.open(tmpPath, 'w');
  try {
    await fh.writeFile(buf);
    await fh.sync();
  } finally {
    await fh.close();
  }
}

async function safeUnlinkTemp(tmpPath) {
  try {
    await fs.promises.unlink(tmpPath);
  } catch (err) {
    if (err && err.code !== 'ENOENT') {
      // Best-effort cleanup of stale temp file only; never touches dbPath
    }
  }
}

async function persistUnlocked() {
  if (isPostgres || !dbInstance) return;
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const buf = Buffer.from(dbInstance.export());
  tmpCounter = (tmpCounter + 1) % 1000000;
  const tmpPath = `${dbPath}.${process.pid}.${tmpCounter}.${Date.now()}.tmp`;

  try {
    await writeTempFileDurable(tmpPath, buf);

    let lastRenameErr = null;
    for (let attempt = 0; attempt <= MAX_RENAME_RETRIES; attempt++) {
      try {
        await fs.promises.rename(tmpPath, dbPath);
        return;
      } catch (err) {
        lastRenameErr = err;
        if (!err || !RETRYABLE_FS_ERRORS.has(err.code) || attempt === MAX_RENAME_RETRIES) {
          break;
        }
        const delay = Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * Math.pow(2, attempt)) + Math.floor(Math.random() * 15);
        await sleep(delay);
      }
    }

    // Windows fallback when antivirus/indexer holds rename-replace lock:
    // overwrite in place without ever deleting the original database file.
    if (lastRenameErr && RETRYABLE_FS_ERRORS.has(lastRenameErr.code)) {
      let lastCopyErr = null;
      for (let attempt = 0; attempt <= 5; attempt++) {
        try {
          await fs.promises.copyFile(tmpPath, dbPath);
          return;
        } catch (copyErr) {
          lastCopyErr = copyErr;
          if (!copyErr || !RETRYABLE_FS_ERRORS.has(copyErr.code) || attempt === 5) {
            break;
          }
          const delay = Math.min(MAX_BACKOFF_MS, BASE_BACKOFF_MS * Math.pow(2, attempt)) + Math.floor(Math.random() * 15);
          await sleep(delay);
        }
      }
      throw lastCopyErr || lastRenameErr;
    }

    if (lastRenameErr) throw lastRenameErr;
  } finally {
    await safeUnlinkTemp(tmpPath);
  }
}

async function persist() {
  if (isPostgres || !dbInstance) return;
  return enqueueWrite(() => persistUnlocked());
}

function runStatementSync(db, sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    stmt.step();
  } finally {
    stmt.free();
  }
  const lastRow = db.exec('SELECT last_insert_rowid() AS id, changes() AS ch');
  const lastID = lastRow[0]?.values?.[0]?.[0] || 0;
  const changes = lastRow[0]?.values?.[0]?.[1] || 0;
  return { lastID, changes };
}

async function run(sql, params = []) {
  if (isPostgres) {
    const pool = await getPgPool();
    let pgSql = convertSqlForPg(sql);
    const isInsert = /^\s*INSERT\s+/i.test(pgSql);
    if (isInsert && !/RETURNING\s+/i.test(pgSql)) {
      pgSql = pgSql.replace(/;?\s*$/, ' RETURNING *');
    }
    const res = await pool.query(pgSql, params);
    const first = res.rows?.[0];
    return {
      lastID: first && typeof first.id === 'number' ? first.id : 0,
      changes: res.rowCount || 0
    };
  }

  return enqueueWrite(async () => {
    const db = await getDb();
    const result = runStatementSync(db, sql, params);
    await persistUnlocked();
    return result;
  });
}

async function get(sql, params = []) {
  if (isPostgres) {
    const pool = await getPgPool();
    const res = await pool.query(convertSqlForPg(sql), params);
    return res.rows[0] || null;
  }

  const db = await getDb();
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    if (stmt.step()) {
      return stmt.getAsObject();
    }
    return null;
  } finally {
    stmt.free();
  }
}

async function all(sql, params = []) {
  if (isPostgres) {
    const pool = await getPgPool();
    const res = await pool.query(convertSqlForPg(sql), params);
    return res.rows || [];
  }

  const db = await getDb();
  const stmt = db.prepare(sql);
  const rows = [];
  try {
    stmt.bind(params);
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

async function exec(sql) {
  if (isPostgres) {
    const pool = await getPgPool();
    await pool.query(sql);
    return;
  }
  return enqueueWrite(async () => {
    const db = await getDb();
    db.exec(sql);
    const logCols = (await all('PRAGMA table_info(admin_activity_logs)')).map((c) => c.name);
    if (!logCols.includes('actor_role')) {
      db.exec("ALTER TABLE admin_activity_logs ADD COLUMN actor_role TEXT NOT NULL DEFAULT 'admin';");
    }
    if (!logCols.includes('changed_fields')) {
      db.exec('ALTER TABLE admin_activity_logs ADD COLUMN changed_fields TEXT;');
    }
    await persistUnlocked();
  });
}

async function transaction(fn) {
  if (isPostgres) {
    const pool = await getPgPool();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const tx = {
        run: async (sql, params = []) => {
          let pgSql = convertSqlForPg(sql);
          if (/^\s*INSERT\s+/i.test(pgSql) && !/RETURNING\s+/i.test(pgSql)) {
            pgSql = pgSql.replace(/;?\s*$/, ' RETURNING *');
          }
          const res = await client.query(pgSql, params);
          const first = res.rows?.[0];
          return { lastID: first && typeof first.id === 'number' ? first.id : 0, changes: res.rowCount || 0 };
        },
        get: async (sql, params = []) => {
          const res = await client.query(convertSqlForPg(sql), params);
          return res.rows[0] || null;
        },
        all: async (sql, params = []) => {
          const res = await client.query(convertSqlForPg(sql), params);
          return res.rows || [];
        }
      };
      const result = await fn(tx);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  return enqueueWrite(async () => {
    const db = await getDb();
    db.exec('BEGIN TRANSACTION;');
    try {
      const tx = {
        run: async (sql, params = []) => runStatementSync(db, sql, params),
        get: async (sql, params = []) => get(sql, params),
        all: async (sql, params = []) => all(sql, params)
      };
      const result = await fn(tx);
      db.exec('COMMIT;');
      await persistUnlocked();
      return result;
    } catch (err) {
      try { db.exec('ROLLBACK;'); } catch (_e) {}
      throw err;
    }
  });
}

async function initSchema() {
  if (isPostgres) {
    const schemaPath = path.join(__dirname, 'schema.pg.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await exec(schemaSql);

    // Safe, idempotent additive migrations for existing PostgreSQL databases
    const pgAlters = [
      'ALTER TABLE listings ADD COLUMN IF NOT EXISTS institute_name TEXT;',
      'ALTER TABLE listings ADD COLUMN IF NOT EXISTS syllabus TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified INTEGER NOT NULL DEFAULT 0;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified_at TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS dob TEXT;',
      "ALTER TABLE users ADD COLUMN IF NOT EXISTS age_group TEXT NOT NULL DEFAULT 'adult';",
      "ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_consent_status TEXT NOT NULL DEFAULT 'not_required';",
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_name TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_email TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_consent_token_hash TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_consent_expires_at TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_consent_verified_at TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_consent_revoked_at TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS guardian_consent_version TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_version TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_accepted_at TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS marketing_opt_in INTEGER NOT NULL DEFAULT 0;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS marketing_opt_in_at TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS marketing_unsubscribed_at TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS marketing_unsubscribe_token TEXT;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS analytics_opt_in INTEGER NOT NULL DEFAULT 0;',
      'ALTER TABLE users ADD COLUMN IF NOT EXISTS analytics_opt_in_at TEXT;',
      "ALTER TABLE reviews ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published';",
      "ALTER TABLE admin_activity_logs ADD COLUMN IF NOT EXISTS actor_role TEXT NOT NULL DEFAULT 'admin';",
      'ALTER TABLE admin_activity_logs ADD COLUMN IF NOT EXISTS changed_fields TEXT;'
    ];
    for (const stmt of pgAlters) {
      await exec(stmt);
    }

    const { runKidzCampMigrations } = require('./kidzcamp-migration');
    await runKidzCampMigrations();
    const { runAdminPortalMigrations } = require('./admin-portal-migration');
    await runAdminPortalMigrations();
    return;
  }

  await enqueueWrite(async () => {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    const db = await getDb();
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec(schemaSql);

    // Safe additive migrations for existing SQLite files
    const listingCols = (await all('PRAGMA table_info(listings)')).map((c) => c.name);
    if (!listingCols.includes('institute_name')) {
      db.exec('ALTER TABLE listings ADD COLUMN institute_name TEXT;');
    }
    if (!listingCols.includes('syllabus')) {
      db.exec('ALTER TABLE listings ADD COLUMN syllabus TEXT;');
    }
    const userCols = (await all('PRAGMA table_info(users)')).map((c) => c.name);
    if (!userCols.includes('email_verified')) {
      db.exec('ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0;');
    }
    if (!userCols.includes('email_verified_at')) {
      db.exec('ALTER TABLE users ADD COLUMN email_verified_at TEXT;');
    }
    const extraUserCols = [
      ['dob', 'TEXT'],
      ['age_group', "TEXT NOT NULL DEFAULT 'adult'"],
      ['guardian_consent_status', "TEXT NOT NULL DEFAULT 'not_required'"],
      ['guardian_name', 'TEXT'],
      ['guardian_email', 'TEXT'],
      ['guardian_consent_token_hash', 'TEXT'],
      ['guardian_consent_expires_at', 'TEXT'],
      ['guardian_consent_verified_at', 'TEXT'],
      ['guardian_consent_revoked_at', 'TEXT'],
      ['guardian_consent_version', 'TEXT'],
      ['terms_version', 'TEXT'],
      ['terms_accepted_at', 'TEXT'],
      ['marketing_opt_in', 'INTEGER NOT NULL DEFAULT 0'],
      ['marketing_opt_in_at', 'TEXT'],
      ['marketing_unsubscribed_at', 'TEXT'],
      ['marketing_unsubscribe_token', 'TEXT'],
      ['analytics_opt_in', 'INTEGER NOT NULL DEFAULT 0'],
      ['analytics_opt_in_at', 'TEXT']
    ];
    for (const [colName, colDef] of extraUserCols) {
      if (!userCols.includes(colName)) {
        db.exec(`ALTER TABLE users ADD COLUMN ${colName} ${colDef};`);
      }
    }
    const reviewCols = (await all('PRAGMA table_info(reviews)')).map((c) => c.name);
    if (!reviewCols.includes('status')) {
      db.exec("ALTER TABLE reviews ADD COLUMN status TEXT NOT NULL DEFAULT 'published';");
    }
    const logCols = (await all('PRAGMA table_info(admin_activity_logs)')).map((c) => c.name);
    if (!logCols.includes('actor_role')) {
      db.exec("ALTER TABLE admin_activity_logs ADD COLUMN actor_role TEXT NOT NULL DEFAULT 'admin';");
    }
    if (!logCols.includes('changed_fields')) {
      db.exec('ALTER TABLE admin_activity_logs ADD COLUMN changed_fields TEXT;');
    }
    await persistUnlocked();
  });
  const { runKidzCampMigrations } = require('./kidzcamp-migration');
  await runKidzCampMigrations();
  const { runAdminPortalMigrations } = require('./admin-portal-migration');
  await runAdminPortalMigrations();
}

module.exports = { isPostgres, dbPath, getDb, run, get, all, exec, transaction, initSchema, persist };
