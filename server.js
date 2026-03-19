const express = require('express');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');
const ADMIN_KEY = process.env.ADMIN_KEY || 'pursuit2025';

// Middleware
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// Initialize data file
function initializeData() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ responses: [] }, null, 2));
  }
}

// Get all responses
function getResponses() {
  const data = fs.readFileSync(DATA_FILE, 'utf8');
  return JSON.parse(data).responses;
}

// Save responses
function saveResponses(responses) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ responses }, null, 2));
}

// Routes

// Serve admin dashboard
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin', 'index.html'));
});

// API: Submit form
app.post('/api/submit', (req, res) => {
  const { name, email, birthday, foods, desserts, giftLinks } = req.body;

  if (!name || !email) {
    return res.status(400).json({ error: 'Name and email are required' });
  }

  const responses = getResponses();
  
  // Check for duplicate email
  if (responses.some(r => r.email === email)) {
    return res.status(400).json({ error: 'This email has already been submitted!' });
  }

  const newResponse = {
    id: Date.now(),
    name,
    email,
    birthday,
    foods: foods || [],
    desserts: desserts || [],
    giftLinks: giftLinks || [],
    submittedAt: new Date().toISOString()
  };

  responses.push(newResponse);
  saveResponses(responses);

  res.json({ success: true, message: `Thank you, ${name}! 🎉` });
});

// API: Get all responses (admin only)
app.get('/api/responses', (req, res) => {
  const key = req.query.key;
  
  if (key !== ADMIN_KEY) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const responses = getResponses();
  res.json(responses);
});

// API: Delete response (admin only)
app.delete('/api/responses/:id', (req, res) => {
  const key = req.query.key;
  
  if (key !== ADMIN_KEY) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const id = parseInt(req.params.id);
  const responses = getResponses();
  const filtered = responses.filter(r => r.id !== id);
  
  if (filtered.length === responses.length) {
    return res.status(404).json({ error: 'Response not found' });
  }

  saveResponses(filtered);
  res.json({ success: true });
});

// API: Get stats
app.get('/api/stats', (req, res) => {
  const key = req.query.key;
  
  if (key !== ADMIN_KEY) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const responses = getResponses();
  const now = new Date();
  const thisMonth = responses.filter(r => {
    const [month, day] = r.birthday.split('/');
    return month === String(now.getMonth() + 1).padStart(2, '0');
  });

  const stats = {
    totalResponses: responses.length,
    birthdaysThisMonth: thisMonth.length,
    giftLinksShared: responses.reduce((sum, r) => sum + (r.giftLinks?.length || 0), 0)
  };

  res.json(stats);
});

// Start server
initializeData();
app.listen(PORT, () => {
  console.log(`🐱 Pursuit Birthday App running at http://localhost:${PORT}`);
  console.log(`📋 Team Form: http://localhost:${PORT}`);
  console.log(`👑 Admin Dashboard: http://localhost:${PORT}/admin`);
});
