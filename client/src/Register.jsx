import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api.js';

export default function Register({ onLogin }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    const { confirm, ...body } = Object.fromEntries(new FormData(e.target));
    if (body.password !== confirm) return setError('Mật khẩu nhập lại không khớp.');
    setBusy(true);
    setError('');
    try {
      onLogin(await api('/auth/register', { method: 'POST', body }));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="login" onSubmit={submit}>
      <h1>Đăng ký</h1>
      <label>MSSV<input name="student_code" required /></label>
      <label>Họ và tên<input name="full_name" autoComplete="name" required /></label>
      <label>Email<input name="email" type="email" autoComplete="email" required /></label>
      <label>Số điện thoại (không bắt buộc)<input name="phone" type="tel" autoComplete="tel" /></label>
      <label>Mật khẩu<input name="password" type="password" minLength={6} autoComplete="new-password" required /></label>
      <label>Nhập lại mật khẩu<input name="confirm" type="password" autoComplete="new-password" required /></label>
      {error && <p role="alert" className="error">{error}</p>}
      <button disabled={busy}>{busy ? 'Đang đăng ký...' : 'Đăng ký'}</button>
      <p>Đã có tài khoản? <Link to="/login">Đăng nhập</Link></p>
    </form>
  );
}
