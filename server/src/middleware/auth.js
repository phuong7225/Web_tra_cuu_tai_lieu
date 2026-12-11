const jwt = require('jsonwebtoken');
const env = require('../config/env');

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim();
}

async function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập (thiếu Bearer token).' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const db = req.app.locals.db;
    const user = await db.queryOne(
      'SELECT id, student_code, full_name, email, phone, role, status FROM users WHERE id = ?',
      [payload.sub]
    );

    if (!user) {
      return res.status(401).json({ error: 'Tài khoản không tồn tại.' });
    }
    if (user.status === 'locked') {
      return res.status(403).json({ error: 'Tài khoản đã bị khóa. Vui lòng liên hệ thủ thư.' });
    }

    req.user = user;
    return next();
  } catch (_err) {
    return res.status(401).json({ error: 'Token không hợp lệ hoặc đã hết hạn.' });
  }
}

async function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (!token) {
    req.user = null;
    return next();
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const db = req.app.locals.db;
    req.user = await db.queryOne(
      'SELECT id, student_code, full_name, email, phone, role, status FROM users WHERE id = ?',
      [payload.sub]
    );
  } catch (_err) {
    req.user = null;
  }
  return next();
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Chưa xác thực người dùng.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Bạn không có quyền thực hiện chức năng này.' });
    }
    return next();
  };
}

module.exports = { requireAuth, optionalAuth, requireRole };
