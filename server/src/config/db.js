const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const MYSQL_TABLES = [
  `CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    student_code VARCHAR(30) UNIQUE NOT NULL,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(120) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NULL,
    role ENUM('reader', 'librarian', 'admin') NOT NULL DEFAULT 'reader',
    status ENUM('active', 'locked') NOT NULL DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(120) NOT NULL,
    description TEXT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS books (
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
    CONSTRAINT fk_books_category FOREIGN KEY (category_id) REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT
  )`,
  `CREATE TABLE IF NOT EXISTS book_copies (
    id INT AUTO_INCREMENT PRIMARY KEY,
    book_id INT NOT NULL,
    barcode VARCHAR(50) UNIQUE NOT NULL,
    status ENUM('available', 'reserved', 'borrowed', 'damaged') NOT NULL DEFAULT 'available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_copies_book FOREIGN KEY (book_id) REFERENCES books(id) ON UPDATE CASCADE ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS borrow_requests (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    pickup_date DATE NOT NULL,
    due_date DATE NULL,
    return_date DATE NULL,
    status ENUM('pending', 'approved', 'borrowed', 'returned', 'rejected', 'cancelled', 'expired') NOT NULL DEFAULT 'pending',
    renew_count INT NOT NULL DEFAULT 0,
    note VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_borrows_user FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT
  )`,
  `CREATE TABLE IF NOT EXISTS borrow_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    borrow_request_id INT NOT NULL,
    book_id INT NOT NULL,
    book_copy_id INT NULL,
    CONSTRAINT fk_items_request FOREIGN KEY (borrow_request_id) REFERENCES borrow_requests(id) ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_items_book FOREIGN KEY (book_id) REFERENCES books(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_items_copy FOREIGN KEY (book_copy_id) REFERENCES book_copies(id) ON UPDATE CASCADE ON DELETE SET NULL
  )`,
  `CREATE TABLE IF NOT EXISTS chat_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    session_id VARCHAR(100) NOT NULL,
    sender ENUM('user', 'bot') NOT NULL,
    message TEXT NOT NULL,
    suggested_book_ids JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_chat_user FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
  )`,
];

const SQLITE_SCHEMA = `
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_code TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    phone TEXT,
    role TEXT NOT NULL DEFAULT 'reader' CHECK (role IN ('reader', 'librarian', 'admin')),
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'locked')),
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT
  );
  CREATE TABLE IF NOT EXISTS books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    isbn TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    author TEXT NOT NULL,
    publisher TEXT NOT NULL,
    publish_year INTEGER NOT NULL,
    category_id INTEGER NOT NULL,
    shelf_location TEXT NOT NULL,
    description TEXT,
    cover_url TEXT,
    total_copies INTEGER NOT NULL DEFAULT 1,
    available_copies INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (category_id) REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT
  );
  CREATE TABLE IF NOT EXISTS book_copies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_id INTEGER NOT NULL,
    barcode TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'borrowed', 'damaged')),
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (book_id) REFERENCES books(id) ON UPDATE CASCADE ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS borrow_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    pickup_date TEXT NOT NULL,
    due_date TEXT,
    return_date TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'borrowed', 'returned', 'rejected', 'cancelled', 'expired')),
    renew_count INTEGER NOT NULL DEFAULT 0,
    note TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT
  );
  CREATE TABLE IF NOT EXISTS borrow_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    borrow_request_id INTEGER NOT NULL,
    book_id INTEGER NOT NULL,
    book_copy_id INTEGER,
    FOREIGN KEY (borrow_request_id) REFERENCES borrow_requests(id) ON UPDATE CASCADE ON DELETE CASCADE,
    FOREIGN KEY (book_id) REFERENCES books(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    FOREIGN KEY (book_copy_id) REFERENCES book_copies(id) ON UPDATE CASCADE ON DELETE SET NULL
  );
  CREATE TABLE IF NOT EXISTS chat_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    session_id TEXT NOT NULL,
    sender TEXT NOT NULL CHECK (sender IN ('user', 'bot')),
    message TEXT NOT NULL,
    suggested_book_ids TEXT,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL
  );
`;

