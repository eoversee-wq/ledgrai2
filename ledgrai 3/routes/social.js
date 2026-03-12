const express = require('express');
const router = express.Router();
const { v4: uuid } = require('uuid');
const { db } = require('../db/database');
const { authMiddleware } = require('./auth');
const { generateSocialPost } = require('../services/ai');

router.post('/generate', authMiddleware, async (req, res) => {
  try {
    const platform = req.body.platform || 'instagram';
    const post = await generateSocialPost(platform);
    const id = uuid();
    db.prepare('INSERT INTO social_posts(id,platform,content,hashtags) VALUES(?,?,?,?)').run(id, platform, post.content, post.hashtags);
    res.json({ id, platform, content: post.content, hashtags: post.hashtags });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/posts', authMiddleware, (req, res) => {
  res.json({ posts: db.prepare('SELECT * FROM social_posts ORDER BY created_at DESC LIMIT 50').all() });
});

router.delete('/posts/:id', authMiddleware, (req, res) => {
  db.prepare('DELETE FROM social_posts WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
