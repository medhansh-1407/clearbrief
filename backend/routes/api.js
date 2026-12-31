const express = require('express');
const fileUpload = require('express-fileupload');
const { generateQuiz } = require('../controllers/quizController');
const { createDiscussion, getDiscussionHistory } = require('../controllers/discussionController');
const { generateAgreement, getAgreementDiff, getTxtReceipt, createRequest } = require('../controllers/agreementController');
const { createAccount, inviteTeamMember, joinTeam } = require('../controllers/authController');
const db = require('../models/database');

const router = express.Router();

// Body parsers
router.use(express.json({ limit: '10mb' }));
router.use(express.urlencoded({ extended: true, limit: '10mb' }));

// File upload middleware
router.use(fileUpload({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  abortOnLimit: true
}));

// Request routes
router.post('/requests', createRequest);
router.get('/requests', (req, res) => {
  // List all requests - simple implementation
  db.all('SELECT * FROM requests', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ requests: rows });
  });
});
router.get('/requests/:id', (req, res) => {
  const requestId = req.params.id;
  // Get request details
  db.get('SELECT * FROM requests WHERE id = ?', [requestId], (err, row) => {
    if (err) return res.status(500).json({ error: err.message });
    if (!row) return res.status(404).json({ error: 'Request not found' });
    res.json({ request: row });
  });
});

// Quiz routes
router.get('/requests/:id/quiz', generateQuiz);
router.post('/discussions', createDiscussion);
router.get('/discussions/:requestId', getDiscussionHistory);
router.post('/agreements', generateAgreement);
router.get('/agreements/:id/diff', getAgreementDiff);
router.get('/agreements/:id/receipt.txt', getTxtReceipt);
router.post('/upload', require('../controllers/fileUploadController').handleUpload);

// Auth routes
router.post('/accounts', createAccount);
router.post('/auth/invite', inviteTeamMember);
router.post('/auth/join', joinTeam);

module.exports = router;