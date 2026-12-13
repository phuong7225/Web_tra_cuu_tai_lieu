-- ============================================================================
-- CƠ SỞ DỮ LIỆU HỆ THỐNG TRA CỨU TÀI LIỆU (OPAC) & ĐẶT MƯỢN TÍCH HỢP CHATBOT AI
-- Chuẩn MySQL 8.0+ (tương thích Laragon / XAMPP)
-- Thiết kế bởi: TV2 - Nguyễn Anh Phương (Tech Lead / Backend)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS opac_library_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE opac_library_db;

-- 1. Bảng người dùng (Bạn đọc, Thủ thư, Admin)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_code VARCHAR(30) UNIQUE NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(120) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NULL,
  role ENUM('reader', 'librarian', 'admin') NOT NULL DEFAULT 'reader',
  status ENUM('active', 'locked') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Bảng danh mục / chuyên ngành tài liệu
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(20) UNIQUE NOT NULL,
  name VARCHAR(120) NOT NULL,
  description TEXT NULL
);

-- 3. Bảng đầu sách (Thông tin biên mục OPAC)
CREATE TABLE IF NOT EXISTS books (
  id INT AUTO_INCREMENT PRIMARY KEY,
  isbn VARCHAR(30) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(180) NOT NULL,
  publisher VARCHAR(150) NOT NULL,
  publish_year INT NOT NULL,
  category_id INT NOT NULL,
  shelf_location VARCHAR(50) NOT NULL,
  description TEXT NULL,
  cover_url VARCHAR(500) NULL,
  total_copies INT NOT NULL DEFAULT 1,
  available_copies INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_books_category FOREIGN KEY (category_id) REFERENCES categories(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 4. Bảng bản sao vật lý (Quản lý từng cuốn qua mã vạch)
CREATE TABLE IF NOT EXISTS book_copies (
  id INT AUTO_INCREMENT PRIMARY KEY,
  book_id INT NOT NULL,
  barcode VARCHAR(50) UNIQUE NOT NULL,
  status ENUM('available', 'reserved', 'borrowed', 'damaged') NOT NULL DEFAULT 'available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_copies_book FOREIGN KEY (book_id) REFERENCES books(id)
    ON UPDATE CASCADE ON DELETE CASCADE
);

-- 5. Bảng phiếu đặt mượn / lưu thông
CREATE TABLE IF NOT EXISTS borrow_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  pickup_date DATE NOT NULL,
  due_date DATE NULL,
  return_date DATE NULL,
  status ENUM('pending', 'approved', 'borrowed', 'returned', 'rejected', 'cancelled', 'expired') NOT NULL DEFAULT 'pending',
  renew_count INT NOT NULL DEFAULT 0,
  note VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_borrows_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

-- 6. Bảng chi tiết sách trong mỗi phiếu mượn
CREATE TABLE IF NOT EXISTS borrow_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  borrow_request_id INT NOT NULL,
  book_id INT NOT NULL,
  book_copy_id INT NULL,
  CONSTRAINT fk_items_request FOREIGN KEY (borrow_request_id) REFERENCES borrow_requests(id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_items_book FOREIGN KEY (book_id) REFERENCES books(id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_items_copy FOREIGN KEY (book_copy_id) REFERENCES book_copies(id)
    ON UPDATE CASCADE ON DELETE SET NULL
);

-- 7. Bảng lịch sử hội thoại Chatbot AI
CREATE TABLE IF NOT EXISTS chat_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  session_id VARCHAR(100) NOT NULL,
  sender ENUM('user', 'bot') NOT NULL,
  message TEXT NOT NULL,
  suggested_book_ids JSON NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_chat_user FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE ON DELETE SET NULL
);

