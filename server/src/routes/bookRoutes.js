const express = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../utils/asyncHandler');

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

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const categories = await db.queryAll('SELECT id, code, name, description FROM categories ORDER BY id ASC');
    return res.json({ data: categories });
  })
);

// kiểm tra dữ liệu danh mục; độ dài khớp với cột trong MySQL
async function readCategory(req, res, id = 0) {
  const code = String(req.body?.code || '').trim();
  const name = String(req.body?.name || '').trim();
  const description = String(req.body?.description || '').trim() || null;
  if (!code || !name || code.length > 20 || name.length > 120) {
    res.status(400).json({ error: 'Cần mã (tối đa 20 ký tự) và tên danh mục (tối đa 120 ký tự).' });
    return null;
  }
  const db = req.app.locals.db;
  if (await db.queryOne('SELECT id FROM categories WHERE code = ? AND id <> ?', [code, id])) {
    res.status(409).json({ error: 'Mã danh mục đã tồn tại.' });
    return null;
  }
  return [code, name, description];
}

router.post(
  '/categories',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const values = await readCategory(req, res);
    if (!values) return;
    const result = await req.app.locals.db.execute('INSERT INTO categories (code, name, description) VALUES (?, ?, ?)', values);
    return res.status(201).json({ message: 'Thêm danh mục thành công.', data: { id: result.insertId } });
  })
);

router.put(
  '/categories/:id',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const id = Number(req.params.id);
    if (!(await db.queryOne('SELECT id FROM categories WHERE id = ?', [id]))) {
      return res.status(404).json({ error: 'Không tìm thấy danh mục.' });
    }
    const values = await readCategory(req, res, id);
    if (!values) return;
    await db.execute('UPDATE categories SET code = ?, name = ?, description = ? WHERE id = ?', [...values, id]);
    return res.json({ message: 'Cập nhật danh mục thành công.' });
  })
);

router.delete(
  '/categories/:id',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const id = Number(req.params.id);
    if (await db.queryOne('SELECT id FROM books WHERE category_id = ? LIMIT 1', [id])) {
      return res.status(409).json({ error: 'Không thể xóa danh mục đang có sách.' });
    }
    const result = await db.execute('DELETE FROM categories WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Không tìm thấy danh mục.' });
    }
    return res.json({ message: 'Đã xóa danh mục.' });
  })
);

router.get(
  '/books',
  asyncHandler(async (req, res) => {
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
    const allRows = await db.queryAll(
      `SELECT b.*, c.code AS category_code, c.name AS category_name
       FROM books b
       JOIN categories c ON b.category_id = c.id
       ${whereClause}
       ORDER BY b.id DESC`,
      params
    );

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
  })
);

router.get(
  '/books/:id',
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const bookId = Number(req.params.id);
    const book = await db.queryOne(
      `SELECT b.*, c.code AS category_code, c.name AS category_name
       FROM books b
       JOIN categories c ON b.category_id = c.id
       WHERE b.id = ?`,
      [bookId]
    );

    if (!book) {
      return res.status(404).json({ error: 'Không tìm thấy tài liệu.' });
    }

    const copies = await db.queryAll('SELECT id, barcode, status FROM book_copies WHERE book_id = ? ORDER BY id ASC', [
      bookId,
    ]);

    return res.json({ data: { ...book, copies } });
  })
);

