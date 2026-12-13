const express = require('express');
const env = require('../config/env');
const { requireAuth, requireRole } = require('../middleware/auth');
const { asyncHandler } = require('../utils/asyncHandler');
const { today } = require('../utils/date');

const router = express.Router();

async function attachBorrowItems(db, requests) {
  const results = [];
  for (const reqItem of requests) {
    const items = await db.queryAll(
      `SELECT bi.id, bi.book_id, bi.book_copy_id, b.title, b.author, b.shelf_location, bc.barcode
       FROM borrow_items bi
       JOIN books b ON bi.book_id = b.id
       LEFT JOIN book_copies bc ON bi.book_copy_id = bc.id
       WHERE bi.borrow_request_id = ?`,
      [reqItem.id]
    );
    results.push({ ...reqItem, items });
  }
  return results;
}

function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

router.post(
  '/borrows',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { pickup_date, book_ids, note } = req.body || {};
    if (!pickup_date || !Array.isArray(book_ids) || book_ids.length === 0) {
      return res.status(400).json({ error: 'Vui lòng chọn ngày hẹn nhận sách và ít nhất 1 đầu sách.' });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(pickup_date) || Number.isNaN(Date.parse(pickup_date)) || pickup_date < today()) {
      return res.status(400).json({ error: 'Ngày hẹn nhận sách phải từ hôm nay trở đi.' });
    }

    const uniqueBookIds = [...new Set(book_ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
    if (uniqueBookIds.length === 0) {
      return res.status(400).json({ error: 'Danh sách book_ids không hợp lệ.' });
    }

    const db = req.app.locals.db;

    const activeCountRow = await db.queryOne(
      `SELECT COUNT(bi.id) AS active_count
       FROM borrow_items bi
       JOIN borrow_requests br ON bi.borrow_request_id = br.id
       WHERE br.user_id = ? AND br.status IN ('pending', 'approved', 'borrowed')`,
      [req.user.id]
    );

    if (Number(activeCountRow.active_count) + uniqueBookIds.length > env.maxBorrowBooks) {
      return res.status(400).json({
        error: `Bạn chỉ được mượn/đặt tối đa ${env.maxBorrowBooks} cuốn cùng lúc (hiện đang có ${activeCountRow.active_count} cuốn).`,
      });
    }

    for (const bookId of uniqueBookIds) {
      const book = await db.queryOne('SELECT id, title, available_copies FROM books WHERE id = ?', [bookId]);
      if (!book) {
        return res.status(404).json({ error: `Không tìm thấy sách ID ${bookId}.` });
      }
      if (book.available_copies < 1) {
        return res.status(400).json({ error: `Sách "${book.title}" hiện đã hết bản sẵn sàng.` });
      }
    }

    const createdId = await db.transaction(async (tx) => {
      const reqResult = await tx.execute(
        'INSERT INTO borrow_requests (user_id, pickup_date, status, note) VALUES (?, ?, ?, ?)',
        [req.user.id, pickup_date, 'pending', note || null]
      );
      for (const bookId of uniqueBookIds) {
        await tx.execute('INSERT INTO borrow_items (borrow_request_id, book_id) VALUES (?, ?)', [
          reqResult.insertId,
          bookId,
        ]);
      }
      return reqResult.insertId;
    });

    const created = await db.queryOne('SELECT * FROM borrow_requests WHERE id = ?', [createdId]);
    const withItems = await attachBorrowItems(db, [created]);
    return res.status(201).json({
      message: 'Đặt mượn sách thành công. Vui lòng chờ thủ thư duyệt.',
      data: withItems[0],
    });
  })
);

router.get(
  '/borrows/my',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const rows = await db.queryAll('SELECT * FROM borrow_requests WHERE user_id = ? ORDER BY id DESC', [req.user.id]);
    return res.json({ data: await attachBorrowItems(db, rows) });
  })
);

router.put(
  '/borrows/:id/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const borrowId = Number(req.params.id);
    const existing = await db.queryOne('SELECT * FROM borrow_requests WHERE id = ? AND user_id = ?', [
      borrowId,
      req.user.id,
    ]);
    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy phiếu đặt mượn.' });
    }
    if (existing.status !== 'pending') {
      return res.status(400).json({ error: 'Chỉ có thể hủy phiếu ở trạng thái chờ duyệt (pending).' });
    }

    await db.execute("UPDATE borrow_requests SET status = 'cancelled' WHERE id = ?", [borrowId]);
    return res.json({ message: 'Đã hủy phiếu đặt mượn.' });
  })
);

