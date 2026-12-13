import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from './api.js';
import { STATUS, date } from './MyBooks.jsx';

const TABS = { stats: 'Tổng quan', borrows: 'Phiếu mượn', books: 'Sách', categories: 'Danh mục', users: 'Bạn đọc' };

// tải dữ liệu theo path, và gọi một thao tác ghi rồi tải lại
function useAdmin(path) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let stale = false;
    api(path)
      .then((r) => !stale && setResult(r))
      .catch((e) => !stale && setError(e.message));
    return () => { stale = true; };
  }, [path, version]);

  async function run(url, options) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      setMessage((await api(url, options)).message);
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    } finally {
      setVersion((v) => v + 1);
      setBusy(false);
    }
  }

  const status = (
    <>
      {message && <p role="status" className="success">{message}</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {!result && !error && <p>Đang tải...</p>}
    </>
  );
  return { result, run, busy, status };
}

function Stats() {
  const { result, status } = useAdmin('/admin/stats');
  if (!result) return status;
  const { summary, top_books } = result.data;
  const max = Math.max(1, ...top_books.map((b) => Number(b.borrow_count)));
  const cards = [
    ['Đầu sách', summary.total_titles],
    ['Bản còn / tổng', `${summary.available_copies} / ${summary.total_copies}`],
    ['Phiếu chờ duyệt', summary.pending_requests],
    ['Phiếu đang mượn', summary.active_borrows],
    ['Bạn đọc', summary.total_readers],
  ];
  return (
    <>
      <div className="grid">
        {cards.map(([label, value]) => (
          <div key={label} className="card"><small>{label}</small><strong className="big">{value}</strong></div>
        ))}
      </div>
      <h2>Top sách mượn nhiều</h2>
      <ul className="list">
        {top_books.map((b) => (
          <li key={b.id} className="bar-row">
            <span>{b.title}</span>
            <span className="bar"><i style={{ width: `${(b.borrow_count / max) * 100}%` }} /></span>
            <strong>{b.borrow_count}</strong>
          </li>
        ))}
      </ul>
    </>
  );
}

const ACTIONS = {
  pending: [['approve', 'Duyệt'], ['reject', 'Từ chối']],
  approved: [['handover', 'Đã giao sách']],
  borrowed: [['return', 'Đã nhận trả']],
};