const SEED_CATEGORIES = [
  ['CNPM', 'Công nghệ phần mềm', 'Tài liệu kỹ nghệ phần mềm, UML, kiểm thử, quản lý dự án CNTT'],
  ['CSDL', 'Cơ sở dữ liệu', 'Hệ quản trị CSDL SQL, NoSQL, thiết kế ERD và tối ưu truy vấn'],
  ['AI-ML', 'Trí tuệ nhân tạo & Dữ liệu', 'Học máy, học sâu, xử lý ngôn ngữ tự nhiên và Chatbot AI'],
  ['WEB', 'Phát triển Web & API', 'Frontend, Backend, RESTful API, kiến trúc web hiện đại'],
  ['MMT', 'Mạng máy tính & An toàn thông tin', 'Mạng máy tính, bảo mật ứng dụng web, mật mã học'],
  ['KTPM', 'Kỹ năng & Kinh tế số', 'Khởi nghiệp công nghệ, quản trị sản phẩm và kỹ năng mềm'],
];

const SEED_BOOKS = [
  ['978-604-0-00101-1', 'Quản lý dự án công nghệ thông tin', 'Kathy Schwalbe', 'NXB Đại học Quốc gia', 2024, 1, 'A1-01', 'Giáo trình chuẩn về khởi tạo, WBS, đường găng PERT, quản lý chi phí và EVM.', 4],
  ['978-604-0-00102-8', 'Kỹ nghệ phần mềm (Software Engineering)', 'Ian Sommerville', 'NXB Giáo dục', 2023, 1, 'A1-02', 'Tổng quan quy trình phát triển phần mềm, SRS, thiết kế kiến trúc và kiểm thử.', 3],
  ['978-604-0-00103-5', 'Phân tích và thiết kế hướng đối tượng với UML', 'Nguyễn Văn Vỵ', 'NXB Khoa học Kỹ thuật', 2023, 1, 'A1-03', 'Hướng dẫn vẽ Use Case, Activity, Sequence và Class Diagram trong dự án thực tế.', 3],
  ['978-604-0-00104-2', 'Kiểm thử phần mềm thực chiến', 'Trần Thị Minh', 'NXB Thông tin & Truyền thông', 2024, 1, 'A1-04', 'Kỹ thuật viết Test Case, kiểm thử hộp đen, hộp trắng và tự động hóa API với Postman.', 2],
  ['978-604-0-00201-8', 'Hệ quản trị cơ sở dữ liệu MySQL', 'Lê Minh Hoàng', 'NXB Bách Khoa', 2024, 2, 'B2-01', 'Thiết kế lược đồ quan hệ chuẩn 3NF, chỉ mục, transaction và tối ưu SQL.', 5],
  ['978-604-0-00202-5', 'Database System Concepts', 'Abraham Silberschatz', 'McGraw-Hill', 2022, 2, 'B2-02', 'Giáo trình nền tảng về mô hình dữ liệu quan hệ, đại số quan hệ và xử lý giao dịch.', 2],
  ['978-604-0-00301-5', 'Nhập môn Trí tuệ nhân tạo và Học máy', 'Phạm Thế Bảo', 'NXB Đại học Quốc gia', 2024, 3, 'C1-01', 'Kiến thức cốt lõi về tìm kiếm, học có giám sát, mạng nơ-ron và ứng dụng thực tiễn.', 4],
  ['978-604-0-00302-2', 'Xây dựng Chatbot và Ứng dụng LLM', 'Nguyễn Thanh Tùng', 'NXB Thanh Niên', 2025, 3, 'C1-02', 'Hướng dẫn Prompt Engineering, Function Calling và RAG kết nối cơ sở dữ liệu.', 3],
  ['978-604-0-00303-9', 'Xử lý ngôn ngữ tự nhiên tiếng Việt', 'Đinh Điền', 'NXB Đại học Quốc gia', 2023, 3, 'C1-03', 'Tách từ, phân tích cú pháp và mô hình ngôn ngữ cho văn bản tiếng Việt.', 1],
  ['978-604-0-00401-2', 'Phát triển Web hiện đại với React và Node.js', 'Vũ Đức Trọng', 'NXB Thông tin & Truyền thông', 2025, 4, 'D1-01', 'Xây dựng Single Page Application, REST API Express và xác thực JWT.', 4],
  ['978-604-0-00402-9', 'Thiết kế RESTful API chuẩn mực', 'Leonard Richardson', "O'Reilly Media", 2023, 4, 'D1-02', 'Nguyên tắc thiết kế tài nguyên, mã trạng thái HTTP, phân trang và tài liệu OpenAPI.', 3],
  ['978-604-0-00403-6', 'Thiết kế giao diện UI/UX với Figma', 'Hoàng Anh Tuấn', 'NXB Mỹ thuật', 2024, 4, 'D1-03', 'Quy trình từ Wireframe, Design System đến Prototype tương tác trên Figma.', 3],
  ['978-604-0-00501-9', 'An toàn và bảo mật ứng dụng Web', 'Nguyễn Hoàng Dũng', 'NXB Bách Khoa', 2024, 5, 'E1-01', 'Phòng chống OWASP Top 10, SQL Injection, XSS, CSRF và bảo mật JWT.', 3],
  ['978-604-0-00502-6', 'Mạng máy tính căn bản và nâng cao', 'Andrew S. Tanenbaum', 'Pearson', 2022, 5, 'E1-02', 'Mô hình TCP/IP, HTTP/HTTPS, DNS và phân tích gói tin mạng.', 2],
  ['978-604-0-00601-6', 'Agile & Scrum trong doanh nghiệp phần mềm', 'Ken Schwaber', 'NXB Lao Động', 2023, 6, 'F1-01', 'Cách tổ chức Sprint, Product Backlog, Daily Standup và đánh giá Sprint Review.', 4],
];

