import { useEffect, useState } from 'react';
import { api } from './api.js';

const ROLES = { reader: 'Bạn đọc', librarian: 'Thủ thư', admin: 'Quản trị viên' };

export default function Profile() {
  const [user, setUser] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api('/auth/me').then((r) => setUser(r.user)).catch((e) => setError(e.message));
  }, []);

  async function changePassword(e) {
    e.preventDefault();
    const form = e.target;
    const { confirm, ...body } = Object.fromEntries(new FormData(form));
    if (body.new_password !== confirm) return setMessage({ error: true, text: 'Mật khẩu mới nhập lại không khớp.' });
    setBusy(true);
    setMessage(null);
    try {
      const r = await api('/auth/change-password', { method: 'PUT', body });
      form.reset();
      setMessage({ text: r.message });
    } catch (err) {
      setMessage({ error: true, text: err.message });
    }
    setBusy(false);
  }

  if (error) return <p role="alert" className="error">{error}</p>;
  if (!user) return <p>Đang tải...</p>;

  return (
    <>
      <h1>Thẻ bạn đọc</h1>
      <dl>
        {[
          ['Họ và tên', user.full_name],
          ['MSSV', user.student_code],
          ['Email', user.email],
          ['Số điện thoại', user.phone || '—'],
          ['Vai trò', ROLES[user.role] || user.role],
          ['Trạng thái', user.status === 'active' ? 'Đang hoạt động' : 'Đã khóa'],
        ].map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
      <form className="login" onSubmit={changePassword}>
        <h2>Đổi mật khẩu</h2>
        <label>Mật khẩu hiện tại<input name="current_password" type="password" autoComplete="current-password" required /></label>
        <label>Mật khẩu mới<input name="new_password" type="password" minLength={6} autoComplete="new-password" required /></label>
        <label>Nhập lại mật khẩu mới<input name="confirm" type="password" autoComplete="new-password" required /></label>
        {message && <p role="status" className={message.error ? 'error' : 'success'}>{message.text}</p>}
        <button disabled={busy}>Đổi mật khẩu</button>
      </form>
    </>
  );
}
