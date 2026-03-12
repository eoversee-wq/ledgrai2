const express = require('express');
const router = express.Router();
const { v4: uuid } = require('uuid');
const { db } = require('../db/database');
const { authMiddleware } = require('./auth');
const { categorizeTransaction, generateReport, aiChat } = require('../services/ai');
const { sendReport } = require('../services/email');

router.post('/transactions', authMiddleware, async (req, res) => {
  try {
    const { date, description, amount, type } = req.body;
    const ai = await categorizeTransaction(description, amount, type);
    const id = uuid();
    db.prepare('INSERT INTO transactions(id,user_id,date,description,amount,type,category,ai_category,ai_notes) VALUES(?,?,?,?,?,?,?,?,?)')
      .run(id, req.user.id, date, description, amount, type, ai.category, ai.category, ai.notes);
    res.json({ id, date, description, amount, type, category: ai.category, ai_notes: ai.notes });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/transactions', authMiddleware, (req, res) => {
  res.json({ transactions: db.prepare('SELECT * FROM transactions WHERE user_id=? ORDER BY date DESC').all(req.user.id) });
});

router.delete('/transactions/:id', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM transactions WHERE id=? AND user_id=?').run(req.params.id, req.user.id);
  res.json({ success: true });
});

router.post('/reports/generate', authMiddleware, async (req, res) => {
  try {
    const { period_start, period_end } = req.body;
    const txns = db.prepare('SELECT * FROM transactions WHERE user_id=? AND date>=? AND date<=? ORDER BY date').all(req.user.id, period_start, period_end);
    if (!txns.length) return res.status(400).json({ error: 'No transactions for this period' });
    const content = await generateReport(txns, `${period_start} to ${period_end}`);
    const id = uuid();
    db.prepare('INSERT INTO reports(id,user_id,title,type,content,ai_summary,period_start,period_end) VALUES(?,?,?,?,?,?,?,?)')
      .run(id, req.user.id, `Report: ${period_start} to ${period_end}`, 'financial', content, content.substring(0, 200), period_start, period_end);
    res.json({ id, content, period: `${period_start} to ${period_end}` });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/reports', authMiddleware, (req, res) => {
  res.json({ reports: db.prepare('SELECT * FROM reports WHERE user_id=? ORDER BY created_at DESC').all(req.user.id) });
});

router.post('/reports/:id/email', authMiddleware, async (req, res) => {
  try {
    const report = db.prepare('SELECT * FROM reports WHERE id=? AND user_id=?').get(req.params.id, req.user.id);
    if (!report) return res.status(404).json({ error: 'Not found' });
    await sendReport(req.body.email || req.user.email, report.title, report.content.replace(/\n/g, '<br>'));
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/stats', authMiddleware, (req, res) => {
  const u = req.user.id;
  const income = db.prepare("SELECT COALESCE(SUM(amount),0) as t FROM transactions WHERE user_id=? AND type='income'").get(u);
  const expenses = db.prepare("SELECT COALESCE(SUM(amount),0) as t FROM transactions WHERE user_id=? AND type='expense'").get(u);
  const count = db.prepare('SELECT COUNT(*) as c FROM transactions WHERE user_id=?').get(u);
  const cats = db.prepare("SELECT category,SUM(amount) as t FROM transactions WHERE user_id=? AND type='expense' GROUP BY category ORDER BY t DESC").all(u);
  res.json({ income: income.t, expenses: expenses.t, net: income.t - expenses.t, transaction_count: count.c, top_categories: cats });
});

router.post('/chat', authMiddleware, async (req, res) => {
  try {
    const user = db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id);
    const s = db.prepare("SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0) as i, COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) as e FROM transactions WHERE user_id=?").get(req.user.id);
    res.json({ reply: await aiChat(req.body.message, `Business: ${user.business_name||'N/A'}. Income: $${s.i}. Expenses: $${s.e}. Net: $${s.i-s.e}.`) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/invoices', authMiddleware, (req, res) => {
  const { client_name, client_email, items, total, due_date } = req.body;
  const id = uuid();
  db.prepare('INSERT INTO invoices(id,user_id,client_name,client_email,items,total,due_date) VALUES(?,?,?,?,?,?,?)')
    .run(id, req.user.id, client_name, client_email||'', JSON.stringify(items), total, due_date||'');
  res.json({ id, client_name, items, total });
});

router.get('/invoices', authMiddleware, (req, res) => {
  res.json({ invoices: db.prepare('SELECT * FROM invoices WHERE user_id=? ORDER BY created_at DESC').all(req.user.id).map(i=>({...i,items:JSON.parse(i.items)})) });
});

module.exports = router;
