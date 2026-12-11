const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

module.exports = {
  port: Number(process.env.PORT || 5000),
  jwtSecret: process.env.JWT_SECRET || 'opac_library_dev_secret_change_in_production',
  dbPath: process.env.DB_PATH || path.resolve(__dirname, '../../data/opac_library.sqlite'),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  maxBorrowBooks: Number(process.env.MAX_BORROW_BOOKS || 5),
  borrowDays: Number(process.env.BORROW_DAYS || 14),
};

