const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { initDatabase } = require('../src/config/db');
const { createApp } = require('../src/app');

describe('OPAC Library & Chatbot Backend API', () => {
  let db;
  let server;
  let baseUrl;
  let readerToken;
  let librarianToken;
  let createdBorrowId;

  before(async () => {
    db = await initDatabase({ dbClient: 'sqlite', dbPath: ':memory:' });
    const app = createApp(db);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await db.close();
  });

  async function request(path, { method = 'GET', token, body } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const json = await res.json();
    return { status: res.status, json };
  }

  it('health check returns ok', async () => {
    const { status, json } = await request('/api/health');
    assert.equal(status, 200);
    assert.equal(json.status, 'ok');
  });

  it('M1: registers reader, logs in librarian, and checks RBAC', async () => {
    const reg = await request('/api/auth/register', {
      method: 'POST',
      body: {
        student_code: '2380609999',
        full_name: 'Nguyễn Văn Test',
        email: 'test.reader@library.edu.vn',
        password: 'password123',
      },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.json.token);
    readerToken = reg.json.token;

    const libLogin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: 'thuthu@library.edu.vn', password: '123456' },
    });
    assert.equal(libLogin.status, 200);
    librarianToken = libLogin.json.token;

    const forbiddenCreate = await request('/api/books', {
      method: 'POST',
      token: readerToken,
      body: { isbn: '123', title: 'X', author: 'Y', publisher: 'Z', publish_year: 2024, category_id: 1, shelf_location: 'A1' },
    });
    assert.equal(forbiddenCreate.status, 403);
  });

  it('M2: searches OPAC books accent-insensitively and fetches detail', async () => {
    const cats = await request('/api/categories');
    assert.equal(cats.status, 200);
    assert.equal(cats.json.data.length, 6);

    const search = await request('/api/books?q=quan%20ly%20du%20an');
    assert.equal(search.status, 200);
    assert.ok(search.json.data.length >= 1);
    assert.match(search.json.data[0].title, /Quản lý dự án/i);

    const detail = await request(`/api/books/${search.json.data[0].id}`);
    assert.equal(detail.status, 200);
    assert.ok(Array.isArray(detail.json.data.copies));
  });

  it('M3 & M5: runs full borrow -> approve -> handover -> renew -> return lifecycle', async () => {
    const beforeBook = await request('/api/books/1');
    const initialAvailable = beforeBook.json.data.available_copies;

    const borrow = await request('/api/borrows', {
      method: 'POST',
      token: readerToken,
      body: { pickup_date: '2026-12-16', book_ids: [1], note: 'Cần tài liệu ôn thi' },
    });
    assert.equal(borrow.status, 201);
    createdBorrowId = borrow.json.data.id;

    const approve = await request(`/api/admin/borrows/${createdBorrowId}/approve`, {
      method: 'PUT',
      token: librarianToken,
    });
    assert.equal(approve.status, 200);

    const afterApprove = await request('/api/books/1');
    assert.equal(afterApprove.json.data.available_copies, initialAvailable - 1);

    const handover = await request(`/api/admin/borrows/${createdBorrowId}/handover`, {
      method: 'PUT',
      token: librarianToken,
    });
    assert.equal(handover.status, 200);
    assert.ok(handover.json.due_date);

    const renew = await request(`/api/borrows/${createdBorrowId}/renew`, {
      method: 'PUT',
      token: readerToken,
    });
    assert.equal(renew.status, 200);

    const ret = await request(`/api/admin/borrows/${createdBorrowId}/return`, {
      method: 'PUT',
      token: librarianToken,
    });
    assert.equal(ret.status, 200);

    const afterReturn = await request('/api/books/1');
    assert.equal(afterReturn.json.data.available_copies, initialAvailable);
  });

  it('M5: manages categories and changes copy count', async () => {
    const auth = { token: librarianToken };
    const body = { code: 'TEST', name: 'Danh mục test' };
    assert.equal((await request('/api/categories', { method: 'POST', token: readerToken, body })).status, 403);
    const created = await request('/api/categories', { method: 'POST', body, ...auth });
    assert.equal(created.status, 201);
    assert.equal((await request('/api/categories', { method: 'POST', body, ...auth })).status, 409);
    const path = `/api/categories/${created.json.data.id}`;
    assert.equal((await request(path, { method: 'PUT', body: { ...body, name: 'Đổi tên' }, ...auth })).status, 200);
    assert.equal((await request(path, { method: 'DELETE', ...auth })).status, 200);
    assert.equal((await request('/api/categories/1', { method: 'DELETE', ...auth })).status, 409);

    const { total_copies: total } = (await request('/api/books/2')).json.data;
    const up = await request('/api/books/2', { method: 'PUT', body: { total_copies: total + 2 }, ...auth });
    assert.equal(up.json.data.total_copies, total + 2);
    assert.equal(up.json.data.available_copies, total + 2);
    const down = await request('/api/books/2', { method: 'PUT', body: { total_copies: 1 }, ...auth });
    assert.equal(down.json.data.available_copies, 1);
    assert.equal((await request('/api/books/2', { method: 'PUT', body: { total_copies: 0 }, ...auth })).status, 400);

    // đang có 1 bản được giữ thì không giảm xuống dưới số đó
    await request('/api/books/2', { method: 'PUT', body: { total_copies: 2 }, ...auth });
    for (let i = 0; i < 2; i += 1) {
      const slip = await request('/api/borrows', { method: 'POST', token: readerToken, body: { pickup_date: '2026-12-16', book_ids: [2] } });
      await request(`/api/admin/borrows/${slip.json.data.id}/approve`, { method: 'PUT', ...auth });
    }
    assert.equal((await request('/api/books/2', { method: 'PUT', body: { total_copies: 1 }, ...auth })).status, 409);
    assert.equal((await request('/api/books/2')).json.data.total_copies, 2);
  });

  it('M4: answers rules, searches real books, and persists chat history', async () => {
    const sessionId = 'test-session-01';
    const rulesRes = await request('/api/chatbot/ask', {
      method: 'POST',
      token: readerToken,
      body: { session_id: sessionId, message: 'Giờ mở cửa thư viện là mấy giờ?' },
    });
    assert.equal(rulesRes.status, 200);
    assert.match(rulesRes.json.data.reply, /07:30/);

    const bookRes = await request('/api/chatbot/ask', {
      method: 'POST',
      token: readerToken,
      body: { session_id: sessionId, message: 'Tìm giúp mình sách về Chatbot AI' },
    });
    assert.equal(bookRes.status, 200);
    assert.ok(bookRes.json.data.suggested_books.length >= 1);

    const history = await request(`/api/chatbot/history?session_id=${sessionId}`);
    assert.equal(history.status, 200);
    assert.equal(history.json.data.length, 4);
  });
});
