const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const isPostgres = Boolean(process.env.DATABASE_URL);
const dbPath = path.resolve(process.cwd(), process.env.DATABASE_PATH || './data/onbords.sqlite');

let SQL = null;
let dbInstance = null;
let initPromise = null;
let pgPool = null;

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

function persist() {
  if (isPostgres || !dbInstance) return;
  const data = dbInstance.export();
  const tmpPath = dbPath + '.tmp';
  fs.writeFileSync(tmpPath, Buffer.from(data));
  fs.renameSync(tmpPath, dbPath);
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

  const db = await getDb();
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
  persist();
  return { lastID, changes };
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
  const db = await getDb();
  db.exec(sql);
  persist();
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

  const db = await getDb();
  db.exec('BEGIN TRANSACTION;');
  try {
    const tx = {
      run: async (sql, params = []) => {
        const stmt = db.prepare(sql);
        try {
          stmt.bind(params);
          stmt.step();
        } finally {
          stmt.free();
        }
        const lastRow = db.exec('SELECT last_insert_rowid() AS id, changes() AS ch');
        return {
          lastID: lastRow[0]?.values?.[0]?.[0] || 0,
          changes: lastRow[0]?.values?.[0]?.[1] || 0
        };
      },
      get: async (sql, params = []) => get(sql, params),
      all: async (sql, params = []) => all(sql, params)
    };
    const result = await fn(tx);
    db.exec('COMMIT;');
    persist();
    return result;
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch (_e) {}
    throw err;
  }
}

async function initSchema() {
  if (isPostgres) {
    const schemaPath = path.join(__dirname, 'schema.pg.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await exec(schemaSql);
    return;
  }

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
  const reviewCols = (await all('PRAGMA table_info(reviews)')).map((c) => c.name);
  if (!reviewCols.includes('status')) {
    db.exec("ALTER TABLE reviews ADD COLUMN status TEXT NOT NULL DEFAULT 'published';");
  }
  persist();
}

module.exports = { isPostgres, dbPath, getDb, run, get, all, exec, transaction, initSchema };
