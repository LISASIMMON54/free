const express = require('express');
const bodyParser = require('body-parser');
const db = require('./db');
const auth = require('./auth');
require('dotenv').config();

const app = express();
app.use(bodyParser.json());

const PORT = process.env.PORT || 3000;

// Health
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Auth: signup
app.post('/signup', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  try {
    const user = await auth.createUser(email, password);
    const token = auth.generateToken(user);
    res.json({ user, token });
  } catch (err) {
    console.error('Signup failed:', err.message);
    res.status(500).json({ error: 'signup failed' });
  }
});

// Auth: login
app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'email and password required' });
  try {
    const user = await auth.verifyUser(email, password);
    if (!user) return res.status(401).json({ error: 'invalid credentials' });
    const token = auth.generateToken(user);
    res.json({ user, token });
  } catch (err) {
    console.error('Login failed:', err.message);
    res.status(500).json({ error: 'login failed' });
  }
});

// Simple webhook endpoint to receive deploy requests (public for now)
app.post('/webhook', async (req, res) => {
  const payload = req.body;
  try {
    await db.query(
      'INSERT INTO webhooks(payload, received_at) VALUES($1, NOW())',
      [payload]
    );
  } catch (err) {
    console.warn('DB insert failed (webhook):', err.message);
  }
  console.log('Received webhook:', payload && payload.repository ? payload.repository.full_name : 'unknown');
  res.json({ received: true });
});

// Protected: list projects for current user
app.get('/projects', auth.authMiddleware, async (req, res) => {
  try {
    const result = await db.query('SELECT id, name, repo, created_at FROM projects WHERE user_id = $1 ORDER BY id DESC', [req.user.id]);
    res.json(result.rows);
  } catch (err) {
    console.error('Fetch projects failed:', err.message);
    res.status(500).json({ error: 'fetch failed' });
  }
});

// Protected: create a project for current user
app.post('/projects', auth.authMiddleware, async (req, res) => {
  const { name, repo } = req.body;
  if (!name || !repo) return res.status(400).json({ error: 'name and repo required' });
  try {
    const result = await db.query(
      'INSERT INTO projects(user_id, name, repo, created_at) VALUES($1, $2, $3, NOW()) RETURNING id, name, repo',
      [req.user.id, name, repo]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error('Insert project failed:', err.message);
    res.status(500).json({ error: 'insert failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Control-plane prototype listening on port ${PORT}`);
});
