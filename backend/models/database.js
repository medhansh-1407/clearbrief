const sqlite3 = require('sqlite3');
const { open } = require('sqlite');
const path = require('path');

const dbPath = path.join(__dirname, '../../data/clearbrief.db');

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