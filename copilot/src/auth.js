const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./db');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) console.warn('JWT_SECRET is not set — set it in .env for production');

async function createUser(email, password) {
  const hash = await bcrypt.hash(password, 10);
  const result = await db.query(
    'INSERT INTO users(email, password_hash, created_at) VALUES($1, $2, NOW()) RETURNING id, email',
    [email, hash]
  );
  return result.rows[0];
}

async function verifyUser(email, password) {
  const result = await db.query('SELECT id, email, password_hash FROM users WHERE email = $1', [email]);
  const user = result.rows[0];
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) return null;
  return { id: user.id, email: user.email };
}

function generateToken(user) {
  return jwt.sign({ id: user.id, email: user.email }, JWT_SECRET || 'dev_secret', { expiresIn: '7d' });
}

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth) return res.status(401).json({ error: 'authorization required' });
  const parts = auth.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') return res.status(401).json({ error: 'invalid auth header' });
  const token = parts[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET || 'dev_secret');
    req.user = { id: payload.id, email: payload.email };
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'invalid token' });
  }
}

module.exports = { createUser, verifyUser, generateToken, authMiddleware };
