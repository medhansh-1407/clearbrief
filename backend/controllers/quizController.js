const { getDb } = require('../models/database');
const { findDetectedTerms, getTermOptions, generateQuestion, DEFAULT_TERMS } = require('../utils/parser');
const { getUserKeywords } = require('./authController');

async function generateQuiz(req, res) {
  try {
    const { text, sender } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Request text is required' });
    }

    const detectedTerms = findDetectedTerms(text);
    const quizzes = [];

    // Get user's existing terms (if sender provided)
    let userKeywordMap = {};
    if (sender) {
      const db = await getDb();
      const rows = await db.all(
        `SELECT term, meaning FROM user_keywords WHERE user_id = $1`,
        [sender]
      );
      userKeywordMap = Object.fromEntries(rows.map(r => [r.term.toLowerCase(), r.meaning]));
    }

    for (const term of detectedTerms) {
      const termKey = term.term.toLowerCase();
      let options;

      // Check user history first
      if (userKeywordMap[termKey]) {
        options = [
          { label: userKeywordMap[termKey], clarified: userKeywordMap[termKey], priority: 'custom' }
        ];
      } else {
        options = getTermOptions(term.term);
      }

      quizzes.push({
        term: term.term,
        question: generateQuestion(term.term),
        options,
        severity: term.severity,
        hasUserHistory: !!userKeywordMap[termKey]
      });
    }

    res.json({
      quizzes,
      originalText: text,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('Generate quiz error:', err);
    res.status(500).json({ error: 'Failed to generate quiz' });
  }
}

async function getSuggestedOptions(req, res) {
  try {
    const { term, context } = req.body;
    if (!term) {
      return res.status(400).json({ error: 'Term is required' });
    }

    // First check if it's a default term
    const isDefault = DEFAULT_TERMS.find(t => t.term.toLowerCase() === term.toLowerCase());
    if (isDefault) {
      return res.json({ options: getTermOptions(term) });
    }

    // For new terms, generate from:
    // 1. Static KB (embedded knowledge base)
    // 2. Or return "Other - specify" option

    const KB_TERMS = {
      'quick': ['Immediate turnaround', 'In a few hours', 'By end of day'],
      'complex': ['Requires 3+ components', 'Multiple integrations', 'Custom architecture'],
      'robust': ['99.9% uptime guarantee', 'Load tested to 10k req/s', 'Redundant systems'],
      'scalable': ['Grows with user count', 'Microservices architecture', 'Cloud-native design']
    };

    const termLower = term.toLowerCase();
    if (KB_TERMS[termLower]) {
      const options = KB_TERMS[termLower].map((clarified, idx) => ({
        label: idx === 0 ? 'Option A' : idx === 1 ? 'Option B' : 'Option C',
        clarified,
        priority: idx === 0 ? 'high' : idx === 1 ? 'medium' : 'low'
      }));
      return res.json({ options });
    }

    // Return "Other - specify" option
    res.json({
      options: [
        { label: 'Option A', clarified: 'First interpretation', priority: 'high' },
        { label: 'Option B', clarified: 'Second interpretation', priority: 'medium' },
        { label: 'Option C', clarified: 'Third interpretation', priority: 'low' },
        { label: 'Other - specify', clarified: '', priority: 'custom' }
      ]
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to get suggestions' });
  }
}

module.exports = {
  generateQuiz,
  getSuggestedOptions
};