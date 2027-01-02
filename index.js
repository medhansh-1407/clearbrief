const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDb } = require('./backend/models/initDb');

const app = express();
const PORT = process.env.PORT || 3002;

// Initialize database on startup
initDb().then(() => console.log('Database initialized')).catch(err => console.error('DB init failed:', err));

// CORS configuration - restrict to known origins in production
const corsOptions = {
  origin: process.env.FRONTEND_ORIGIN || 'http://localhost:3002',
  credentials: true
};
app.use(cors(corsOptions));
app.use(express.json());

// Load API routes FIRST (includes /api/uploads/:filename with path traversal protection)
const apiRoutes = require('./backend/routes/api');
app.use('/api', apiRoutes);

// Serve frontend static files
app.use(express.static(path.join(__dirname, 'frontend')));

// SPA fallback - serve index.html for all non-API routes
app.get('*', (req, res) => {
  // Don't serve index.html for API routes
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;