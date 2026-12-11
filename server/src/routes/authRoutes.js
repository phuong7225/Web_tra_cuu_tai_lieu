const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler } = require('../utils/asyncHandler');

const router = express.Router();

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: '7d' });
}

router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { student_code, full_name, email, password, phone } = req.body || {};
    if (!student_code || !full_name || !email || !password) {
      return res.status(400).json({ error: 'Thiếu thông tin bắt buộc (student_code, full_name, email, password).' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' });
    }

    const db = req.app.locals.db;
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = student_code.trim();
    const existing = await db.queryOne('SELECT id FROM users WHERE email = ? OR student_code = ?', [
      cleanEmail,
      cleanCode,
    ]);
    if (existing) {
      return res.status(409).json({ error: 'Email hoặc MSSV đã được đăng ký.' });
    }

    const passwordHash = bcrypt.hashSync(password, 10);
    const result = await db.execute(
      'INSERT INTO users (student_code, full_name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?, ?)',
      [cleanCode, full_name.trim(), cleanEmail, passwordHash, phone || null, 'reader']
    );

    const user = await db.queryOne(
      'SELECT id, student_code, full_name, email, phone, role, status, created_at FROM users WHERE id = ?',
      [result.insertId]
    );

    return res.status(201).json({
      message: 'Đăng ký tài khoản thành công.',
      token: signToken(user),
      user,
    });
  })
);

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Vui lòng nhập email và mật khẩu.' });
    }

    const db = req.app.locals.db;
    const user = await db.queryOne('SELECT * FROM users WHERE email = ?', [email.trim().toLowerCase()]);
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Email hoặc mật khẩu không chính xác.' });
    }
    if (user.status === 'locked') {
      return res.status(403).json({ error: 'Tài khoản đã bị khóa.' });
    }

    const { password_hash: _ignored, ...safeUser } = user;
    return res.json({
      message: 'Đăng nhập thành công.',
      token: signToken(user),
      user: safeUser,
    });
  })
);

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

router.put(
  '/change-password',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { current_password, new_password } = req.body || {};
    if (!current_password || !new_password || String(new_password).length < 6) {
      return res.status(400).json({ error: 'Vui lòng nhập mật khẩu cũ và mật khẩu mới (>= 6 ký tự).' });
    }

    const db = req.app.locals.db;
    const row = await db.queryOne('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
    if (!bcrypt.compareSync(current_password, row.password_hash)) {
      return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
    }

    const newHash = bcrypt.hashSync(new_password, 10);
    await db.execute('UPDATE users SET password_hash = ? WHERE id = ?', [newHash, req.user.id]);
    return res.json({ message: 'Đổi mật khẩu thành công.' });
  })
);

module.exports = router;
