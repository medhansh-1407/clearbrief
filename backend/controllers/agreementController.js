const { getDb } = require('../models/database');
const crypto = require('crypto');

async function lockAgreement(req, res) {
  try {
    const { requestId, hash, lockSummary } = req.body;
    if (!requestId) {
      return res.status(400).json({ error: 'Request ID is required' });
    }
    if (!hash) {
      return res.status(400).json({ error: 'Hash is required (generate via /api/hash)' });
    }

    const db = await getDb();
    const now = new Date().toISOString();

    const result = await db.run(
      `INSERT INTO agreements (id, request_id, hash, human_summary, discrepancies, locked, created_at)
       VALUES (?, ?, ?, ?, ?, 1, ?)`,
      [`agreement-${Date.now()}`, requestId, hash, lockSummary || '', JSON.stringify([]), now]
    );

    await db.run(`UPDATE requests SET status = 'completed', locked = 1, locked_at = ? WHERE id = ?`, [now, requestId]);

    res.status(201).json({
      id: result.lastID,
      requestId,
      hash,
      lockedAt: now
    });
  } catch (err) {
    console.error('Lock agreement error:', err);
    res.status(500).json({ error: 'Failed to lock agreement' });
  }
}

async function getAgreement(req, res) {
  try {
    const db = await getDb();
    const row = await db.get('SELECT * FROM agreements WHERE id = ?', [req.params.id]);
    if (!row) {
      return res.status(404).json({ error: 'Agreement not found' });
    }
    res.json(row);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch agreement' });
  }
}

async function getDiff(req, res) {
  try {
    const db = await getDb();
    const request = await db.get('SELECT * FROM requests WHERE id = ?', [req.params.requestId]);
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const discussions = await db.all(
      `SELECT * FROM discussions WHERE request_id = ? ORDER BY round ASC`,
      [req.params.requestId]
    );

    const agreement = await db.get('SELECT * FROM agreements WHERE request_id = ?', [req.params.requestId]);

    const diff = {
      originalRequest: {
        id: request.id,
        text: request.text,
        createdAt: request.created_at
      },
      resolvedTerms: {},
      rounds: discussions.map(d => ({
        round: d.round,
        selections: d.user_selections ? JSON.parse(d.user_selections) : {},
        summary: d.ai_interpretation,
        createdAt: d.created_at
      })),
      finalHash: agreement ? agreement.hash : null,
      discrepancies: agreement ? JSON.parse(agreement.discrepancies || '[]') : []
    };

    res.json(diff);
  } catch (err) {
    res.status(500).json({ error: 'Failed to get diff' });
  }
}

module.exports = {
  lockAgreement,
  getAgreement,
  getDiff
};