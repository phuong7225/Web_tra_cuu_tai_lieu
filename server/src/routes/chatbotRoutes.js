const crypto = require('crypto');
const express = require('express');
const { optionalAuth } = require('../middleware/auth');
const { askChatbot } = require('../services/chatbotService');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

router.post(
  '/ask',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { message, session_id } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ error: 'Vui lòng nhập nội dung câu hỏi.' });
    }

    const sessionId = (session_id && String(session_id).trim()) || crypto.randomUUID();
    const result = await askChatbot({
      db: req.app.locals.db,
      userId: req.user?.id || null,
      sessionId,
      message: String(message).trim(),
    });

    return res.json({ data: result });
  })
);

router.get(
  '/history',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const sessionId = String(req.query.session_id || '').trim();
    if (!sessionId) {
      return res.status(400).json({ error: 'Thiếu tham số session_id.' });
    }

    const db = req.app.locals.db;
    const rows = await db.queryAll(
      // BR18: hội thoại của tài khoản nào thì chỉ tài khoản đó xem được
      'SELECT id, session_id, sender, message, suggested_book_ids, created_at FROM chat_logs WHERE session_id = ? AND (user_id IS NULL OR user_id = ?) ORDER BY id ASC',
      [sessionId, req.user?.id || null]
    );

    return res.json({ data: rows });
  })
);

module.exports = router;
