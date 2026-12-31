const db = require('../models/database');
const { findAmbiguousTerms } = require('../utils/parser');
const { generateCompositeKey } = require('../utils/compositeKey');

async function generateQuiz(req, res) {
  try {
    const { requestId } = req.params;
    const userId = req.user?.id || 'anonymous';

    // Get request
    const request = await new Promise((resolve, reject) => {
      db.get('SELECT * FROM requests WHERE id = ?', [requestId], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });

    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    // Check user's own history first
    const userHistory = await new Promise((resolve, reject) => {
      db.all('SELECT * FROM user_keywords WHERE user_id = ?', [userId], (err, rows) => {
        if (err) reject(err);
        else resolve(rows || []);
      });
    });

    const historyMap = {};
    userHistory.forEach(kw => {
      historyMap[kw.term] = kw;
    });

    // Find ambiguous terms
    const terms = findAmbiguousTerms(request.request_text);
    const presets = [];

    terms.forEach(term => {
      if (historyMap[term]) {
        // Use user's saved definition if exists
        presets.push({
          term,
          options: [
            { value: historyMap[term].meaning, label: 'Saved from previous' },
            { value: '1 day', label: '1 day' },
            { value: '3 days', label: '3 days' },
            { value: 'Other - specify', label: 'Other - specify', isOther: true }
          ]
        });
      } else {
        // Generate default presets based on term
        presets.push({
          term,
          options: getTermPresets(term)
        });
      }
    });

    res.json({
      requestId,
      requestText: request.request_text,
      terms: presets,
      historyAvailable: userHistory.length > 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

function getTermPresets(term) {
  const presets = {
    'asap': [
      { value: '1 day', label: '1 day', priority: 'high' },
      { value: '3 days', label: '3 days', priority: 'mid' },
      { value: '1 week', label: '1 week', priority: 'low' },
      { value: 'Other - specify', label: 'Other - specify', isOther: true }
    ],
    'modern': [
      { value: 'clean/minimalist', label: 'Clean/Minimalist' },
      { value: 'tech-focused', label: 'Tech-focused' },
      { value: 'contemporary', label: 'Contemporary' },
      { value: 'Other - specify', label: 'Other - specify', isOther: true }
    ],
    'simple': [
      { value: 'no frills/features', label: 'No frills/features' },
      { value: 'easy to use', label: 'Easy to use' },
      { value: 'straightforward layout', label: 'Straightforward layout' },
      { value: 'Other - specify', label: 'Other - specify', isOther: true }
    ],
    'fast': [
      { value: '2 days', label: '2 days' },
      { value: '1 week', label: '1 week' },
      { value: '2 weeks', label: '2 weeks' },
      { value: 'Other - specify', label: 'Other - specify', isOther: true }
    ],
    'mobile': [
      { value: 'responsive design', label: 'Responsive design' },
      { value: 'mobile-first', label: 'Mobile-first' },
      { value: 'app-style mobile', label: 'App-style mobile' },
      { value: 'Other - specify', label: 'Other - specify', isOther: true }
    ]
  };

  return presets[term] || [
    { value: 'Option A', label: 'Option A' },
    { value: 'Option B', label: 'Option B' },
    { value: 'Option C', label: 'Option C' },
    { value: 'Other - specify', label: 'Other - specify', isOther: true }
  ];
}

module.exports = { generateQuiz };