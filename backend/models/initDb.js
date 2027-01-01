const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

// Use mounted volume on Render (/app/data) or local data folder
const isProduction = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';
const dbDir = isProduction ? '/app/data' : path.join(__dirname, '../../data');
const dbPath = path.join(dbDir, 'clearbrief.db');

const SCHEMA = `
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
  FOREIGN KEY (user_id) REFERENCES users(id)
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
  FOREIGN KEY (user_id) REFERENCES users(id)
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
  FOREIGN KEY (user_id) REFERENCES users(id)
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
  FOREIGN KEY (user_id) REFERENCES users(id)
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
  FOREIGN KEY (invited_by) REFERENCES users(id)
);
`;

async function initDb() {
  const db = await open({
    filename: dbPath,
    driver: sqlite3.Database
  });

  for (const statement of SCHEMA.split(';').filter(s => s.trim())) {
    if (statement.trim()) {
      await db.exec(statement);
    }
  }

  // Migration: ensure composite_key column exists in requests table
  try {
    await db.exec('ALTER TABLE requests ADD COLUMN composite_key TEXT;');
    await db.exec('UPDATE requests SET composite_key = id WHERE composite_key IS NULL;');
    await db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_requests_composite ON requests(composite_key);');
    await db.exec('CREATE INDEX IF NOT EXISTS idx_requests_user ON requests(user_id);');
    console.log('Applied requests table migrations');
  } catch (e) {
    // Column may already exist
  }

  // Migration: ensure updated_at column exists in requests table
  try {
    await db.exec('ALTER TABLE requests ADD COLUMN updated_at DATETIME;');
    console.log('Applied updated_at column migration');
  } catch (e) {
    // Column may already exist
  }

  // Migration: ensure idx_discussions_request exists
  try {
    await db.exec('CREATE INDEX IF NOT EXISTS idx_discussions_request ON discussions(request_id);');
  } catch (e) {}

  // Migration: ensure idx_user_keywords_user exists
  try {
    await db.exec('CREATE INDEX IF NOT EXISTS idx_user_keywords_user ON user_keywords(user_id);');
  } catch (e) {}

  console.log('Database initialized');
  return db;
}

module.exports = { initDb, dbPath, SCHEMA };