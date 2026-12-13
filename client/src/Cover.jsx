// bìa tự vẽ cho sách chưa có ảnh: màu và hoa văn theo danh mục
const ART = {
  CNPM: ['#1d3a8a', 'M10 20h30v22H10zM60 56h30v22H60zM25 42v25h35'],
  CSDL: ['#0f5e59', 'M25 25c0-12 50-12 50 0s-50 12-50 0v45c0 12 50 12 50 0V25M25 48c0 12 50 12 50 0'],
  'AI-ML': ['#4c2a85', 'M20 25 50 50 20 75M80 25 50 50 80 75M20 25v50M80 25v50M20 25h60M20 75h60'],
  WEB: ['#9a3412', 'M32 28 10 50l22 22M68 28l22 22-22 22M58 18 42 82'],
  MMT: ['#14532d', 'M50 12 85 26v24c0 22-18 34-35 40-17-6-35-18-35-40V26zM36 50l10 10 20-22'],
  KTPM: ['#831843', 'M12 85V60h20v25M40 85V40h20v45M68 85V18h20v67'],
};

export default function Cover({ book }) {
  if (book.cover_url) return <img className="cover" src={book.cover_url} alt={`Bìa sách ${book.title}`} />;
  const [color, path] = ART[book.category_code] || ['#334155', 'M20 20h60v60H20zM20 20l60 60'];
  return (
    <div className="cover art" style={{ '--cloth': color }} role="img" aria-label={`Bìa sách ${book.title}`}>
      <span className="art-title">{book.title}</span>
      <svg viewBox="0 0 100 100" aria-hidden="true" style={{ rotate: `${(book.id % 3) * 4 - 4}deg` }}><path d={path} /></svg>
      <span className="art-author">{book.author}</span>
    </div>
  );
}

export function Stock({ book }) {
  return book.available_copies > 0 ? (
    <span className="tag ok">Còn {book.available_copies}</span>
  ) : (
    <span className="tag out">Hết sách</span>
  );
}
