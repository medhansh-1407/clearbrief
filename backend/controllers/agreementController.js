const db = require('../models/database');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { generateCompositeKey } = require('../utils/compositeKey');

// Ensure data directory exists for database
const dataDir = path.join(__dirname, '..', '..', 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

async function createRequest(req, res) {
  try {
    const { requestText, senderInfo } = req.body;
    const userId = req.user?.id || 'anonymous';

    if (!requestText) {
      return res.status(400).json({ error: 'Request text is required' });
    }

    // Generate composite key for deduplication
    const timestamp = Date.now();
    const compositeKey = generateCompositeKey(requestText, senderInfo || 'unknown', timestamp);

    // Check if request with same composite key already exists
    const existingRequest = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM requests WHERE composite_key = ?', [compositeKey], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (existingRequest) {
      return res.json({ request: existingRequest, isDuplicate: true, message: 'Same request from same sender in same minute already exists' });
    }

    // Create new request
    const newRequest = await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO requests (user_id, composite_key, request_text, sender_info, source_type) VALUES (?, ?, ?, ?, ?)`,
        [userId, compositeKey, requestText, senderInfo || 'unknown', 'manual'],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this?.lastID, userId, compositeKey, requestText, senderInfo: senderInfo || 'unknown', sourceType: 'manual' });
        }
      );
    });

    res.json({ request: newRequest, isDuplicate: false });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function generateAgreement(req, res) {
  try {
    const { requestId, skipWithWarning = false } = req.body;
    const userId = req.user?.id || 'anonymous';

    // Get all discussions and request
    const request = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM requests WHERE id = ?', [requestId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    const discussions = await new Promise((resolve, reject) => {
      db.all('SELECT * FROM discussions WHERE request_id = ? ORDER BY round ASC', [requestId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });

    // Build final agreement with evolution tracking
    let finalSelections = {};
    let discrepancies = [];
    const evolution = [];

    discussions.forEach(d => {
      const previousSelections = { ...finalSelections };
      if (d.user_selections) {
        const parsed = JSON.parse(d.user_selections);
        for (const [term, value] of Object.entries(parsed)) {
          if (term === '_file_upload') return; // Skip file upload entry
          if (previousSelections[term] && previousSelections[term] !== value) {
            evolution.push({
              term,
              from: previousSelections[term],
              to: value,
              round: d.round
            });
          }
        }
        Object.assign(finalSelections, parsed);
      }
    });

    discrepancies = evolution;

    // Get request text for hash generation (already have full request from earlier)
    const requestTextForHash = request?.request_text || '';

    const hashContent = JSON.stringify({
      requestId,
      requestText: requestTextForHash,
      selections: finalSelections,
      timestamp: new Date().toISOString()
    });
    const hash = crypto.createHash('sha256').update(hashContent).digest('hex');

    // Generate human-readable summary
    const summary = `Agreed: ${Object.entries(finalSelections)
      .map(([term, value]) => `${term}: ${value}`)
      .join(', ')}`;

    const humanSummary = `Agreed: ${summary}. Confirmed on ${new Date().toISOString().split('T')[0]}`;

    // Save agreement with is_unverified flag
    const agreement = await new Promise((resolve, reject) => {
      const sql = `INSERT INTO agreements (request_id, hash, human_summary, discrepancies, is_unverified) VALUES (?, ?, ?, ?, ?)`;
      db.run(sql, [requestId, hash, humanSummary, JSON.stringify(discrepancies), skipWithWarning ? 1 : 0], function(err) {
        if (err) reject(err);
        else resolve({ id: this?.lastID, requestId, hash, humanSummary, is_unverified: !!skipWithWarning });
      });
    });

    // Generate TXT receipt
    const txtContent = generateTxtReceipt(request, discussions, finalSelections, hash, humanSummary, skipWithWarning, evolution);

    res.json({
      agreement,
      selections: finalSelections,
      receipt: txtContent,
      downloadUrl: `/api/agreements/${agreement.id}/receipt.txt`
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function getAgreementDiff(req, res) {
  try {
    const { id } = req.params;

    const agreement = await new Promise((resolve, reject) => {
      db.get("SELECT * FROM agreements WHERE id = ?", [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!agreement) {
      return res.status(404).send('Agreement not found');
    }

    const diff = {
      originalRequest: agreement.request_text || 'See discussion history',
      finalSelections: JSON.parse(agreement.discrepancies || '[]'),
      hash: agreement.hash,
      humanSummary: agreement.human_summary,
      timestamps: {
        generatedAt: agreement.created_at,
        verified: !agreement.is_unverified
      }
    };

    res.json(diff);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function getTxtReceipt(req, res) {
  try {
    const { id } = req.params;

    const agreement = await new Promise((resolve, reject) => {
      db.get("SELECT * FROM agreements WHERE id = ?", [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!agreement) {
      return res.status(404).send('Agreement not found');
    }

    const request = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM requests WHERE id = ?', [agreement.request_id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    const discussions = await new Promise((resolve, reject) => {
      db.all('SELECT * FROM discussions WHERE request_id = ? ORDER BY round ASC', [agreement.request_id], (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });

    const finalSelections = {};
    discussions.forEach(d => {
      if (d.user_selections) {
        Object.assign(finalSelections, JSON.parse(d.user_selections));
      }
    });

    const summary = `Agreed: ${Object.entries(finalSelections)
      .map(([term, value]) => `${term}: ${value}`)
      .join(', ')}`;

    const isUnverified = agreement.is_unverified ? 'WARNING: This agreement was created without full verification' : '';

    const txt = generateTxtReceipt(request, discussions, finalSelections, agreement.hash, agreement.human_summary, agreement.is_unverified, JSON.parse(agreement.discrepancies || '[]'));

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="clearbrief-agreement-${id}.txt"`);
    res.send(txt);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

function generateTxtReceipt(request, discussions, selections, hash, summary, isUnverified, evolution) {
  const txtLines = [
    'ClearBrief Agreement Receipt',
    '================================',
    '',
    'Original Request:',
    request?.request_text || 'See discussion history',
    '',
    'Clarification History:'
  ];

  discussions.forEach(d => {
    const parsed = d.user_selections ? JSON.parse(d.user_selections) : {};
    const cleanSelections = Object.fromEntries(
      Object.entries(parsed).filter(([key]) => key !== '_file_upload')
    );
    txtLines.push(``, `Round ${d.round}:`, `  Selections: ${JSON.stringify(cleanSelections)}`, `  Timestamp: ${d.created_at || new Date().toISOString()}`);
  });

  if (evolution && evolution.length > 0) {
    txtLines.push('', 'Evolution Notes:');
    evolution.forEach(e => {
      txtLines.push(`  Round ${e.round}: ${e.term} changed from "${e.from}" to "${e.to}"`);
    });
  }

  txtLines.push('', `Final Agreement:`, `${summary}`);
  if (isUnverified) {
    txtLines.push('', isUnverified);
  }
  txtLines.push('', 'SHA-256 Hash:', hash, '', 'This document contains the verifiable record of all clarifications and final decisions.', `Generated: ${new Date().toISOString()}`);

  return txtLines.join('\n');
}

module.exports = { generateAgreement, getAgreementDiff, getTxtReceipt, createRequest };