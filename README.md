# Website Tra Cứu Tài Liệu (OPAC) & Đặt Mượn Tích Hợp Chatbot AI

Dự án môn **Quản lý dự án CNTT** (17/11/2026 – 14/01/2027, 08 Sprint).

## Cấu trúc thư mục
- `ke_hoach_phan_cong_nhom.txt`: Kế hoạch 8 Sprint, phân công công việc từng thành viên (TV1–TV5).
- `database/`: Lược đồ SQL chuẩn MySQL (`mysql_schema.sql`) và dữ liệu sách mẫu (`seed_data.sql`).
- `server/`: Mã nguồn Backend API (Node.js + Express, hỗ trợ **MySQL trên Laragon** mặc định hoặc SQLite, tích hợp Gemini API Function Calling).
- `client/`: Giao diện Web (React + Vite): tra cứu OPAC, đặt mượn, chatbot, trang quản trị.
- `docs/`: Tài liệu API (`API_ENDPOINTS.md`) phục vụ tích hợp Frontend và kiểm thử Postman.

## Chạy Backend API với Laragon (MySQL)
1. Mở **Laragon** → bấm **Start All** (đảm bảo MySQL đang chạy ở cổng `3306`, user `root`, mật khẩu rỗng).
2. Chạy Backend:
```powershell
cd server
npm install
copy .env.example .env
npm test
npm start
```
- Server chạy tại `http://localhost:5000` (kiểm tra nhanh tại `http://localhost:5000/api/health`).
- Khi khởi động với `DB_CLIENT=mysql`, server tự động tạo CSDL `opac_library_db`, tạo 7 bảng và nạp 15 đầu sách + 3 tài khoản mẫu.
- Nếu muốn bật Chatbot AI dùng Gemini thật, điền `GEMINI_API_KEY` vào `server/.env`.

## Chạy Frontend
Cần Backend đang chạy. Mở terminal thứ hai:
```powershell
cd client
npm install
npm run dev
```
- Mở `http://localhost:5173`.
- Backend ở địa chỉ khác thì đặt biến `VITE_API_URL` (mặc định `http://localhost:5000/api`).

## Không có Laragon/MySQL
Chạy Backend bằng SQLite:
```powershell
cd server
$env:DB_CLIENT='sqlite'
npm start
```

## Quy tắc nhánh Git của nhóm
- `main`: Nhánh gốc ổn định
- `production`: Nhánh triển khai bản Demo
- `dev`: Nhánh tích hợp chung của nhóm
- `feature/<ten-thanh-vien>-<tinh-nang>`: Nhánh phát triển cá nhân
