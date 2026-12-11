-- ============================================================================
-- DỮ LIỆU MẪU HỆ THỐNG OPAC THƯ VIỆN TRƯỜNG
-- Dùng chung cho kiểm thử API, giao diện OPAC và Chatbot AI
-- ============================================================================

INSERT INTO categories (id, code, name, description) VALUES
  (1, 'CNPM', 'Công nghệ phần mềm', 'Tài liệu kỹ nghệ phần mềm, UML, kiểm thử, quản lý dự án CNTT'),
  (2, 'CSDL', 'Cơ sở dữ liệu', 'Hệ quản trị CSDL SQL, NoSQL, thiết kế ERD và tối ưu truy vấn'),
  (3, 'AI-ML', 'Trí tuệ nhân tạo & Dữ liệu', 'Học máy, học sâu, xử lý ngôn ngữ tự nhiên và Chatbot AI'),
  (4, 'WEB', 'Phát triển Web & API', 'Frontend, Backend, RESTful API, kiến trúc web hiện đại'),
  (5, 'MMT', 'Mạng máy tính & An toàn thông tin', 'Mạng máy tính, bảo mật ứng dụng web, mật mã học'),
  (6, 'KTPM', 'Kỹ năng & Kinh tế số', 'Khởi nghiệp công nghệ, quản trị sản phẩm và kỹ năng mềm');

INSERT INTO books (id, isbn, title, author, publisher, publish_year, category_id, shelf_location, description, total_copies, available_copies) VALUES
  (1, '978-604-0-00101-1', 'Quản lý dự án công nghệ thông tin', 'Kathy Schwalbe', 'NXB Đại học Quốc gia', 2024, 1, 'A1-01', 'Giáo trình chuẩn về khởi tạo, WBS, đường găng PERT, quản lý chi phí và EVM.', 4, 4),
  (2, '978-604-0-00102-8', 'Kỹ nghệ phần mềm (Software Engineering)', 'Ian Sommerville', 'NXB Giáo dục', 2023, 1, 'A1-02', 'Tổng quan quy trình phát triển phần mềm, SRS, thiết kế kiến trúc và kiểm thử.', 3, 3),
  (3, '978-604-0-00103-5', 'Phân tích và thiết kế hướng đối tượng với UML', 'Nguyễn Văn Vỵ', 'NXB Khoa học Kỹ thuật', 2023, 1, 'A1-03', 'Hướng dẫn vẽ Use Case, Activity, Sequence và Class Diagram trong dự án thực tế.', 3, 2),
  (4, '978-604-0-00104-2', 'Kiểm thử phần mềm thực chiến', 'Trần Thị Minh', 'NXB Thông tin & Truyền thông', 2024, 1, 'A1-04', 'Kỹ thuật viết Test Case, kiểm thử hộp đen, hộp trắng và tự động hóa API với Postman.', 2, 2),
  (5, '978-604-0-00201-8', 'Hệ quản trị cơ sở dữ liệu MySQL', 'Lê Minh Hoàng', 'NXB Bách Khoa', 2024, 2, 'B2-01', 'Thiết kế lược đồ quan hệ chuẩn 3NF, chỉ mục, transaction và tối ưu SQL.', 5, 5),
  (6, '978-604-0-00202-5', 'Database System Concepts', 'Abraham Silberschatz', 'McGraw-Hill', 2022, 2, 'B2-02', 'Giáo trình nền tảng về mô hình dữ liệu quan hệ, đại số quan hệ và xử lý giao dịch.', 2, 1),
  (7, '978-604-0-00301-5', 'Nhập môn Trí tuệ nhân tạo và Học máy', 'Phạm Thế Bảo', 'NXB Đại học Quốc gia', 2024, 3, 'C1-01', 'Kiến thức cốt lõi về tìm kiếm, học có giám sát, mạng nơ-ron và ứng dụng thực tiễn.', 4, 4),
  (8, '978-604-0-00302-2', 'Xây dựng Chatbot và Ứng dụng LLM', 'Nguyễn Thanh Tùng', 'NXB Thanh Niên', 2025, 3, 'C1-02', 'Hướng dẫn Prompt Engineering, Function Calling và RAG kết nối cơ sở dữ liệu.', 3, 3),
  (9, '978-604-0-00303-9', 'Xử lý ngôn ngữ tự nhiên tiếng Việt', 'Đinh Điền', 'NXB Đại học Quốc gia', 2023, 3, 'C1-03', 'Tách từ, phân tích cú pháp và mô hình ngôn ngữ cho văn bản tiếng Việt.', 2, 0),
  (10, '978-604-0-00401-2', 'Phát triển Web hiện đại với React và Node.js', 'Vũ Đức Trọng', 'NXB Thông tin & Truyền thông', 2025, 4, 'D1-01', 'Xây dựng Single Page Application, REST API Express và xác thực JWT.', 4, 4),
  (11, '978-604-0-00402-9', 'Thiết kế RESTful API chuẩn mực', 'Leonard Richardson', 'O''Reilly Media', 2023, 4, 'D1-02', 'Nguyên tắc thiết kế tài nguyên, mã trạng thái HTTP, phân trang và tài liệu OpenAPI.', 3, 3),
  (12, '978-604-0-00403-6', 'Thiết kế giao diện UI/UX với Figma', 'Hoàng Anh Tuấn', 'NXB Mỹ thuật', 2024, 4, 'D1-03', 'Quy trình từ Wireframe, Design System đến Prototype tương tác trên Figma.', 3, 3),
  (13, '978-604-0-00501-9', 'An toàn và bảo mật ứng dụng Web', 'Nguyễn Hoàng Dũng', 'NXB Bách Khoa', 2024, 5, 'E1-01', 'Phòng chống OWASP Top 10, SQL Injection, XSS, CSRF và bảo mật JWT.', 3, 2),
  (14, '978-604-0-00502-6', 'Mạng máy tính căn bản và nâng cao', 'Andrew S. Tanenbaum', 'Pearson', 2022, 5, 'E1-02', 'Mô hình TCP/IP, HTTP/HTTPS, DNS và phân tích gói tin mạng.', 2, 2),
  (15, '978-604-0-00601-6', 'Agile & Scrum trong doanh nghiệp phần mềm', 'Ken Schwaber', 'NXB Lao Động', 2023, 6, 'F1-01', 'Cách tổ chức Sprint, Product Backlog, Daily Standup và đánh giá Sprint Review.', 4, 4);

