const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const router = express.Router();

// Ensure uploads directory exists
const uploadsPath = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsPath)) {
  fs.mkdirSync(uploadsPath, { recursive: true });
}

// Multer configuration
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, 'file-' + uniqueSuffix + ext);
  }
});

const uploadMiddleware = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['.txt', '.md', '.png', '.jpg', '.jpeg', '.pdf'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Allowed: .txt, .md, .png, .jpg, .jpeg, .pdf'), false);
    }
  }
});

// File upload endpoint
router.post('/uploads', uploadMiddleware.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const kb = Math.max(1, Math.round(req.file.size / 1024));
  res.json({
    filename: req.file.filename,
    originalName: req.file.originalname,
    path: `/uploads/${req.file.filename}`,
    size: req.file.size,
    label: `${req.file.originalname} (${kb} KB)`
  });
});

// Get uploaded file (with path traversal protection)
router.get('/uploads/:filename', (req, res) => {
  try {
    const filename = req.params.filename;

    // Prevent path traversal
    if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
      return res.status(400).json({ error: 'Invalid filename' });
    }

    const uploadsPath = path.join(__dirname, '../../uploads');
    const uploadPath = path.join(uploadsPath, filename);
    const resolvedPath = path.resolve(uploadPath);

    // Ensure the resolved path is within uploads directory
    if (!resolvedPath.startsWith(path.resolve(uploadsPath))) {
      return res.status(400).json({ error: 'Invalid filename' });
    }

    if (!fs.existsSync(resolvedPath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    const ext = path.extname(filename).toLowerCase();
    let contentType = 'text/plain';
    if (ext === '.png') contentType = 'image/png';
    if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
    if (ext === '.pdf') contentType = 'application/pdf';
    if (ext === '.txt' || ext === '.md') contentType = 'text/plain';

    res.sendFile(resolvedPath, {
      headers: { 'Content-Type': contentType }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve file' });
  }
});

// Import controllers after multer setup
const requestController = require('../controllers/requestController');
const discussionController = require('../controllers/discussionController');
const agreementController = require('../controllers/agreementController');
const authController = require('../controllers/authController');
const hashController = require('../controllers/hashController');
const quizController = require('../controllers/quizController');

// Request endpoints
router.get('/requests', requestController.getAllRequests);
router.post('/requests', requestController.createRequest);
router.get('/requests/:id', requestController.getRequestById);
router.get('/requests/:id/quiz', requestController.getQuiz);
router.patch('/requests/:id', requestController.updateRequest);

// Quiz endpoints
router.post('/quiz/suggested-options', quizController.getSuggestedOptions);

// Discussion endpoints
router.post('/discussions', discussionController.createDiscussion);
router.get('/discussions/:requestId', discussionController.getDiscussions);

// Agreement endpoints
router.post('/agreements', agreementController.lockAgreement);
router.get('/agreements/:id', agreementController.getAgreement);
router.get('/agreements/:requestId/diff', agreementController.getDiff);

// User/Keyword endpoints
router.post('/accounts', authController.createAccount);
router.post('/auth/login', authController.login);
router.get('/users/:userId/keywords', authController.getUserKeywords);
router.post('/keywords', authController.addKeyword);

// Auth endpoints (simplified for demo - no real auth)
router.post('/auth/invite', (req, res) => {
  res.status(201).json({
    id: `invite_${Date.now()}`,
    email: req.body.email,
    status: 'pending'
  });
});

// Seed data endpoint
router.get('/seed', (req, res) => {
  res.json({
    VAGUE_TERMS: [
      { term: 'ASAP', severity: 'high' },
      { term: 'modern', severity: 'medium' },
      { term: 'simple', severity: 'medium' },
      { term: 'fast', severity: 'medium' },
      { term: 'mobile', severity: 'medium' }
    ],
    DEFAULT_OPTIONS: {
      ASAP: [
        { label: '1 day', clarified: '1 business day rush turnaround', priority: 'high' },
        { label: '3 days', clarified: '3 business days', priority: 'medium' },
        { label: '1 week', clarified: '5 business days (1 week)', priority: 'low' }
      ],
      MODERN: [
        { label: 'Minimalist SaaS', clarified: 'clean minimalist layout with high contrast', priority: 'low' },
        { label: 'Bold editorial', clarified: 'editorial typography with feature imagery', priority: 'medium' },
        { label: 'Match brand kit', clarified: 'strict alignment to existing design tokens', priority: 'low' }
      ],
      SIMPLE: [
        { label: '1 page only', clarified: 'single-page flow (hero, 3 features, signup)', priority: 'low' },
        { label: '3 core views', clarified: '3 linked pages without custom CMS', priority: 'medium' },
        { label: 'MVP wireframe', clarified: 'low-friction launch without animations', priority: 'low' }
      ],
      FAST: [
        { label: 'Sub-1s LCP', clarified: 'sub-1s load with static edge caching', priority: 'high' },
        { label: 'Sub-2s load', clarified: 'sub-2s mobile load targets & WCAG AA', priority: 'low' },
        { label: 'Quick build', clarified: 'shipped using prebuilt components', priority: 'medium' }
      ],
      MOBILE: [
        { label: '390px responsive', clarified: 'mobile-first responsive from 390px+', priority: 'low' },
        { label: 'iOS + Android', clarified: 'native-feeling PWA installable experience', priority: 'medium' },
        { label: 'Desktop + tablet', clarified: 'tablet & desktop with basic mobile wrap', priority: 'low' }
      ]
    },
    SEED_MEMBERS: [
      { id: 'member-jordan', displayName: 'Jordan Alvarez', email: 'jordan@northstarstudio.co', role: 'Admin' },
      { id: 'member-priya', displayName: 'Priya Nair', email: 'priya@northstarstudio.co', role: 'Member' },
      { id: 'member-marcus', displayName: 'Marcus Chen', email: 'marcus@northstarstudio.co', role: 'Member' }
    ],
    seedProjects: [
      {
        id: 'fintech-saas-landing-page',
        title: 'Fintech SaaS Landing Page',
        status: 'In Progress',
        original_request: "Hey team, we need a modern, simple, fast, mobile landing page for our Q1 launch. Ideally ready ASAP—maybe 2-3 weeks?",
        initial_timeline: '2-3 weeks',
        agreed_timeline: '10 business days',
        resolvedTerms: {
          MODERN: 'clean minimalist layout with high contrast',
          SIMPLE: 'single-page flow (hero, 3 features, signup)',
          FAST: 'sub-2s mobile load targets & WCAG AA',
          MOBILE: 'mobile-first responsive from 390px+'
        }
      }
    ]
  });
});

// Hash generation endpoint
router.post('/hash', hashController.generateHash);

// Health check
router.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

module.exports = router;