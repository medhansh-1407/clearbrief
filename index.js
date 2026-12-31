const express = require('express');
const apiRoutes = require('./backend/routes/api');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api', apiRoutes);

// Health check
app.get('/', (req, res) => {
  res.json({ message: 'ClearBrief API', version: '1.0.0' });
});

app.listen(PORT, () => {
  console.log(`ClearBrief server running on port ${PORT}`);
});

module.exports = app;