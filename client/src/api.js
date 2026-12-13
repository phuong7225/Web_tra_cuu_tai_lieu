const BASE = import.meta.env.VITE_API_URL || `http://${location.hostname}:5000/api`; // hostname: mở từ điện thoại qua Wi-Fi vẫn gọi đúng máy tính

export async function api(path, { body, ...options } = {}) {
  const token = localStorage.getItem('token');
  const res = await fetch(BASE + path, {
    ...options,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  }).catch(() => {
    throw new Error('Không kết nối được máy chủ. Kiểm tra backend đã chạy chưa.');
  });
  const data = await res.json().catch(() => ({}));
  // token hết hạn hoặc không hợp lệ: đăng xuất rồi về trang đăng nhập
  if (res.status === 401 && token && path !== '/auth/login') {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    location.assign('/login');
  }
  if (!res.ok) throw new Error(data.error || `Lỗi ${res.status}`);
  return data;
}
