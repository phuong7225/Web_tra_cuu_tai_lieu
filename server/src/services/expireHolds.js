const { today } = require('../utils/date');

// BR07/BR08: giữ chỗ đến hết ngày hẹn nhận, quá ngày thì chuyển EXPIRED và nhả bản sao
async function expireHolds(db) {
  const stale = await db.queryAll(
    "SELECT id, status FROM borrow_requests WHERE status IN ('pending', 'approved') AND pickup_date < ?",
    [today()]
  );
  for (const { id, status } of stale) {
    await db.transaction(async (tx) => {
      const changed = await tx.execute("UPDATE borrow_requests SET status = 'expired' WHERE id = ? AND status = ?", [id, status]);
      if (!changed.affectedRows || status !== 'approved') return;
      const items = await tx.queryAll('SELECT book_id, book_copy_id FROM borrow_items WHERE borrow_request_id = ?', [id]);
      for (const item of items) {
        if (!item.book_copy_id) continue;
        await tx.execute("UPDATE book_copies SET status = 'available' WHERE id = ?", [item.book_copy_id]);
        await tx.execute('UPDATE books SET available_copies = available_copies + 1 WHERE id = ?', [item.book_id]);
      }
    });
  }
}

module.exports = { expireHolds };
