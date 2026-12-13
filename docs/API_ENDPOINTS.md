# Tài liệu API Backend (Dành cho Frontend TV1 & QA Postman TV3)

Base URL mặc định: `http://localhost:5000/api`

## Tài khoản mẫu có sẵn (Mật khẩu chung: `123456`)
- Admin: `admin@library.edu.vn`
- Thủ thư (`librarian`): `thuthu@library.edu.vn`
- Sinh viên (`reader`): `sinhvien@library.edu.vn`

## 1. M1 – Xác thực (`/api/auth`)
- `POST /api/auth/register` — `{ student_code, full_name, email, password, phone? }`
- `POST /api/auth/login` — `{ email, password }` -> trả về `{ token, user }`
- `GET /api/auth/me` — Header `Authorization: Bearer <token>`
- `PUT /api/auth/change-password` — Header token, `{ current_password, new_password }`

## 2. M2 – Tra cứu OPAC (`/api/categories`, `/api/books`)
- `GET /api/categories`
- `GET /api/books?q=&category_id=&year=&available_only=true&page=1&limit=10`
- `GET /api/books/:id`

## 3. M3 – Đặt mượn của bạn đọc (`/api/borrows`) *(Cần Bearer token)*
- `POST /api/borrows` — `{ pickup_date: "2026-12-16", book_ids: [1, 2], note? }`
- `GET /api/borrows/my`
- `PUT /api/borrows/:id/cancel`
- `PUT /api/borrows/:id/renew`

## 4. M4 – Chatbot AI (`/api/chatbot`)
- `POST /api/chatbot/ask` — `{ message, session_id? }` (có thể kèm token để hỏi sách đang mượn)
- `GET /api/chatbot/history?session_id=...`

## 5. M5 – Quản trị Thủ thư/Admin (`/api/books`, `/api/admin/...`) *(Role: `librarian` hoặc `admin`)*
- `POST /api/books`, `PUT /api/books/:id` (nhận thêm `total_copies` để đổi số bản), `DELETE /api/books/:id`
- `POST /api/categories`, `PUT /api/categories/:id` — `{ code, name, description }`
- `DELETE /api/categories/:id` (từ chối nếu danh mục còn sách)
- `GET /api/admin/borrows?status=pending`
- `PUT /api/admin/borrows/:id/approve`
- `PUT /api/admin/borrows/:id/reject`
- `PUT /api/admin/borrows/:id/handover`
- `PUT /api/admin/borrows/:id/return`
- `GET /api/admin/stats`
- `GET /api/admin/users`
- `PATCH /api/admin/users/:id/status` — `{ status: "active" | "locked" }`