router.put(
  '/borrows/:id/renew',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const borrowId = Number(req.params.id);
    const existing = await db.queryOne('SELECT * FROM borrow_requests WHERE id = ? AND user_id = ?', [
      borrowId,
      req.user.id,
    ]);
    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy phiếu mượn.' });
    }
    if (existing.status !== 'borrowed' || !existing.due_date) {
      return res.status(400).json({ error: 'Chỉ gia hạn được phiếu đang mượn (borrowed).' });
    }
    if (existing.renew_count >= 1) {
      return res.status(400).json({ error: 'Mỗi phiếu chỉ được gia hạn tối đa 1 lần.' });
    }

    if (String(existing.due_date).slice(0, 10) < today()) {
      return res.status(400).json({ error: 'Phiếu đã quá hạn nên không gia hạn được. Vui lòng liên hệ thủ thư.' });
    }

    const newDueDate = addDays(String(existing.due_date).slice(0, 10), 7);
    await db.execute('UPDATE borrow_requests SET due_date = ?, renew_count = renew_count + 1 WHERE id = ?', [
      newDueDate,
      borrowId,
    ]);

    return res.json({ message: 'Gia hạn mượn thêm 7 ngày thành công.', due_date: newDueDate });
  })
);

router.get(
  '/admin/borrows',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const { status } = req.query;
    const rows = status
      ? await db.queryAll(
          `SELECT br.*, u.student_code, u.full_name, u.email
           FROM borrow_requests br JOIN users u ON br.user_id = u.id
           WHERE br.status = ? ORDER BY br.id DESC`,
          [status]
        )
      : await db.queryAll(
          `SELECT br.*, u.student_code, u.full_name, u.email
           FROM borrow_requests br JOIN users u ON br.user_id = u.id
           ORDER BY br.id DESC`
        );
    return res.json({ data: await attachBorrowItems(db, rows) });
  })
);

router.put(
  '/admin/borrows/:id/approve',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const borrowId = Number(req.params.id);

    await db.transaction(async (tx) => {
      const request = await tx.queryOne('SELECT * FROM borrow_requests WHERE id = ?', [borrowId]);
      if (!request) {
        const err = new Error('Không tìm thấy phiếu đặt mượn.');
        err.statusCode = 404;
        throw err;
      }
      if (request.status !== 'pending') {
        const err = new Error('Chỉ duyệt được phiếu đang ở trạng thái pending.');
        err.statusCode = 400;
        throw err;
      }

      const items = await tx.queryAll('SELECT * FROM borrow_items WHERE borrow_request_id = ?', [borrowId]);
      for (const item of items) {
        const availableCopy = await tx.queryOne(
          "SELECT id FROM book_copies WHERE book_id = ? AND status = 'available' LIMIT 1",
          [item.book_id]
        );
        if (!availableCopy) {
          const err = new Error(`Sách ID ${item.book_id} không còn bản sao khả dụng để duyệt.`);
          err.statusCode = 400;
          throw err;
        }
        await tx.execute("UPDATE book_copies SET status = 'reserved' WHERE id = ?", [availableCopy.id]);
        await tx.execute('UPDATE borrow_items SET book_copy_id = ? WHERE id = ?', [availableCopy.id, item.id]);
        await tx.execute('UPDATE books SET available_copies = available_copies - 1 WHERE id = ?', [item.book_id]);
      }

      await tx.execute("UPDATE borrow_requests SET status = 'approved' WHERE id = ?", [borrowId]);
    });

    return res.json({ message: 'Đã duyệt phiếu đặt mượn và giữ bản sao sách.' });
  })
);

router.put(
  '/admin/borrows/:id/reject',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const borrowId = Number(req.params.id);
    const existing = await db.queryOne('SELECT * FROM borrow_requests WHERE id = ?', [borrowId]);
    if (!existing) {
      return res.status(404).json({ error: 'Không tìm thấy phiếu.' });
    }
    if (existing.status !== 'pending') {
      return res.status(400).json({ error: 'Chỉ từ chối được phiếu ở trạng thái pending.' });
    }
    await db.execute("UPDATE borrow_requests SET status = 'rejected', note = COALESCE(?, note) WHERE id = ?", [
      req.body?.note || null,
      borrowId,
    ]);
    return res.json({ message: 'Đã từ chối phiếu đặt mượn.' });
  })
);

