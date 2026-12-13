import Loader from './Loader.jsx';
import Mascot from './Mascot.jsx';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Home from './Home.jsx';
import BookDetail from './BookDetail.jsx';
import Login from './Login.jsx';
import Register from './Register.jsx';
import Profile from './Profile.jsx';
import Cart from './Cart.jsx';
import MyBooks from './MyBooks.jsx';
import Admin from './Admin.jsx';
import Chat from './Chat.jsx';
import './style.css';

function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user')));
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('cart')) || []);
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';

  function saveCart(next) {
    localStorage.setItem('cart', JSON.stringify(next));
    setCart(next);
  }

  function onLogin({ token, user }) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    sessionStorage.removeItem('chat_session');
    setUser(user);
    navigate(from, { replace: true });
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    saveCart([]);
    sessionStorage.removeItem('chat_session');
  }

  // chặn ở frontend chỉ để điều hướng; quyền thật do backend kiểm tra
  const privatePage = (page) =>
    user ? page : <Navigate to="/login" replace state={{ from: location.pathname }} />;
  const guestPage = (page) => (user ? <Navigate to={from} replace /> : page);

  const isStaff = user?.role === 'librarian' || user?.role === 'admin';

  return (
    <>
      <header>
        <Link to="/" className="brand"><Mascot size={40} />Thư viện OPAC</Link>
        <nav>
          <Link to="/cart">Giỏ sách ({cart.length})</Link>
          {user && <Link to="/my-books">Sách của tôi</Link>}
          {isStaff && <Link to="/admin">Quản trị</Link>}
        </nav>
        {user ? (
          <span>
            <Link to="/profile">{user.full_name}</Link> <button className="ghost" onClick={logout}>Đăng xuất</button>
          </span>
        ) : (
          <span><Link to="/login">Đăng nhập</Link> · <Link to="/register">Đăng ký</Link></span>
        )}
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/books/:id" element={<BookDetail cart={cart} saveCart={saveCart} />} />
          <Route path="/login" element={guestPage(<Login onLogin={onLogin} />)} />
          <Route path="/register" element={guestPage(<Register onLogin={onLogin} />)} />
          <Route path="/profile" element={privatePage(<Profile />)} />
          <Route path="/cart" element={<Cart user={user} cart={cart} saveCart={saveCart} />} />
          <Route path="/my-books" element={privatePage(<MyBooks />)} />
          <Route path="/admin" element={privatePage(isStaff ? <Admin /> : <p role="alert" className="error">Bạn không có quyền truy cập trang này.</p>)} />
          <Route path="*" element={<p>Không tìm thấy trang.</p>} />
        </Routes>
      </main>
      {/* key: đổi tài khoản thì xóa khung chat */}
      <Chat key={user?.id || 'guest'} />
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <Loader />
    <App />
  </BrowserRouter>
);
