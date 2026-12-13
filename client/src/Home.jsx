import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from './api.js';
import Cover, { Stock } from './Cover.jsx';
import Mascot from './Mascot.jsx';

export default function Home() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const page = Number(params.get('page')) || 1;
  const query = params.toString();
  const [result, setResult] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/categories').then((r) => setCategories(r.data)).catch((e) => setError(e.message));
  }, []);

  useEffect(() => {
    let stale = false;
    setResult(null);
    setError('');
    api(`/books?limit=12&${query}`)
      .then((r) => !stale && setResult(r))
      .catch((e) => !stale && setError(e.message));
    return () => { stale = true; };
  }, [query]);

  // bộ lọc nằm trên URL; đổi bộ lọc thì quay về trang 1
  function setFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    if (name !== 'page') next.delete('page');
    setParams(next);
  }

  function search(e) {
    e.preventDefault();
    setFilter('q', new FormData(e.target).get('q').trim());
  }

  function filterYear(e) {
    e.preventDefault();
    setFilter('year', new FormData(e.target).get('year'));
  }

  const books = result?.data;
  const pages = result?.pagination.total_pages;
  const filtered = ['q', 'category_id', 'year', 'available_only'].some((k) => params.has(k));

  return (
    <>
      <section className="hero">
        <Mascot size={96} />
        <h1 aria-label="Tra cứu tài liệu thư viện">
          {'Tra cứu tài liệu thư viện'.split(' ').map((word, i) => <span key={i} aria-hidden="true" style={{ '--i': i }}>{word} </span>)}
        </h1>
        <form onSubmit={search} role="search">
          <input key={q} name="q" defaultValue={q} aria-label="Từ khóa" placeholder="Tên sách, tác giả, ISBN, nhà xuất bản..." />
          <button>Tìm</button>
        </form>
        <div className="shelf" aria-hidden="true">
          {[62, 80, 54, 72, 90, 66, 76, 58, 84, 68, 52, 78].map((height, i) => <i key={i} style={{ height, '--i': i }} />)}
        </div>
      </section>
      <div className="results">
        <aside aria-label="Bộ lọc">
          <label>Danh mục
            <select value={params.get('category_id') || ''} onChange={(e) => setFilter('category_id', e.target.value)}>
              <option value="">Tất cả</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <form onSubmit={filterYear}>
            <label>Năm xuất bản
              <input key={params.get('year')} name="year" type="number" min="1900" max="2100" defaultValue={params.get('year') || ''} placeholder="Nhập rồi Enter" />
            </label>
          </form>
          <label className="check">
            <input type="checkbox" checked={params.has('available_only')} onChange={(e) => setFilter('available_only', e.target.checked ? 'true' : '')} />
            Chỉ sách còn
          </label>
          {filtered && <button type="button" className="ghost" onClick={() => setParams({})}>Xóa bộ lọc</button>}
        </aside>
        <div>
      <h2>{filtered ? `${q ? `Kết quả cho “${q}”` : 'Kết quả lọc'}${result ? ` (${result.pagination.total})` : ''}` : 'Sách mới nhập'}</h2>
      {error && <p role="alert" className="error">{error}</p>}
      {!error && !books && <p>Đang tải...</p>}
      {books?.length === 0 && <p>Không tìm thấy tài liệu nào.</p>}
      <div className="grid">
        {books?.map((book, i) => (
          <Link key={book.id} to={`/books/${book.id}`} className="card book" style={{ '--i': i }}>
            <Cover book={book} />
            <strong>{book.title}</strong>
            <small>{book.author}</small>
            <Stock book={book} />
          </Link>
        ))}
      </div>
      {pages > 1 && (
        <nav className="pager" aria-label="Phân trang">
          <button disabled={page <= 1} onClick={() => setFilter('page', String(page - 1))}>Trước</button>
          <span>Trang {page} / {pages}</span>
          <button disabled={page >= pages} onClick={() => setFilter('page', String(page + 1))}>Sau</button>
        </nav>
      )}
        </div>
      </div>
    </>
  );
}
