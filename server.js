const express = require('express');
const fs = require('fs');
const path = require('path');
const app = express();

app.use(express.json());

// ── Simple password protection ──────────────────────────────────────────────
const PASSWORD = process.env.APP_PASSWORD || 'practice2024';

app.use((req, res, next) => {
  if (req.path === '/login' || req.path.startsWith('/api/login')) return next();
  const auth = req.headers['x-auth'];
  if (auth === PASSWORD) return next();
  // Allow the login page through
  if (req.path === '/' || req.path === '/index.html') return next();
  res.status(401).json({ error: 'Unauthorised' });
});

// ── Data file (persists on server disk) ────────────────────────────────────
const DATA_FILE = path.join(__dirname, 'data.json');

function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    }
  } catch (e) {}
  return {
    users: ['John', 'Sasha', 'Theresa', 'Maryke', 'Benice'],
    queries: []
  };
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// ── API routes ──────────────────────────────────────────────────────────────
app.post('/api/login', (req, res) => {
  const { password } = req.body;
  if (password === PASSWORD) {
    res.json({ ok: true });
  } else {
    res.status(401).json({ error: 'Wrong password' });
  }
});

app.get('/api/data', (req, res) => {
  res.json(loadData());
});

app.post('/api/data', (req, res) => {
  const data = req.body;
  if (!data || !Array.isArray(data.queries) || !Array.isArray(data.users)) {
    return res.status(400).json({ error: 'Invalid data' });
  }
  saveData(data);
  res.json({ ok: true });
});

// Backup download
app.get('/api/backup', (req, res) => {
  const data = loadData();
  data.exported = new Date().toISOString();
  res.setHeader('Content-Disposition', `attachment; filename="patient_queries_backup_${new Date().toISOString().split('T')[0]}.json"`);
  res.setHeader('Content-Type', 'application/json');
  res.send(JSON.stringify(data, null, 2));
});

// ── Serve the frontend ──────────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, 'public')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Patient Query Manager running on port ${PORT}`));
