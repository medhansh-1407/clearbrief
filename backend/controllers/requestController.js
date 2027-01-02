const { getDb } = require('../models/database');
const { generateCompositeKey } = require('../utils/compositeKey');
const { findDetectedTerms, getTermOptions, generateQuestion } = require('../utils/parser');
const crypto = require('crypto');

async function createRequest(req, res) {
  try {
    const { text, sender, source } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Request text is required' });
    }
    if (text.length > 50000) {
      return res.status(400).json({ error: 'Request too long (max 50000 chars)' });
    }

    const compositeKey = generateCompositeKey(text, sender || 'anonymous', new Date(), source || 'web');
    const detectedTerms = findDetectedTerms(text);

    const quizzes = detectedTerms.map(term => ({
      term: term.term,
      question: generateQuestion(term.term),
      options: getTermOptions(term.term),
      severity: term.severity
    }));

    const db = await getDb();
    const now = new Date().toISOString();
    const userId = (sender && sender !== 'anonymous') ? sender : null;

    let requestId;
    try {
      const result = await db.run(
        `INSERT INTO requests (id, composite_key, t_id, user_id, text, source_type, status, created_at)
         VALUES ($1::text, $2::text, $3::text, $4, $5, $6, 'new', $7::timestamp)`,
        [compositeKey, compositeKey, compositeKey, userId, text, source || 'web', now]
      );
      requestId = compositeKey;
    } catch (err) {
      // Check for UNIQUE constraint on composite_key (PostgreSQL: 23505, SQLite: SQLITE_CONSTRAINT/errno 19)
      if (err.code === '23505' || err.code === 'SQLITE_CONSTRAINT' || err.errno === 19 || (err.message && (err.message.includes('UNIQUE constraint failed') || err.message.includes('duplicate key value violates unique constraint')))) {
        // Request with same composite key already exists - fetch and return it
        const existing = await db.get('SELECT * FROM requests WHERE composite_key = $1', [compositeKey]);
        if (existing) {
          return res.status(200).json({
            id: existing.id,
            composite_key: existing.composite_key,
            text: existing.text,
            detected_terms: detectedTerms,
            quizzes,
            existing: true
          });
        }
      }
      throw err;
    }

    res.status(201).json({
      id: requestId,
      composite_key: compositeKey,
      text,
      detected_terms: detectedTerms,
      quizzes
    });
  } catch (err) {
    console.error('Create request error:', err);
    res.status(500).json({ error: 'Failed to create request' });
  }
}

async function getRequestById(req, res) {
  try {
    const db = await getDb();
    const row = await db.get('SELECT * FROM requests WHERE id = $1', [req.params.id]);
    if (!row) {
      return res.status(404).json({ error: 'Request not found' });
    }
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch request' });
  }
}

async function getQuiz(req, res) {
  try {
    const db = await getDb();
    const row = await db.get('SELECT * FROM requests WHERE id = $1', [req.params.id]);
    if (!row) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const detectedTerms = findDetectedTerms(row.text);

    // Check for existing user keywords
    const userId = row.user_id;
    let userKeywords = [];
    try {
      userKeywords = await db.all(
        `SELECT term, meaning FROM user_keywords WHERE user_id = $1`,
        [userId]
      );
    } catch (e) {
      // Table may not exist yet
    }

    const detections = detectedTerms.map(term => {
      const userKeyword = userKeywords.find(k => k.term.toLowerCase() === term.term.toLowerCase());
      return {
        term: term.term,
        question: generateQuestion(term.term),
        options: userKeyword
          ? [{ label: userKeyword.meaning, clarified: userKeyword.meaning, priority: 'custom' }]
          : getTermOptions(term.term),
        severity: term.severity,
        hasUserHistory: !!userKeyword
      };
    });

    res.json({
      id: row.id,
      text: row.text,
      detections
    });
  } catch (err) {
    console.error('Generate quiz error:', err);
    res.status(500).json({ error: 'Failed to generate quiz' });
  }
}

async function updateRequest(req, res) {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Request text is required' });
    }

    const db = await getDb();
    const now = new Date().toISOString();

    await db.run(
      `UPDATE requests SET text = $1, updated_at = $2::timestamp WHERE id = $3`,
      [text, now, req.params.id]
    );

    const row = await db.get('SELECT * FROM requests WHERE id = $1', [req.params.id]);
    if (!row) {
      return res.status(404).json({ error: 'Request not found' });
    }

    res.json(row);
  } catch (err) {
    console.error('Update request error:', err);
    res.status(500).json({ error: 'Failed to update request' });
  }
}

module.exports = {
  createRequest,
  getRequestById,
  getQuiz,
  updateRequest
};