router.put(
  '/admin/borrows/:id/handover',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const borrowId = Number(req.params.id);

    const dueDate = await db.transaction(async (tx) => {
      const existing = await tx.queryOne('SELECT * FROM borrow_requests WHERE id = ?', [borrowId]);
      if (!existing) {
        const err = new Error('Không tìm thấy phiếu.');
        err.statusCode = 404;
        throw err;
      }
      if (existing.status !== 'approved') {
        const err = new Error('Chỉ giao sách cho phiếu đã duyệt (approved).');
        err.statusCode = 400;
        throw err;
      }

      const calculatedDueDate = addDays(today(), env.borrowDays);
      await tx.execute("UPDATE borrow_requests SET status = 'borrowed', due_date = ? WHERE id = ?", [
        calculatedDueDate,
        borrowId,
      ]);
      await tx.execute(
        `UPDATE book_copies SET status = 'borrowed'
         WHERE id IN (SELECT book_copy_id FROM borrow_items WHERE borrow_request_id = ? AND book_copy_id IS NOT NULL)`,
        [borrowId]
      );

      return calculatedDueDate;
    });

    return res.json({ message: 'Đã xác nhận giao sách cho bạn đọc.', due_date: dueDate });
  })
);

router.put(
  '/admin/borrows/:id/return',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const borrowId = Number(req.params.id);

    await db.transaction(async (tx) => {
      const existing = await tx.queryOne('SELECT * FROM borrow_requests WHERE id = ?', [borrowId]);
      if (!existing) {
        const err = new Error('Không tìm thấy phiếu.');
        err.statusCode = 404;
        throw err;
      }
      if (existing.status !== 'borrowed') {
        const err = new Error('Chỉ nhận trả cho phiếu đang mượn (borrowed).');
        err.statusCode = 400;
        throw err;
      }

      const returnDate = today();
      const items = await tx.queryAll('SELECT book_id, book_copy_id FROM borrow_items WHERE borrow_request_id = ?', [
        borrowId,
      ]);

      for (const item of items) {
        if (item.book_copy_id) {
          await tx.execute("UPDATE book_copies SET status = 'available' WHERE id = ?", [item.book_copy_id]);
        }
        await tx.execute('UPDATE books SET available_copies = available_copies + 1 WHERE id = ?', [item.book_id]);
      }

      await tx.execute("UPDATE borrow_requests SET status = 'returned', return_date = ? WHERE id = ?", [
        returnDate,
        borrowId,
      ]);
    });

    return res.json({ message: 'Đã xác nhận trả sách và cập nhật tồn kho.' });
  })
);

router.get(
  '/admin/stats',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const totals = await db.queryOne(
      `SELECT
        (SELECT COUNT(*) FROM books) AS total_titles,
        (SELECT COALESCE(SUM(total_copies), 0) FROM books) AS total_copies,
        (SELECT COALESCE(SUM(available_copies), 0) FROM books) AS available_copies,
        (SELECT COUNT(*) FROM borrow_requests WHERE status = 'pending') AS pending_requests,
        (SELECT COUNT(*) FROM borrow_requests WHERE status = 'borrowed') AS active_borrows,
        (SELECT COUNT(*) FROM users WHERE role = 'reader') AS total_readers`
    );

    const topBooks = await db.queryAll(
      `SELECT b.id, b.title, b.author, COUNT(bi.id) AS borrow_count
       FROM books b
       LEFT JOIN borrow_items bi ON b.id = bi.book_id
       GROUP BY b.id
       ORDER BY borrow_count DESC, b.id ASC
       LIMIT 5`
    );

    return res.json({ data: { summary: totals, top_books: topBooks } });
  })
);

router.get(
  '/admin/users',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const users = await db.queryAll(
      'SELECT id, student_code, full_name, email, phone, role, status, created_at FROM users ORDER BY id DESC'
    );
    return res.json({ data: users });
  })
);

router.patch(
  '/admin/users/:id/status',
  requireAuth,
  requireRole('librarian', 'admin'),
  asyncHandler(async (req, res) => {
    const db = req.app.locals.db;
    const { status } = req.body || {};
    if (!['active', 'locked'].includes(status)) {
      return res.status(400).json({ error: "Trạng thái phải là 'active' hoặc 'locked'." });
    }
    const result = await db.execute('UPDATE users SET status = ? WHERE id = ?', [status, Number(req.params.id)]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Không tìm thấy người dùng.' });
    }
    return res.json({ message: 'Cập nhật trạng thái tài khoản thành công.' });
  })
);

module.exports = router;
