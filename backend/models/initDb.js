const { Pool } = require('pg');
const path = require('path');

let sqlite3 = null;
let open = null;

async function loadSqlite() {
  if (!sqlite3) {
    sqlite3 = require('sqlite3');
    const sqlite = require('sqlite');
    open = sqlite.open;
  }
}

const isProduction = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true' || process.env.FLY === 'true' || process.env.ORACLE_CLOUD === 'true' || process.env.RAILWAY === 'true' || process.env.NORTHFLANK === 'true' || process.env.REPLIT === 'true';

const SQLITE_SCHEMA = `
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  t_id TEXT NOT NULL,
  name TEXT,
  info TEXT,
  source_type TEXT DEFAULT 'web',
  email TEXT UNIQUE,
  password_hash TEXT,
  role TEXT DEFAULT 'member',
  preferences TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Accounts table
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  mail TEXT UNIQUE,
  name TEXT,
  password_hash TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Requests table (original requests)
CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  composite_key TEXT UNIQUE,
  t_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  text TEXT NOT NULL,
  info TEXT,
  source_type TEXT DEFAULT 'web',
  status TEXT DEFAULT 'new',
  initial_timeline TEXT,
  agreed_timeline TEXT,
  email_draft TEXT,
  locked INTEGER DEFAULT 0,
  locked_at DATETIME,
  sha256_hash TEXT,
  discrepancies TEXT,
  file_upload_path TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_requests_user ON requests(user_id);
CREATE INDEX IF NOT EXISTS idx_requests_composite ON requests(composite_key);

-- Discussions table (clarification rounds)
CREATE TABLE IF NOT EXISTS discussions (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  request_id TEXT NOT NULL,
  user_id TEXT,
  round INTEGER DEFAULT 1,
  user_selections TEXT,
  ai_interpretation TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (request_id) REFERENCES requests(id),
  FOREIGN KEY (user_id) REFERENCES accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_discussions_request ON discussions(request_id);

-- Agreements table (locked hashes)
CREATE TABLE IF NOT EXISTS agreements (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  request_id TEXT NOT NULL,
  hash TEXT NOT NULL,
  human_summary TEXT,
  discrepancies TEXT,
  locked INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (request_id) REFERENCES requests(id)
);

-- Team members
CREATE TABLE IF NOT EXISTS team_members (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  key TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT DEFAULT 'member',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES accounts(id)
);

-- User keywords (per-user term history)
CREATE TABLE IF NOT EXISTS user_keywords (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  user_id TEXT NOT NULL,
  term TEXT NOT NULL,
  meaning TEXT,
  source TEXT DEFAULT 'quiz',
  file_upload_path TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, term),
  FOREIGN KEY (user_id) REFERENCES accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_user_keywords_user ON user_keywords(user_id);

-- Invites table
CREATE TABLE IF NOT EXISTS invites (
  id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
  email TEXT NOT NULL,
  role TEXT DEFAULT 'member',
  invited_by TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  expires_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invited_by) REFERENCES accounts(id)
);
`;

const PG_SCHEMA = `
-- Users table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  t_id TEXT NOT NULL,
  name TEXT,
  info TEXT,
  source_type TEXT DEFAULT 'web',
  email TEXT UNIQUE,
  password_hash TEXT,
  role TEXT DEFAULT 'member',
  preferences TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Accounts table
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  mail TEXT UNIQUE,
  name TEXT,
  password_hash TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Requests table (original requests)
CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  composite_key TEXT UNIQUE,
  t_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  text TEXT NOT NULL,
  info TEXT,
  source_type TEXT DEFAULT 'web',
  status TEXT DEFAULT 'new',
  initial_timeline TEXT,
  agreed_timeline TEXT,
  email_draft TEXT,
  locked BOOLEAN DEFAULT false,
  locked_at TIMESTAMP,
  sha256_hash TEXT,
  discrepancies TEXT,
  file_upload_path TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_requests_user ON requests(user_id);
CREATE INDEX IF NOT EXISTS idx_requests_composite ON requests(composite_key);

-- Discussions table (clarification rounds)
CREATE TABLE IF NOT EXISTS discussions (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id TEXT NOT NULL,
  user_id TEXT,
  round INTEGER DEFAULT 1,
  user_selections TEXT,
  ai_interpretation TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (request_id) REFERENCES requests(id),
  FOREIGN KEY (user_id) REFERENCES accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_discussions_request ON discussions(request_id);

-- Agreements table (locked hashes)
CREATE TABLE IF NOT EXISTS agreements (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id TEXT NOT NULL,
  hash TEXT NOT NULL,
  human_summary TEXT,
  discrepancies TEXT,
  locked BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (request_id) REFERENCES requests(id)
);

-- Team members
CREATE TABLE IF NOT EXISTS team_members (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT DEFAULT 'member',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES accounts(id)
);

-- User keywords (per-user term history)
CREATE TABLE IF NOT EXISTS user_keywords (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  term TEXT NOT NULL,
  meaning TEXT,
  source TEXT DEFAULT 'quiz',
  file_upload_path TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, term),
  FOREIGN KEY (user_id) REFERENCES accounts(id)
);

CREATE INDEX IF NOT EXISTS idx_user_keywords_user ON user_keywords(user_id);

-- Invites table
CREATE TABLE IF NOT EXISTS invites (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  role TEXT DEFAULT 'member',
  invited_by TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (invited_by) REFERENCES accounts(id)
);
`;

async function initDb() {
  const pool = process.env.DATABASE_URL ? new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  }) : null;

  if (pool) {
    // PostgreSQL
    const schema = PG_SCHEMA;
    for (const statement of schema.split(';').filter(s => s.trim())) {
      if (statement.trim()) {
        await pool.query(statement);
      }
    }

    // Migration: ensure updated_at column exists
    try {
      await pool.query("ALTER TABLE requests ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP;");
    } catch (e) {}

    console.log('PostgreSQL database initialized');
    return pool;
  }

  // SQLite fallback - only load when needed
  await loadSqlite();

  const dbDir = isProduction ? '/app/data' : path.join(__dirname, '../../data');
  const dbPath = path.join(dbDir, 'clearbrief.db');

  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  for (const statement of SQLITE_SCHEMA.split(';').filter(s => s.trim())) {
    if (statement.trim()) {
      await db.exec(statement);
    }
  }

  // Migration: ensure updated_at column exists in requests table
  try {
    await db.exec('ALTER TABLE requests ADD COLUMN updated_at DATETIME;');
  } catch (e) {}

  console.log('SQLite database initialized');
  return db;
}

module.exports = { initDb };