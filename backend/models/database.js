const { Pool } = require('pg');
const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

let pgPool = null;

function getPgPool() {
  if (!pgPool && process.env.DATABASE_URL) {
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
    });
  }
  return pgPool;
}

async function getDb() {
  const pool = getPgPool();
  if (pool) {
    const client = await pool.connect();
    return {
      run: async (sql, params = []) => {
        // Convert SQLite ? placeholders to PostgreSQL $1, $2, etc.
        const pgSql = sql.replace(/\?/g, (_, i) => `$${i + 1}`);
        const result = await client.query(pgSql, params);
        return { lastID: result.rows[0]?.id || result.rowCount, changes: result.rowCount };
      },
      get: async (sql, params = []) => {
        const pgSql = sql.replace(/\?/g, (_, i) => `$${i + 1}`);
        const result = await client.query(pgSql, params);
        return result.rows[0] || null;
      },
      all: async (sql, params = []) => {
        const pgSql = sql.replace(/\?/g, (_, i) => `$${i + 1}`);
        const result = await client.query(pgSql, params);
        return result.rows;
      },
      exec: async (sql) => {
        await client.query(sql);
      },
      close: () => client.release()
    };
  }

  // Local SQLite fallback
  const isProduction = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';
  const dbDir = isProduction ? '/app/data' : path.join(__dirname, '../../data');
  const dbPath = path.join(dbDir, 'clearbrief.db');

  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  return {
    run: async (sql, params = []) => {
      const result = await db.run(sql, params);
      return { lastID: result.lastID, changes: result.changes };
    },
    get: async (sql, params = []) => db.get(sql, params),
    all: async (sql, params = []) => db.all(sql, params),
    exec: async (sql) => db.exec(sql),
    close: () => db.close()
  };
}

async function getDbReady() {
  return getDb();
}

module.exports = { getDb, getDbReady };