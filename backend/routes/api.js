const express = require('express');
const fileUpload = require('express-fileupload');
const { generateQuiz } = require('../controllers/quizController');
const { createDiscussion, getDiscussionHistory } = require('../controllers/discussionController');
const { generateAgreement, getAgreementDiff, getTxtReceipt } = require('../controllers/agreementController');
const { createAccount, inviteTeamMember, joinTeam } = require('../controllers/authController');

const router = express.Router();

// File upload middleware
router.use(fileUpload({
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB max
  abortOnLimit: true
}));

// Routes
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