function createSqliteAdapter(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const rawDb = new DatabaseSync(dbPath);
  rawDb.exec(SQLITE_SCHEMA);

  // file SQLite cũ chưa cho phép 'expired': CHECK không ALTER được nên tạo lại bảng
  const { sql } = rawDb.prepare("SELECT sql FROM sqlite_master WHERE name = 'borrow_requests'").get();
  if (!sql.includes("'expired'")) {
    rawDb.exec(`PRAGMA foreign_keys = OFF;
      BEGIN;
      ${sql.replace('borrow_requests', 'borrow_requests_new').replace("'cancelled'", "'cancelled', 'expired'")};
      INSERT INTO borrow_requests_new SELECT * FROM borrow_requests;
      DROP TABLE borrow_requests;
      ALTER TABLE borrow_requests_new RENAME TO borrow_requests;
      COMMIT;
      PRAGMA foreign_keys = ON;`);
  }

  const makeRunner = () => ({
    async queryOne(sql, params = []) {
      return rawDb.prepare(sql).get(...params) || null;
    },
    async queryAll(sql, params = []) {
      return rawDb.prepare(sql).all(...params);
    },
    async execute(sql, params = []) {
      const info = rawDb.prepare(sql).run(...params);
      return {
        insertId: info.lastInsertRowid !== undefined ? Number(info.lastInsertRowid) : 0,
        affectedRows: Number(info.changes || 0),
      };
    },
  });

  const base = makeRunner();
  return {
    client: 'sqlite',
    ...base,
    async transaction(fn) {
      rawDb.exec('BEGIN IMMEDIATE');
      try {
        const result = await fn(base);
        rawDb.exec('COMMIT');
        return result;
      } catch (err) {
        rawDb.exec('ROLLBACK');
        throw err;
      }
    },
    async close() {
      rawDb.close();
    },
  };
}

