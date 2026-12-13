import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from './api.js';

// shortcut: trùng mặc định MAX_BORROW_BOOKS của backend; khi có API trả quy định thì lấy từ đó
export const MAX_BOOKS = 5;

export const today = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD theo giờ máy

export default function Cart({ user, cart, saveCart }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(e) {
    e.preventDefault();
    const { pickup_date, note } = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    setError('');
    try {
      const r = await api('/borrows', { method: 'POST', body: { pickup_date, note, book_ids: cart.map((b) => b.id) } });
      saveCart([]);
      navigate('/my-books', { state: { message: r.message } });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  if (cart.length === 0) return <p>Giỏ sách đang trống. <Link to="/">Tra cứu sách</Link></p>;

  return (
    <>
      <h1>Giỏ sách ({cart.length}/{MAX_BOOKS})</h1>
      <ul className="list">
        {cart.map((b) => (
          <li key={b.id}>
            <span><Link to={`/books/${b.id}`}>{b.title}</Link><br /><small>{b.author}</small></span>
            <button className="ghost" aria-label={`Bỏ ${b.title}`} onClick={() => saveCart(cart.filter((x) => x.id !== b.id))}>Bỏ</button>
          </li>
        ))}
      </ul>
      {user ? (
        <form className="login" onSubmit={submit}>
          <label>Ngày hẹn đến nhận sách<input name="pickup_date" type="date" min={today()} required /></label>
          <label>Ghi chú (không bắt buộc)<input name="note" maxLength={200} /></label>
          {error && <p role="alert" className="error">{error}</p>}
          <button disabled={busy}>{busy ? 'Đang gửi...' : 'Gửi phiếu đặt mượn'}</button>
        </form>
      ) : (
        <p><Link to="/login" state={{ from: '/cart' }}>Đăng nhập</Link> để gửi phiếu đặt mượn.</p>
      )}
    </>
  );
}
