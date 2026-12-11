const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  port: Number(process.env.PORT || 5000),
  jwtSecret: process.env.JWT_SECRET || 'opac_library_dev_secret_change_in_production',
  dbClient: (process.env.DB_CLIENT || 'mysql').toLowerCase(),
  dbPath: process.env.DB_PATH || path.resolve(__dirname, '../../data/opac_library.sqlite'),
  mysql: {
    host: process.env.MYSQL_HOST || '127.0.0.1',
    port: Number(process.env.MYSQL_PORT || 3306),
    user: process.env.MYSQL_USER || 'root',
    password: process.env.MYSQL_PASSWORD || '',
    database: process.env.MYSQL_DATABASE || 'opac_library_db',
  },
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  maxBorrowBooks: Number(process.env.MAX_BORROW_BOOKS || 5),
  borrowDays: Number(process.env.BORROW_DAYS || 14),
};
