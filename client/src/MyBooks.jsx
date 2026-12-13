import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from './api.js';
import { today } from './Cart.jsx';

export const STATUS = {
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt',
  borrowed: 'Đang mượn',
  returned: 'Đã trả',
  cancelled: 'Đã hủy',
  rejected: 'Bị từ chối',
  expired: 'Hết hạn',
};
export const date = (value) => new Date(value).toLocaleDateString('vi-VN');

export default function MyBooks() {
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(useLocation().state?.message || '');
  const [busy, setBusy] = useState(false);

  const load = () => api('/borrows/my').then((r) => setRequests(r.data)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function act(id, action) {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      setMessage((await api(`/borrows/${id}/${action}`, { method: 'PUT' })).message);
    } catch (e) {
      setError(e.message);
    }
    await load();
    setBusy(false);
  }

  return (
    <>
      <h1>Sách của tôi</h1>
      {message && <p role="status" className="success">{message}</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {!requests && !error && <p>Đang tải...</p>}
      {requests?.length === 0 && <p>Bạn chưa có phiếu mượn nào. <Link to="/">Tra cứu sách</Link></p>}
      {requests?.map((r) => {
        const overdue = r.status === 'borrowed' && r.due_date && new Date(r.due_date).toLocaleDateString('sv-SE') < today();
        return (
          <section key={r.id} className="slip">
            <h2>Phiếu #{r.id} <span className="tag ok">{STATUS[r.status] || r.status}</span> {overdue && <span className="tag out">Quá hạn</span>}</h2>
            <p>
              Ngày hẹn nhận: {date(r.pickup_date)}
              {r.due_date && <> · Hạn trả: {date(r.due_date)}</>}
              {r.return_date && <> · Đã trả: {date(r.return_date)}</>}
            </p>
            <ul>
              {r.items.map((item) => (
                <li key={item.id}><Link to={`/books/${item.book_id}`}>{item.title}</Link> — kệ {item.shelf_location}</li>
              ))}
            </ul>
            {r.status === 'pending' && (
              <button disabled={busy} onClick={() => window.confirm(`Hủy phiếu #${r.id}?`) && act(r.id, 'cancel')}>Hủy phiếu</button>
            )}
            {r.status === 'borrowed' && !overdue && r.renew_count < 1 && (
              <button disabled={busy} onClick={() => act(r.id, 'renew')}>Gia hạn 7 ngày</button>
            )}
            {r.status === 'borrowed' && r.renew_count >= 1 && <small>Đã gia hạn 1 lần.</small>}
          </section>
        );
      })}
    </>
  );
}
