OPAC-AI — Seed Data (tương thích database/mysql_schema.sql)
MySQL 8+, CSDL: opac_library_db (theo database/mysql_schema.sql trong repo Web_tra_cuu_tai_lieu).
Chạy 03_Schema_MySQL.sql (hoặc database/mysql_schema.sql) trước, sau đó chạy seed_data.sql trên database thử nghiệm trống. Không chạy lặp hoặc trên dữ liệu thật vì ID cố định.
Nếu nhập CSV, thứ tự: categories.csv, books.csv, book_copies.csv (định dạng UTF-8 BOM).
Tổng hợp: 10 danh mục (categories), 50 đầu sách (books), 150 bản sao (book_copies): 140 available, 10 damaged. Không tạo phiếu mượn giả hoặc người dùng (users sẽ được backend tự khởi tạo khi trống).
Tên tác giả, nhà xuất bản, mã ISBN DEMO là dữ liệu tổng hợp; cover_url để trống (NULL).
