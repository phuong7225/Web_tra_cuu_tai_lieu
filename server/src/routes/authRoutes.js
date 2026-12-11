const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, { expiresIn: '7d' });
}

router.post('/register', (req, res) => {
  const { student_code, full_name, email, password, phone } = req.body || {};
  if (!student_code || !full_name || !email || !password) {
    return res.status(400).json({ error: 'Thiếu thông tin bắt buộc (student_code, full_name, email, password).' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 6 ký tự.' });
  }

  const db = req.app.locals.db;
  const existing = db
    .prepare('SELECT id FROM users WHERE email = ? OR student_code = ?')
    .get(email.trim().toLowerCase(), student_code.trim());
  if (existing) {
    return res.status(409).json({ error: 'Email hoặc MSSV đã được đăng ký.' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  const result = db
    .prepare(
      'INSERT INTO users (student_code, full_name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(student_code.trim(), full_name.trim(), email.trim().toLowerCase(), passwordHash, phone || null, 'reader');

  const user = db
    .prepare('SELECT id, student_code, full_name, email, phone, role, status, created_at FROM users WHERE id = ?')
    .get(Number(result.lastInsertRowid));

  return res.status(201).json({
    message: 'Đăng ký tài khoản thành công.',
    token: signToken(user),
    user,
  });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập email và mật khẩu.' });
  }

  const db = req.app.locals.db;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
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
});

router.get('/me', requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

router.put('/change-password', requireAuth, (req, res) => {
  const { current_password, new_password } = req.body || {};
  if (!current_password || !new_password || String(new_password).length < 6) {
    return res.status(400).json({ error: 'Vui lòng nhập mật khẩu cũ và mật khẩu mới (>= 6 ký tự).' });
  }

  const db = req.app.locals.db;
  const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!bcrypt.compareSync(current_password, row.password_hash)) {
    return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
  }

  const newHash = bcrypt.hashSync(new_password, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, req.user.id);
  return res.json({ message: 'Đổi mật khẩu thành công.' });
});

module.exports = router;

