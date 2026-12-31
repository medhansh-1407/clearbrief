const db = require('../models/database');
const bcrypt = require('bcrypt');
const emailValidator = require('email-validator');

async function createAccount(req, res) {
  try {
    const { email, name, password } = req.body;

    if (!emailValidator.validate(email)) {
      return res.status(400).json({ error: 'Invalid email' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const account = await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO accounts (email, name, password_hash) VALUES (?, ?, ?)`,
        [email, name, passwordHash],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this?.lastID, email, name });
        }
      );
    });

    res.status(201).json({ account, token: `token_${account.id}` });
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({ error: 'Account already exists' });
    }
    res.status(500).json({ error: error.message });
  }
}

async function inviteTeamMember(req, res) {
  try {
    const { email, projectId, role = 'member' } = req.body;
    const inviterId = req.user?.id || 'anonymous';

    if (!emailValidator.validate(email)) {
      return res.status(400).json({ error: 'Invalid email' });
    }

    const member = await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO team_members (project_composite_key, user_id, role, invited_by) VALUES (?, ?, ?, ?)`,
        [projectId, email, role, inviterId],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this?.lastID, email, role });
        }
      );
    });

    res.json({ message: 'Team member invited', member });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function joinTeam(req, res) {
  try {
    const { email, projectId, role = 'member' } = req.body;
    const userId = req.user?.id || 'anonymous';

    // First verify the invitation exists and the slot is available
    const existingMember = await new Promise((resolve, reject) => {
      db.get(
        `SELECT * FROM team_members WHERE project_composite_key = ? AND invited_by = ? AND user_id IS NULL`,
        [projectId, email],
        (err, row) => {
          if (err) reject(err);
          else resolve(row);
        }
      );
    });

    if (!existingMember) {
      return res.status(404).json({ error: 'No invitation found for this user and project' });
    }

    // Update the member with the user's ID and mark as joined
    const member = await new Promise((resolve, reject) => {
      db.run(
        `UPDATE team_members SET user_id = ?, joined_at = CURRENT_TIMESTAMP WHERE project_composite_key = ? AND invited_by = ? AND user_id IS NULL`,
        [userId, projectId, email],
        function(err) {
          if (err) reject(err);
          else resolve({ id: this?.changes, email, role });
        }
      );
    });

    res.json({ message: 'Joined team successfully', member });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

module.exports = { createAccount, inviteTeamMember, joinTeam };