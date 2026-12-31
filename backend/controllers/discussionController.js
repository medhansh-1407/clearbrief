const db = require('../models/database');
const crypto = require('crypto');
const { saveUploadedFile, isAllowedFile } = require('../utils/fileUpload');

async function createDiscussion(req, res) {
  try {
    const { requestId } = req.params;
    const { userSelections, aiInterpretation } = req.body;
    const userId = req.user?.id || 'anonymous';

    // Get current round count
    const currentRound = await new Promise((resolve, reject) => {
      db.get('SELECT MAX(round) as maxRound FROM discussions WHERE request_id = ?', [requestId], (err, row) => {
        if (err) reject(err);
        else resolve((row?.maxRound || 0) + 1);
      });
    });

    // Build selections with file upload support
    const newSelections = {};
    const fileUploadPaths = {};

    for (const [term, value] of Object.entries(userSelections)) {
      if (value.includes('Other - specify')) {
        newSelections[term] = value;
      } else {
        newSelections[term] = value;
      }
    }

    // Handle file uploads from multipart form
    let fileUploadPath = null;
    if (req.files && req.files.file) {
      const file = req.files.file;
      if (isAllowedFile(file.name)) {
        fileUploadPath = saveUploadedFile(file, userId, 'discussion');
        newSelections['_file_upload'] = fileUploadPath;
      }
    }

    // Save discussion
    const discussion = await new Promise((resolve, reject) => {
      const sql = `INSERT INTO discussions (request_id, user_id, round, user_selections, ai_interpretation, file_upload_path) VALUES (?, ?, ?, ?, ?, ?)`;
      db.run(sql, [requestId, userId, currentRound, JSON.stringify(userSelections), aiInterpretation, fileUploadPath], function(err) {
        if (err) reject(err);
        else resolve({ id: this?.lastID, requestId, userId, round: currentRound, userSelections, fileUploadPath });
      });
    });

    // Update user keywords for new terms (including file uploads)
    for (const [term, meaning] of Object.entries(userSelections)) {
      if (meaning === 'Other - specify' && req.files?.file) {
        // Store the file path reference in user_keywords
        await new Promise((resolve, reject) => {
          db.run(
            `INSERT OR REPLACE INTO user_keywords (user_id, term, meaning, source, file_upload_path) VALUES (?, ?, ?, 'quiz', ?)`,
            [userId, term, fileUploadPath || 'custom definition', fileUploadPath],
            (err) => err ? reject(err) : resolve()
          );
        });
      } else if (meaning === 'Other - specify') {
        // User typed custom text in "Other - specify" without file upload
        await new Promise((resolve, reject) => {
          db.run(
            `INSERT OR REPLACE INTO user_keywords (user_id, term, meaning, source) VALUES (?, ?, ?, 'quiz')`,
            [userId, term, meaning],
            (err) => err ? reject(err) : resolve()
          );
        });
      } else if (meaning !== 'Other - specify') {
        await new Promise((resolve, reject) => {
          db.run(
            `INSERT OR REPLACE INTO user_keywords (user_id, term, meaning, source) VALUES (?, ?, ?, 'quiz')`,
            [userId, term, meaning],
            (err) => err ? reject(err) : resolve()
          );
        });
      }
    }

    res.json({
      discussion,
      round: currentRound,
      selections: userSelections
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function getDiscussionHistory(req, res) {
  try {
    const { requestId } = req.params;

    const discussions = await new Promise((resolve, reject) => {
      db.all(
        `SELECT * FROM discussions WHERE request_id = ? ORDER BY round ASC`,
        [requestId],
        (err, rows) => {
          if (err) reject(err);
          else resolve(rows || []);
        }
      );
    });

    res.json({
      requestId,
      rounds: discussions,
      totalRounds: discussions.length
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

module.exports = { createDiscussion, getDiscussionHistory };