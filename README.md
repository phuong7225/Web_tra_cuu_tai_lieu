# Website Tra Cứu Tài Liệu (OPAC) & Đặt Mượn Tích Hợp Chatbot AI

Dự án môn **Quản lý dự án CNTT** (17/11/2026 – 14/01/2027, 08 Sprint).

## Cấu trúc thư mục
- `ke_hoach_phan_cong_nhom.txt`: Kế hoạch 8 Sprint, phân công công việc từng thành viên (TV1–TV5).
- `database/`: Lược đồ SQL chuẩn MySQL (`mysql_schema.sql`) và dữ liệu sách mẫu (`seed_data.sql`).
- `server/`: Mã nguồn Backend API (Node.js + Express + SQLite tích hợp sẵn, hỗ trợ Gemini API Function Calling).
- `docs/`: Tài liệu API (`API_ENDPOINTS.md`) phục vụ tích hợp Frontend và kiểm thử Postman.

## Chạy thử Backend API trên máy
```powershell
cd server
npm install
npm test
npm start
```
Server chạy tại `http://localhost:5000` (kiểm tra nhanh tại `http://localhost:5000/api/health`).
Nếu muốn bật Chatbot AI dùng Gemini thật, tạo file `server/.env` từ `server/.env.example` và điền `GEMINI_API_KEY`.

## Quy tắc nhánh Git của nhóm
- `main`: Nhánh gốc ổn định
- `production`: Nhánh triển khai bản Demo
- `dev`: Nhánh tích hợp chung của nhóm
- `feature/<ten-thanh-vien>-<tinh-nang>`: Nhánh phát triển cá nhân

