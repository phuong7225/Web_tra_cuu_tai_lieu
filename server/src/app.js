const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const bookRoutes = require('./routes/bookRoutes');
const borrowRoutes = require('./routes/borrowRoutes');
const chatbotRoutes = require('./routes/chatbotRoutes');
const { expireHolds } = require('./services/expireHolds');

function createApp(db) {
  const app = express();
  app.locals.db = db;

  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    return res.json({ status: 'ok', service: 'opac-library-backend' });
  });

  app.use('/api/auth', authRoutes);
  // shortcut: quét hết hạn ngay trước mỗi request thay vì cron; chuyển sang job định kỳ khi dữ liệu lớn
  app.use('/api', (_req, _res, next) => expireHolds(db).then(() => next(), next));
  app.use('/api', bookRoutes);
  app.use('/api', borrowRoutes);
  app.use('/api/chatbot', chatbotRoutes);

  app.use((_req, res) => {
    return res.status(404).json({ error: 'API endpoint không tồn tại.' });
  });

  app.use((err, _req, res, _next) => {
    return res.status(err.statusCode || 500).json({
      error: err.message || 'Lỗi máy chủ nội bộ.',
    });
  });

  return app;
}

module.exports = { createApp };

