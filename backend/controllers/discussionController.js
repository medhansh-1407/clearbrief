const { getDb } = require('../models/database');

async function createDiscussion(req, res) {
  try {
    const { requestId, round, userSelections, aiInterpretation } = req.body;
    if (!requestId) {
      return res.status(400).json({ error: 'Request ID is required' });
    }

    const db = await getDb();
    const now = new Date().toISOString();

    const result = await db.run(
      `INSERT INTO discussions (id, request_id, round, user_selections, ai_interpretation, created_at)
       VALUES ($1, $2, $3, $4, $5, $6::timestamp)`,
      [`round-${Date.now()}`, requestId, round || 1, JSON.stringify(userSelections || {}), aiInterpretation || '', now]
    );

    res.status(201).json({
      id: result.lastID,
      requestId,
      round: round || 1
    });
  } catch (err) {
    console.error('Create discussion error:', err);
    res.status(500).json({ error: 'Failed to create discussion' });
  }
}

async function getDiscussions(req, res) {
  try {
    const db = await getDb();
    const rows = await db.all(
      `SELECT * FROM discussions WHERE request_id = $1 ORDER BY round ASC`,
      [req.params.requestId]
    );

    const discussions = rows.map(row => ({
      id: row.id,
      requestId: row.request_id,
      round: row.round,
      userSelections: row.user_selections ? JSON.parse(row.user_selections) : {},
      aiInterpretation: row.ai_interpretation,
      createdAt: row.created_at
    }));

    res.json(discussions);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch discussions' });
  }
}

module.exports = {
  createDiscussion,
  getDiscussions
};