import { useEffect, useState } from 'react';
import Mascot from './Mascot.jsx';

// màn chào khi mới vào web; tắt bằng timer để vẫn biến mất khi người dùng tắt animation
export default function Loader() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setShow(false), 1800);
    return () => clearTimeout(timer);
  }, []);
  return show && (
    <div className="loader" role="status" aria-label="Đang mở thư viện">
      <Mascot size={160} />
    </div>
  );
}
