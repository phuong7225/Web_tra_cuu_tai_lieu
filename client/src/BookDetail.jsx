import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from './api.js';
import Cover, { Stock } from './Cover.jsx';
import { MAX_BOOKS } from './Cart.jsx';

export default function BookDetail({ cart, saveCart }) {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stale = false;
    setBook(null);
    setError('');
    api(`/books/${encodeURIComponent(id)}`)
      .then((r) => !stale && setBook(r.data))
      .catch((e) => !stale && setError(e.message));
    return () => { stale = true; };
  }, [id]);

  if (error) return <p role="alert" className="error">{error}</p>;
  if (!book) return <p>Đang tải...</p>;

  const rows = [
    ['Tác giả', book.author],
    ['Nhà xuất bản', book.publisher],
    ['Năm xuất bản', book.publish_year],
    ['ISBN', book.isbn],
    ['Danh mục', book.category_name],
    ['Vị trí kệ', book.shelf_location],
    ['Số bản còn', `${book.available_copies} / ${book.total_copies}`],
  ];

  return (
    <article className="detail">
      <Cover book={book} />
      <div>
        <h1>{book.title}</h1>
        <Stock book={book} />
        <dl>
          {rows.map(([label, value]) => (
            <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
          ))}
        </dl>
        <p>{book.description}</p>
        {cart.some((b) => b.id === book.id) ? (
          <p role="status">Đã có trong giỏ. <Link to="/cart">Xem giỏ sách</Link></p>
        ) : (
          <>
            <button
              disabled={book.available_copies < 1 || cart.length >= MAX_BOOKS}
              onClick={() => saveCart([...cart, { id: book.id, title: book.title, author: book.author }])}
            >
              Đặt mượn
            </button>
            {cart.length >= MAX_BOOKS && <p>Giỏ đã đủ {MAX_BOOKS} cuốn.</p>}
          </>
        )}
      </div>
    </article>
  );
}
