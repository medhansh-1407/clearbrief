const express = require('express');
const path = require('path');
const fs = require('fs');
const apiRoutes = require('./backend/routes/api');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Ensure data directory exists for database
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Middleware
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files from frontend directory (ClearBrief app)
app.use('/src', express.static(path.join(__dirname, 'frontend')));
app.use('/styles', express.static(path.join(__dirname, 'frontend')));

// Health check
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// API routes - map to Express backend
app.use('/api', apiRoutes);

// Compatibility API: Serve seed data for demo
app.get('/api/projects', (req, res) => {
  res.json({
    projects: [
      {
        id: 'demo-project',
        title: 'Demo Project',
        status: 'In Progress',
        originalRequest: 'Build a modern website ASAP with fast loading',
        clientHearSummary: 'Client will receive confirmed scope',
        agreedTimeline: '10 business days',
        emailDraft: 'Hi there,\n\nThanks for the request. Here is our confirmed scope...',
        resolvedTerms: {
          asap: '10 business days',
          modern: 'clean minimalist',
          fast: 'sub-2s load'
        },
        rounds: [],
        locked: false
      }
    ]
  });
});

// Catch-all for SPA routing
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

app.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

app.get('/settings', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

app.get('/project', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`ClearBrief server running on port ${PORT}`);
  console.log(`Frontend: http://localhost:${PORT}`);
});

module.exports = app;