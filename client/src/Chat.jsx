import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from './api.js';

const SAMPLES = ['Thư viện mở cửa lúc mấy giờ?', 'Được mượn tối đa bao nhiêu cuốn?', 'Tìm sách về quản lý dự án'];

export default function Chat() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef(null);

  // tải lại cuộc chat sau khi F5; lịch sử chỉ có chữ, không kèm thẻ sách
  useEffect(() => {
    const id = sessionStorage.getItem('chat_session');
    if (!id) return;
    api(`/chatbot/history?session_id=${encodeURIComponent(id)}`)
      .then((r) => setMessages(r.data.map((m) => ({ from: m.sender, text: m.message }))))
      .catch(() => {});
  }, []);

  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [messages, open]);

  async function send(message) {
    if (!message.trim() || busy) return;
    setBusy(true);
    setText('');
    setMessages((list) => [...list, { from: 'user', text: message.trim() }]);
    try {
      const { data } = await api('/chatbot/ask', {
        method: 'POST',
        body: { message, session_id: sessionStorage.getItem('chat_session') || undefined },
      });
      sessionStorage.setItem('chat_session', data.session_id);
      // chế độ cục bộ liệt kê sách trong chữ, trùng với thẻ: chỉ giữ dòng mở đầu
      const reply = data.mode === 'local-db' && data.suggested_books.length ? data.reply.split('\n')[0] : data.reply;
      setMessages((list) => [...list, { from: 'bot', text: reply, books: data.suggested_books }]);
    } catch (e) {
      setMessages((list) => [...list, { from: 'bot', text: e.message, error: true }]);
    }
    setBusy(false);
  }

  if (!open) {
    return <button className="chat-toggle" aria-label="Mở trợ lý thư viện" onClick={() => setOpen(true)}>💬</button>;
  }

  return (
    <section className="chat" aria-label="Trợ lý thư viện" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <div className="chat-head">
        <strong>Trợ lý thư viện</strong>
        <button aria-label="Đóng" onClick={() => setOpen(false)}>✕</button>
      </div>
      <div className="chat-log" role="log" aria-live="polite">
        {messages.length === 0 && SAMPLES.map((s) => <button key={s} className="sample" onClick={() => send(s)}>{s}</button>)}
        {messages.map((m, i) => (
          <div key={i} className={`bubble ${m.from}${m.error ? ' error' : ''}`}>
            {m.text}
            {m.books?.map((b) => (
              <Link key={b.id} to={`/books/${b.id}`} className="chat-book" onClick={() => window.innerWidth <= 640 && setOpen(false)}>
                <strong>{b.title}</strong>
                <small>Kệ {b.shelf_location} · {b.available_copies > 0 ? `Còn ${b.available_copies}` : 'Hết sách'}</small>
              </Link>
            ))}
          </div>
        ))}
        {busy && <small>Đang trả lời...</small>}
        <div ref={end} />
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input autoFocus value={text} onChange={(e) => setText(e.target.value)} maxLength={500} aria-label="Câu hỏi" placeholder="Nhập câu hỏi..." />
        <button disabled={busy || !text.trim()}>Gửi</button>
      </form>
    </section>
  );
}
