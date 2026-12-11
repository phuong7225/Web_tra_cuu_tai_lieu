const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

router.get('/categories', (req, res) => {
  const db = req.app.locals.db;
  const categories = db.prepare('SELECT id, code, name, description FROM categories ORDER BY id ASC').all();
  return res.json({ data: categories });
});

router.get('/books', (req, res) => {
  const db = req.app.locals.db;
  const { q = '', category_id, year, available_only, page = '1', limit = '10' } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

  const conditions = [];
  const params = [];

  if (category_id) {
    conditions.push('b.category_id = ?');
    params.push(Number(category_id));
  }
  if (year) {
    conditions.push('b.publish_year = ?');
    params.push(Number(year));
  }
  if (available_only === 'true' || available_only === '1') {
    conditions.push('b.available_copies > 0');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const allRows = db
    .prepare(
      `SELECT b.*, c.code AS category_code, c.name AS category_name
       FROM books b
       JOIN categories c ON b.category_id = c.id
       ${whereClause}
       ORDER BY b.id DESC`
    )
    .all(...params);

  const keyword = normalizeText(q);
  const filtered = keyword
    ? allRows.filter((row) => {
        const haystack = normalizeText(`${row.title} ${row.author} ${row.isbn} ${row.publisher} ${row.description || ''}`);
        return haystack.includes(keyword);
      })
    : allRows;

  const total = filtered.length;
  const offset = (pageNum - 1) * limitNum;
  const items = filtered.slice(offset, offset + limitNum);

  return res.json({
    data: items,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      total_pages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

router.get('/books/:id', (req, res) => {
  const db = req.app.locals.db;
  const bookId = Number(req.params.id);
  const book = db
    .prepare(
      `SELECT b.*, c.code AS category_code, c.name AS category_name
       FROM books b
       JOIN categories c ON b.category_id = c.id
       WHERE b.id = ?`
    )
    .get(bookId);

  if (!book) {
    return res.status(404).json({ error: 'Không tìm thấy tài liệu.' });
  }

  const copies = db
    .prepare('SELECT id, barcode, status FROM book_copies WHERE book_id = ? ORDER BY id ASC')
    .all(bookId);

  return res.json({ data: { ...book, copies } });
});

router.post('/books', requireAuth, requireRole('librarian', 'admin'), (req, res) => {
  const { isbn, title, author, publisher, publish_year, category_id, shelf_location, description, cover_url, total_copies } =
    req.body || {};

  if (!isbn || !title || !author || !publisher || !publish_year || !category_id || !shelf_location) {
    return res.status(400).json({ error: 'Thiếu thông tin bắt buộc của đầu sách.' });
  }

  const db = req.app.locals.db;
  const existing = db.prepare('SELECT id FROM books WHERE isbn = ?').get(isbn.trim());
  if (existing) {
    return res.status(409).json({ error: 'Mã ISBN đã tồn tại.' });
  }

  const copiesCount = Math.max(1, parseInt(total_copies, 10) || 1);
  const result = db
    .prepare(
      `INSERT INTO books
        (isbn, title, author, publisher, publish_year, category_id, shelf_location, description, cover_url, total_copies, available_copies)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      isbn.trim(),
      title.trim(),
      author.trim(),
      publisher.trim(),
      Number(publish_year),
      Number(category_id),
      shelf_location.trim(),
      description || null,
      cover_url || null,
      copiesCount,
      copiesCount
    );

  const bookId = Number(result.lastInsertRowid);
  const insertCopy = db.prepare('INSERT INTO book_copies (book_id, barcode, status) VALUES (?, ?, ?)');
  for (let i = 1; i <= copiesCount; i += 1) {
    insertCopy.run(bookId, `LIB-${String(bookId).padStart(3, '0')}-${String(i).padStart(2, '0')}`, 'available');
  }

  const created = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
  return res.status(201).json({ message: 'Thêm tài liệu thành công.', data: created });
});

router.put('/books/:id', requireAuth, requireRole('librarian', 'admin'), (req, res) => {
  const db = req.app.locals.db;
  const bookId = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
  if (!existing) {
    return res.status(404).json({ error: 'Không tìm thấy tài liệu.' });
  }

  const { title, author, publisher, publish_year, category_id, shelf_location, description, cover_url } = req.body || {};
  db.prepare(
    `UPDATE books
     SET title = ?, author = ?, publisher = ?, publish_year = ?, category_id = ?, shelf_location = ?, description = ?, cover_url = ?
     WHERE id = ?`
  ).run(
    title ?? existing.title,
    author ?? existing.author,
    publisher ?? existing.publisher,
    publish_year !== undefined ? Number(publish_year) : existing.publish_year,
    category_id !== undefined ? Number(category_id) : existing.category_id,
    shelf_location ?? existing.shelf_location,
    description !== undefined ? description : existing.description,
    cover_url !== undefined ? cover_url : existing.cover_url,
    bookId
  );

  const updated = db.prepare('SELECT * FROM books WHERE id = ?').get(bookId);
  return res.json({ message: 'Cập nhật tài liệu thành công.', data: updated });
});

router.delete('/books/:id', requireAuth, requireRole('librarian', 'admin'), (req, res) => {
  const db = req.app.locals.db;
  const bookId = Number(req.params.id);
  const usedInBorrow = db.prepare('SELECT id FROM borrow_items WHERE book_id = ? LIMIT 1').get(bookId);
  if (usedInBorrow) {
    return res.status(409).json({ error: 'Không thể xóa sách đã có lịch sử mượn trả.' });
  }

  const result = db.prepare('DELETE FROM books WHERE id = ?').run(bookId);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Không tìm thấy tài liệu.' });
  }
  return res.json({ message: 'Đã xóa tài liệu.' });
});

module.exports = router;

