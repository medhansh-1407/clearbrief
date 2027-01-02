const { getDb } = require('../models/database');
const bcrypt = require('bcrypt');

async function createAccount(req, res) {
  try {
    const { email, name, company, password } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email is required' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const db = await getDb();
    const now = new Date().toISOString();
    const userId = `user_${Date.now()}`;
    const passwordHash = await bcrypt.hash(password, 10);

    try {
      const result = await db.run(
        `INSERT INTO accounts (id, mail, name, password_hash, created_at)
         VALUES ($1::text, $2, $3, $4, $5::timestamp)`,
        [userId, email, name || '', passwordHash, now]
      );

      res.status(201).json({
        id: userId,
        email,
        name,
        company: company || '',
        preferences: { theme: 'light' }
      });
    } catch (insertErr) {
      // Check for UNIQUE constraint error (PostgreSQL: 23505, SQLite: SQLITE_CONSTRAINT/errno 19)
      if (insertErr.code === '23505' || insertErr.code === 'SQLITE_CONSTRAINT' || insertErr.errno === 19 || (insertErr.message && (insertErr.message.includes('UNIQUE constraint failed') || insertErr.message.includes('duplicate key value violates unique constraint')))) {
        return res.status(409).json({ error: 'Account with this email already exists' });
      }
      throw insertErr;
    }
  } catch (err) {
    console.error('Create account error:', err);
    res.status(500).json({ error: 'Failed to create account' });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const db = await getDb();
    const account = await db.get('SELECT * FROM accounts WHERE mail = $1', [email]);

    if (!account) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const valid = await bcrypt.compare(password, account.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    res.json({
      id: account.id,
      email: account.mail,
      name: account.name,
      company: account.company || '',
      preferences: { theme: 'light' }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
}

async function getUserKeywords(req, res) {
  try {
    const db = await getDb();
    const rows = await db.all(
      `SELECT term, meaning, source, created_at FROM user_keywords WHERE user_id = $1 ORDER BY created_at ASC`,
      [req.params.userId]
    );

    const keywords = rows.map(row => ({
      term: row.term,
      meaning: row.meaning,
      source: row.source
    }));

    res.json({ userId: req.params.userId, keywords });
  } catch (err) {
    // If table doesn't exist, return empty
    res.json({ userId: req.params.userId, keywords: [] });
  }
}

async function addKeyword(req, res) {
  try {
    const { userId, term, meaning, source } = req.body;
    if (!userId || !term) {
      return res.status(400).json({ error: 'User ID and term are required' });
    }

    const db = await getDb();
    const now = new Date().toISOString();

    // Use ON CONFLICT to preserve original created_at
    const result = await db.run(
      `INSERT INTO user_keywords (id, user_id, term, meaning, source, created_at)
       VALUES ($1, $2, $3, $4, $5, $6::timestamp)
       ON CONFLICT(user_id, term) DO UPDATE SET
         meaning = excluded.meaning,
         source = excluded.source,
         created_at = COALESCE(user_keywords.created_at, excluded.created_at)`,
      [`uk-${userId}-${term}`, userId, term, meaning || term, source || 'manual', now]
    );

    res.status(201).json({
      term,
      meaning: meaning || term,
      source: source || 'manual'
    });
  } catch (err) {
    console.error('Add keyword error:', err);
    res.status(500).json({ error: 'Failed to add keyword' });
  }
}

module.exports = {
  createAccount,
  login,
  getUserKeywords,
  addKeyword
};