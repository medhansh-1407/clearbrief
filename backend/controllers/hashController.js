const crypto = require('crypto');

async function generateHash(req, res) {
  try {
    const { payload } = req.body;
    if (!payload) {
      return res.status(400).json({ error: 'Payload is required' });
    }
    const hash = crypto.createHash('sha256').update(payload).digest('hex');
    res.json({ hash });
  } catch (err) {
    console.error('Generate hash error:', err);
    res.status(500).json({ error: 'Failed to generate hash' });
  }
}

module.exports = {
  generateHash
};