function Borrows() {
  const [filter, setFilter] = useState('pending');
  const { result, run, busy, status } = useAdmin(`/admin/borrows${filter && `?status=${filter}`}`);
  return (
    <>
      <label>Trạng thái
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Tất cả</option>
          {Object.entries(STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </label>
      {status}
      {result?.data.length === 0 && <p>Không có phiếu nào.</p>}
      {result?.data.map((r) => (
        <section key={r.id} className="slip">
          <h2>Phiếu #{r.id} <span className="tag ok">{STATUS[r.status] || r.status}</span></h2>
          <p>{r.full_name} ({r.student_code}) · Hẹn nhận: {date(r.pickup_date)}{r.due_date && ` · Hạn trả: ${date(r.due_date)}`}</p>
          {r.note && <p><small>Ghi chú: {r.note}</small></p>}
          <ul>{r.items.map((i) => <li key={i.id}>{i.title} — kệ {i.shelf_location}{i.barcode && ` (${i.barcode})`}</li>)}</ul>
          <div className="actions">
            {ACTIONS[r.status]?.map(([action, label]) => (
              <button key={action} disabled={busy} onClick={() => window.confirm(`${label}: phiếu #${r.id}?`) && run(`/admin/borrows/${r.id}/${action}`, { method: 'PUT' })}>
                {label}
              </button>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

const FIELDS = [
  ['isbn', 'ISBN'],
  ['title', 'Tên sách'],
  ['author', 'Tác giả'],
  ['publisher', 'Nhà xuất bản'],
  ['publish_year', 'Năm xuất bản', 'number'],
  ['shelf_location', 'Vị trí kệ'],
];

function BookForm({ book, categories, busy, onSave, onCancel }) {
  function submit(e) {
    e.preventDefault();
    onSave(Object.fromEntries(new FormData(e.target)));
  }
  return (
    <form className="login" onSubmit={submit}>
      <h2>{book.id ? `Sửa: ${book.title}` : 'Thêm sách'}</h2>
      {FIELDS.map(([name, label, type]) => (
        <label key={name}>{label}
          <input name={name} type={type || 'text'} defaultValue={book[name]} required disabled={name === 'isbn' && !!book.id} />
        </label>
      ))}
      <label>Danh mục
        <select name="category_id" defaultValue={book.category_id || ''} required>
          <option value="" disabled>Chọn danh mục</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label>Số bản<input name="total_copies" type="number" min="1" max="1000" defaultValue={book.total_copies || 1} required /></label>
      <label>Link ảnh bìa<input name="cover_url" type="url" defaultValue={book.cover_url || ''} /></label>
      <label>Mô tả<textarea name="description" rows="3" defaultValue={book.description || ''} /></label>
      <button disabled={busy}>Lưu</button>
      <button type="button" className="ghost" onClick={onCancel}>Hủy</button>
    </form>
  );
}

function Books() {
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [categories, setCategories] = useState([]);
  const { result, run, busy, status } = useAdmin(`/books?limit=20&page=${page}&q=${encodeURIComponent(q)}`);
  useEffect(() => { api('/categories').then((r) => setCategories(r.data)).catch(() => {}); }, []);

  async function save(body) {
    const ok = await run(editing.id ? `/books/${editing.id}` : '/books', { method: editing.id ? 'PUT' : 'POST', body });
    if (ok) setEditing(null);
  }

  function search(e) {
    e.preventDefault();
    setQ(new FormData(e.target).get('q').trim());
    setPage(1);
  }

  const pages = result?.pagination.total_pages;
  if (editing) {
    return <>{status}<BookForm book={editing} categories={categories} busy={busy} onSave={save} onCancel={() => setEditing(null)} /></>;
  }
  return (
    <>
      <div className="actions">
        <form onSubmit={search} role="search" className="actions">
          <input name="q" defaultValue={q} aria-label="Tìm sách" placeholder="Tìm sách..." />
          <button>Tìm</button>
        </form>
        <button onClick={() => setEditing({})}>+ Thêm sách</button>
      </div>
      {status}
      <ul className="list">
        {result?.data.map((b) => (
          <li key={b.id}>
            <span>{b.title}<br /><small>{b.author} · kệ {b.shelf_location} · còn {b.available_copies}/{b.total_copies}</small></span>
            <span className="actions">
              <button className="ghost" onClick={() => setEditing(b)}>Sửa</button>
              <button className="ghost" disabled={busy} onClick={() => window.confirm(`Xóa "${b.title}"?`) && run(`/books/${b.id}`, { method: 'DELETE' })}>Xóa</button>
            </span>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <nav className="pager" aria-label="Phân trang">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</button>
          <span>Trang {page} / {pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)}>Sau</button>
        </nav>
      )}
    </>
  );
}

function Categories() {
  const [editing, setEditing] = useState(null);
  const { result, run, busy, status } = useAdmin('/categories');

  async function save(e) {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.target));
    const ok = await run(editing.id ? `/categories/${editing.id}` : '/categories', { method: editing.id ? 'PUT' : 'POST', body });
    if (ok) setEditing(null);
  }

  if (editing) {
    return (
      <>
        {status}
        <form className="login" onSubmit={save}>
          <h2>{editing.id ? `Sửa: ${editing.name}` : 'Thêm danh mục'}</h2>
          <label>Mã<input name="code" maxLength={20} defaultValue={editing.code} required /></label>
          <label>Tên danh mục<input name="name" maxLength={120} defaultValue={editing.name} required /></label>
          <label>Mô tả<textarea name="description" rows="3" defaultValue={editing.description || ''} /></label>
          <button disabled={busy}>Lưu</button>
          <button type="button" className="ghost" onClick={() => setEditing(null)}>Hủy</button>
        </form>
      </>
    );
  }
  return (
    <>
      <button onClick={() => setEditing({})}>+ Thêm danh mục</button>
      {status}
      <ul className="list">
        {result?.data.map((c) => (
          <li key={c.id}>
            <span>{c.name}<br /><small>{c.code}{c.description && ` · ${c.description}`}</small></span>
            <span className="actions">
              <button className="ghost" onClick={() => setEditing(c)}>Sửa</button>
              <button className="ghost" disabled={busy} onClick={() => window.confirm(`Xóa danh mục "${c.name}"?`) && run(`/categories/${c.id}`, { method: 'DELETE' })}>Xóa</button>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function Users() {
  const { result, run, busy, status } = useAdmin('/admin/users');
  return (
    <>
      {status}
      <ul className="list">
        {result?.data.filter((u) => u.role === 'reader').map((u) => {
          const locked = u.status === 'locked';
          return (
            <li key={u.id}>
              <span>{u.full_name} {locked && <span className="tag out">Đã khóa</span>}<br /><small>{u.student_code} · {u.email}</small></span>
              <button
                className="ghost"
                disabled={busy}
                onClick={() => window.confirm(`${locked ? 'Mở khóa' : 'Khóa'} tài khoản ${u.full_name}?`) && run(`/admin/users/${u.id}/status`, { method: 'PATCH', body: { status: locked ? 'active' : 'locked' } })}
              >
                {locked ? 'Mở khóa' : 'Khóa'}
              </button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

const PANELS = { stats: Stats, borrows: Borrows, books: Books, categories: Categories, users: Users };

export default function Admin() {
  const [params, setParams] = useSearchParams();
  const tab = TABS[params.get('tab')] ? params.get('tab') : 'stats';
  const Panel = PANELS[tab];
  return (
    <>
      <h1>Quản trị thư viện</h1>
      <div className="actions tabs">
        {Object.entries(TABS).map(([key, label]) => (
          <button key={key} aria-pressed={tab === key} onClick={() => setParams({ tab: key })}>{label}</button>
        ))}
      </div>
      <Panel />
    </>
  );
}
