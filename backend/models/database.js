const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

// Use mounted volume on Render (/app/data) or local data folder
const isProduction = process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';
const dbDir = isProduction ? '/app/data' : path.join(__dirname, '../../data');
const dbPath = path.join(dbDir, 'clearbrief.db');

async function getDb() {
  return await open({
    filename: dbPath,
    driver: sqlite3.Database
  });
}

async function getDbReady() {
  const db = await getDb();
  return db;
}

module.exports = { getDb, getDbReady, dbPath };