async function createMysqlAdapter(mysqlConfig) {
  const bootstrapConn = await mysql.createConnection({
    host: mysqlConfig.host,
    port: mysqlConfig.port,
    user: mysqlConfig.user,
    password: mysqlConfig.password,
  });
  await bootstrapConn.query(
    `CREATE DATABASE IF NOT EXISTS \`${mysqlConfig.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await bootstrapConn.end();

  const pool = mysql.createPool({
    host: mysqlConfig.host,
    port: mysqlConfig.port,
    user: mysqlConfig.user,
    password: mysqlConfig.password,
    database: mysqlConfig.database,
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true,
  });

  for (const ddl of MYSQL_TABLES) {
    await pool.query(ddl);
  }
  // database tạo trước khi có trạng thái EXPIRED
  await pool.query(
    "ALTER TABLE borrow_requests MODIFY status ENUM('pending', 'approved', 'borrowed', 'returned', 'rejected', 'cancelled', 'expired') NOT NULL DEFAULT 'pending'"
  );

  const wrapConn = (conn) => ({
    async queryOne(sql, params = []) {
      const [rows] = await conn.query(sql, params);
      return rows[0] || null;
    },
    async queryAll(sql, params = []) {
      const [rows] = await conn.query(sql, params);
      return rows;
    },
    async execute(sql, params = []) {
      const [result] = await conn.query(sql, params);
      return {
        insertId: Number(result.insertId || 0),
        affectedRows: Number(result.affectedRows || 0),
      };
    },
  });

  const poolRunner = wrapConn(pool);
  return {
    client: 'mysql',
    ...poolRunner,
    async transaction(fn) {
      const conn = await pool.getConnection();
      await conn.beginTransaction();
      try {
        const result = await fn(wrapConn(conn));
        await conn.commit();
        return result;
      } catch (err) {
        await conn.rollback();
        throw err;
      } finally {
        conn.release();
      }
    },
    async close() {
      await pool.end();
    },
  };
}

async function seedIfEmpty(db) {
  const userRow = await db.queryOne('SELECT COUNT(*) AS count FROM users');
  if (Number(userRow.count) === 0) {
    const defaultPassHash = bcrypt.hashSync('123456', 10);
    const sql =
      'INSERT INTO users (student_code, full_name, email, password_hash, phone, role) VALUES (?, ?, ?, ?, ?, ?)';
    await db.execute(sql, ['ADMIN01', 'Nguyễn Anh Phương (Admin)', 'admin@library.edu.vn', defaultPassHash, '0123456789', 'admin']);
    await db.execute(sql, ['LIB01', 'Thủ thư Thư viện', 'thuthu@library.edu.vn', defaultPassHash, '0909000111', 'librarian']);
    await db.execute(sql, ['2380601786', 'Sinh viên Mẫu', 'sinhvien@library.edu.vn', defaultPassHash, '0909322403', 'reader']);
  }

  const catRow = await db.queryOne('SELECT COUNT(*) AS count FROM categories');
  if (Number(catRow.count) === 0) {
    for (const cat of SEED_CATEGORIES) {
      await db.execute('INSERT INTO categories (code, name, description) VALUES (?, ?, ?)', cat);
    }
  }

  const bookRow = await db.queryOne('SELECT COUNT(*) AS count FROM books');
  if (Number(bookRow.count) === 0) {
    for (let idx = 0; idx < SEED_BOOKS.length; idx += 1) {
      const [isbn, title, author, publisher, publishYear, categoryId, shelfLocation, description, totalCopies] =
        SEED_BOOKS[idx];
      const res = await db.execute(
        `INSERT INTO books
          (isbn, title, author, publisher, publish_year, category_id, shelf_location, description, total_copies, available_copies)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [isbn, title, author, publisher, publishYear, categoryId, shelfLocation, description, totalCopies, totalCopies]
      );
      for (let i = 1; i <= totalCopies; i += 1) {
        const barcode = `LIB-${String(idx + 1).padStart(3, '0')}-${String(i).padStart(2, '0')}`;
        await db.execute('INSERT INTO book_copies (book_id, barcode, status) VALUES (?, ?, ?)', [
          res.insertId,
          barcode,
          'available',
        ]);
      }
    }
  }
}

async function initDatabase(options) {
  const client = options.dbClient || 'sqlite';
  const db = client === 'mysql' ? await createMysqlAdapter(options.mysql) : createSqliteAdapter(options.dbPath);
  await seedIfEmpty(db);
  return db;
}

module.exports = { initDatabase };