router.post(
  '/books',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const { isbn, title, author, publisher, publish_year, category_id, shelf_location, description, cover_url, total_copies } =
      req.body || {};

    if (!isbn || !title || !author || !publisher || !publish_year || !category_id || !shelf_location) {
      return res.status(400).json({ error: 'Thiếu thông tin bắt buộc của đầu sách.' });
    }

    const db = req.app.locals.db;
    const existing = await db.queryOne('SELECT id FROM books WHERE isbn = ?', [isbn.trim()]);
    if (existing) {
      return res.status(409).json({ error: 'Mã ISBN đã tồn tại.' });
    }

    const copiesCount = Math.max(1, parseInt(total_copies, 10) || 1);
    const bookId = await db.transaction(async (tx) => {
      const result = await tx.execute(
        `INSERT INTO books
          (isbn, title, author, publisher, publish_year, category_id, shelf_location, description, cover_url, total_copies, available_copies)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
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
          copiesCount,
        ]
      );

      for (let i = 1; i <= copiesCount; i += 1) {
        const barcode = `LIB-${String(result.insertId).padStart(3, '0')}-${String(i).padStart(2, '0')}`;
        await tx.execute('INSERT INTO book_copies (book_id, barcode, status) VALUES (?, ?, ?)', [
          result.insertId,
          barcode,
          'available',
        ]);
      }

      return result.insertId;
    });

    const created = await db.queryOne('SELECT * FROM books WHERE id = ?', [bookId]);
    return res.status(201).json({ message: 'Thêm tài liệu thành công.', data: created });
  })
);

// đổi số bản: thêm bản mới, hoặc loại bản đang rảnh (đánh dấu 'damaged' để giữ lịch sử mượn)
async function setCopies(tx, bookId, newTotal) {
  const { total_copies: total } = await tx.queryOne('SELECT total_copies FROM books WHERE id = ?', [bookId]);
  const delta = newTotal - total;
  if (delta === 0) return;

  if (delta > 0) {
    // bản sao không bao giờ bị xóa lẻ nên số thứ tự tiếp theo không trùng mã vạch
    const { count } = await tx.queryOne('SELECT COUNT(*) AS count FROM book_copies WHERE book_id = ?', [bookId]);
    for (let i = 1; i <= delta; i += 1) {
      const barcode = `LIB-${String(bookId).padStart(3, '0')}-${String(Number(count) + i).padStart(2, '0')}`;
      await tx.execute('INSERT INTO book_copies (book_id, barcode, status) VALUES (?, ?, ?)', [bookId, barcode, 'available']);
    }
  } else {
    const free = await tx.queryAll(
      "SELECT id FROM book_copies WHERE book_id = ? AND status = 'available' ORDER BY id DESC",
      [bookId]
    );
    if (free.length < -delta) {
      const err = new Error(`Chỉ giảm được tối đa ${free.length} bản, số còn lại đang được giữ hoặc đang mượn.`);
      err.statusCode = 409;
      throw err;
    }
    for (const copy of free.slice(0, -delta)) {
      await tx.execute("UPDATE book_copies SET status = 'damaged' WHERE id = ?", [copy.id]);
    }
  }

  await tx.execute('UPDATE books SET total_copies = ?, available_copies = available_copies + ? WHERE id = ?', [
    newTotal,
    delta,
    bookId,
  ]);
}

router.put(
  '/books/:id',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const bookId = Number(req.params.id);
    const existing = await db.queryOne('SELECT * FROM books WHERE id = ?', [bookId]);
    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy tài liệu.' });
    }

    const { title, author, publisher, publish_year, category_id, shelf_location, description, cover_url, total_copies } =
      req.body || {};
    const newTotal = total_copies === undefined ? null : Number(total_copies);
    if (newTotal !== null && (!Number.isInteger(newTotal) || newTotal < 1 || newTotal > 1000)) {
      return res.status(400).json({ error: 'Số bản phải là số nguyên từ 1 đến 1000.' });
    }

    await db.transaction(async (tx) => {
    await tx.execute(
      `UPDATE books
       SET title = ?, author = ?, publisher = ?, publish_year = ?, category_id = ?, shelf_location = ?, description = ?, cover_url = ?
       WHERE id = ?`,
      [
        title ?? existing.title,
        author ?? existing.author,
        publisher ?? existing.publisher,
        publish_year !== undefined ? Number(publish_year) : existing.publish_year,
        category_id !== undefined ? Number(category_id) : existing.category_id,
        shelf_location ?? existing.shelf_location,
        description !== undefined ? description : existing.description,
        cover_url !== undefined ? cover_url : existing.cover_url,
        bookId,
      ]
    );
      if (newTotal !== null) await setCopies(tx, bookId, newTotal);
    });

    const updated = await db.queryOne('SELECT * FROM books WHERE id = ?', [bookId]);
    return res.json({ message: 'Cập nhật tài liệu thành công.', data: updated });
  })
);

router.delete(
  '/books/:id',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const bookId = Number(req.params.id);
    const usedInBorrow = await db.queryOne('SELECT id FROM borrow_items WHERE book_id = ? LIMIT 1', [bookId]);
    if (usedInBorrow) {
      return res.status(409).json({ error: 'Không thể xóa sách đã có lịch sử mượn trả.' });
    }

    const result = await db.execute('DELETE FROM books WHERE id = ?', [bookId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Không tìm thấy tài liệu.' });
    }
    return res.json({ message: 'Đã xóa tài liệu.' });
  })
);

module.exports = router;
