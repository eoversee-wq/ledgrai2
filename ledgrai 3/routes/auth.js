const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuid } = require('uuid');
const { db } = require('../db/database');
const { sendWelcome } = require('../services/email');
const JWT_SECRET = process.env.JWT_SECRET || 'ledgrai-secret-2026';

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1] || req.cookies?.token;
  if (!token) return res.status(401).json({ error: 'Not authenticated' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { return res.status(401).json({ error: 'Invalid token' }); }
}

router.post('/signup', async (req, res) => {
  try {
    const { email, password, name, business_name } = req.body;
    if (!email || !password || !name) return res.status(400).json({ error: 'All fields required' });
    if (db.prepare('SELECT id FROM users WHERE email=?').get(email.toLowerCase()))
      return res.status(400).json({ error: 'Email already registered' });
    const id = uuid();
    const hash = await bcrypt.hash(password, 10);
    db.prepare('INSERT INTO users(id,email,password,name,business_name) VALUES(?,?,?,?,?)')
      .run(id, email.toLowerCase(), hash, name, business_name || '');
    const token = jwt.sign({ id, email: email.toLowerCase(), name, plan: 'free' }, JWT_SECRET, { expiresIn: '30d' });
    try { await sendWelcome(email, name); } catch(e) { console.log('Welcome email skip:', e.message); }
    res.json({ token, user: { id, email: email.toLowerCase(), name, plan: 'free', business_name: business_name || '' } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email=?').get(email?.toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, email: user.email, name: user.name, plan: user.plan }, JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: user.id, email: user.email, name: user.name, plan: user.plan, business_name: user.business_name } });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/me', authMiddleware, (req, res) => {
  const user = db.prepare('SELECT id,email,name,business_name,plan,created_at FROM users WHERE id=?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

module.exports = router;
module.exports.authMiddleware = authMiddleware;
