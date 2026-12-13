# KẾ HOẠCH KIỂM THỬ VÀ CÁC CA KIỂM THỬ THỦ CÔNG

## Phạm vi và chuẩn bị
- Phạm vi: M1 Xác thực, M2 Tra cứu OPAC, M3 Đặt mượn, M4 Chatbot, M5 Quản trị Thủ thư/Quản trị viên.
- API: `http://localhost:5000/api`. Khởi động backend và cơ sở dữ liệu trước; `/health` phải trả HTTP 200.
- Tài khoản mẫu (mật khẩu `123456`): Bạn đọc `sinhvien@library.edu.vn`, Thủ thư `thuthu@library.edu.vn`, Quản trị viên `admin@library.edu.vn`.
- Dữ liệu mẫu: 6 danh mục, 15 đầu sách. Dùng cơ sở dữ liệu thử nghiệm có thể khôi phục cho các ca làm thay đổi dữ liệu.
- Chạy các ca thủ công, sau đó import Postman Collection và Environment trong thư mục này. Chạy theo thứ tự; ghi kết quả thực tế, Đạt/Không đạt/Bị chặn, ngày, người kiểm thử và Jira key.

## Điều kiện bắt đầu và kết thúc
Bắt đầu khi backend, cơ sở dữ liệu hoạt động và dữ liệu mẫu sẵn sàng. Kết thúc khi tất cả ca P1 đạt, không còn lỗi nghiêm trọng/lỗi chặn và số lượng bản sao khớp trước/sau khi duyệt, giao, nhận trả. Hoàn thiện báo cáo sau khi chạy; smoke test có sẵn đã chạy nhưng chưa chạy đủ 30 ca thủ công.

## Các ca kiểm thử thủ công (30)
| Mã | Ưu tiên | Bước kiểm thử / dữ liệu | Kết quả mong đợi |
|---|---|---|---|
| M1-01 | P1 | Đăng ký tài khoản mới với đầy đủ trường bắt buộc. | HTTP 201; tạo Bạn đọc và trả token. |
| M1-02 | P1 | Đăng ký bằng email đã tồn tại. | HTTP 409. |
| M1-03 | P1 | Đăng ký bằng MSSV đã tồn tại. | HTTP 409. |
| M1-04 | P1 | Thử đăng ký lần lượt khi thiếu trường bắt buộc và khi mật khẩu ngắn hơn 6 ký tự. | Cả hai lần trả HTTP 400; không tạo tài khoản. |
| M1-06 | P1 | Đăng nhập bằng tài khoản Bạn đọc mẫu hợp lệ. | HTTP 200, có token/user; không trả `password_hash`. |
| M1-07 | P1 | Đăng nhập sai mật khẩu hoặc email không tồn tại. | HTTP 401. |
| M1-08 | P1 | Gọi `GET /auth/me` không token và token sai. | HTTP 401. |
| M1-09 | P1 | Bạn đọc gọi `POST /books`. | HTTP 403. |
| M1-10 | P2 | Đổi mật khẩu với mật khẩu hiện tại không đúng. | HTTP 400. |
| M2-01 | P1 | Tìm cùng tên sách một lần không dấu (`quan ly du an`) và một lần có dấu. | Cả hai lần HTTP 200, trả về sách phù hợp. |
| M2-02 | P1 | Kết hợp lọc `category_id`, `year`, `available_only`. | Mọi kết quả thỏa các bộ lọc. |
| M2-03 | P1 | Gọi `GET /books/:id` với mã sách có tồn tại. | HTTP 200; có bản sao và vị trí kệ. |
| M2-04 | P1 | Gọi `GET /books/:id` với mã không tồn tại. | HTTP 404. |
| M3-01 | P1 | Bạn đọc đặt mượn một sách còn bản. | HTTP 201; phiếu `pending`, có đúng sách. |
| M3-02 | P1 | Đặt mượn không có token. | HTTP 401. |
| M3-03 | P1 | Gửi `book_ids` rỗng hoặc sai định dạng. | HTTP 400; không tạo phiếu. |
| M3-04 | P1 | Đặt sách hết bản sẵn sàng. | HTTP 400. |
| M3-05 | P1 | Vượt `MAX_BORROW_BOOKS` sách đang đặt/mượn. | HTTP 400; không tạo phiếu mới. |
| M3-06 | P1 | Chủ phiếu hủy phiếu pending; người khác thử hủy phiếu đó. | Chủ phiếu hủy được; người khác nhận 404. |
| M3-07 | P1 | Gia hạn phiếu borrowed một lần, rồi thử lần nữa. | Lần đầu cộng 7 ngày; lần hai trả 400. |
| M4-01 | P1 | Hỏi chatbot giờ mở cửa thư viện. | HTTP 200; trả đúng giờ/quy định. |
| M4-02 | P1 | Hỏi sách có trong danh mục bằng từ khóa có dấu và không dấu. | Gợi ý khớp sách trong cơ sở dữ liệu. |
| M4-03 | P1 | Hỏi sách không có trong danh mục. | Báo không tìm thấy; không bịa thông tin sách. |
| M4-04 | P2 | Gửi câu hỏi rỗng; lấy history thiếu `session_id`. | Cả hai trả HTTP 400. |
| M4-05 | P1 | Hỏi chatbot về sách đang mượn bằng tài khoản Bạn đọc rồi hỏi lại khi là khách. | Bạn đọc chỉ thấy phiếu của mình; khách được hướng dẫn đăng nhập. |
| M4-06 | P1 | Bạn đọc tạo lịch sử chat; gọi `GET /chatbot/history?session_id=...` từ cửa sổ khách hoặc tài khoản khác. | Người không sở hữu phiên không đọc được lịch sử; API phải kiểm tra quyền truy cập. |
| M5-01 | P1 | Thủ thư duyệt phiếu pending. | HTTP 200; giữ bản sao, tồn giảm 1. |
| M5-02 | P1 | Duyệt lại cùng phiếu. | Lần hai trả 400; tồn không giảm thêm. |
| M5-03 | P1 | Giao phiếu approved rồi nhận trả phiếu borrowed. | Có `due_date`; khi trả, bản sao và tồn được khôi phục. |
| M5-04 | P1 | Bạn đọc gọi API admin; gửi trạng thái user sai. | Bạn đọc nhận 403; trạng thái sai nhận 400. |

## Rủi ro và điểm cần xác minh
- `MAX_BORROW_BOOKS`: xác minh hạn mức tính theo số sách hay số phiếu.
- `POST /borrows` kiểm tra `available_copies` trước transaction và chỉ giữ bản khi duyệt; yêu cầu đồng thời có thể vượt tồn.
- API history lọc theo `session_id` nhưng chưa kiểm tra chủ sở hữu phiên; cần xác nhận quy tắc phân quyền.
- Tài liệu API nhắc CRUD danh mục nhưng source chưa có route thêm/sửa/xóa.
- Jira, kiểm thử giao diện, Gemini thật và deploy/UAT cần tài khoản hoặc môi trường tương ứng.

## Kết quả kiểm thử demo cập nhật (13/12/2026)

### Các chức năng đã kiểm tra
- Trang chủ và 9 module React chính trả HTTP 200; các đường dẫn `/books/1`, `/login`, `/register`, `/cart`, `/my-books`, `/profile`, `/admin` đều trả trang SPA.
- Component chat có nút mở/đóng, câu hỏi gợi ý, giới hạn nhập 500 ký tự, lưu `chat_session`, tải history, nút Escape và thẻ sách gợi ý. Đây là kiểm tra source; chưa thao tác click trực tiếp trên trình duyệt.
- Chatbot API: câu gợi ý “Thư viện mở cửa lúc mấy giờ?” trả giờ mở cửa; tìm “Chatbot AI” có 2 gợi ý; hỏi sách XYZ987 không có gợi ý; câu rỗng trả 400; lịch sử phiên được lưu; khách hỏi sách đang mượn được hướng dẫn đăng nhập.
- **Không đạt về quyền riêng tư:** Bạn đọc tạo phiên chat, sau đó gọi history từ khách không token vẫn nhận HTTP 200 và đọc được 2 dòng hội thoại. Cần kiểm tra quyền sở hữu phiên ở API; theo dõi lỗi `QA-SEC-01`.
- Các ca API đã chạy trước đó: login hợp lệ; sai mật khẩu 401; đăng ký thiếu trường 400; MSSV trùng 409; reader tạo sách 403; tìm không dấu có kết quả; lọc kết hợp 2 kết quả; chi tiết sách ID 1 có 4 bản, mã lạ 404.
- CRUD sách test: tạo ID 16, cập nhật rồi xóa thành công.
- Luồng mượn phiếu #4 hoàn tất: duyệt tồn 4→3, giao, gia hạn một lần, lần hai 400, trả tồn về 4; phiếu #5 hủy và #6 từ chối thành công.
- Dashboard Thủ thư: 15 đầu sách, 4 người dùng, 2 phiếu đang chờ.
- Smoke test backend có sẵn: 5/5 đạt trên SQLite in-memory.

## Tiến độ thực thi bộ 30 ca

Tính đến 13/12/2026, kết quả được đối chiếu theo từng ca trong bảng:
- **Đã chạy đủ: 15/30 ca (50%)** — 14 đạt, 1 không đạt.
- **Đã chạy một phần: 7/30 ca (23,3%)** — còn bước hoặc dữ liệu cần xác nhận, chưa tính là đạt.
- **Chưa chạy: 8/30 ca (26,7%)**.
- Tổng cộng đã có thao tác kiểm tra trên **22/30 ca**; không cộng ca chạy một phần vào số ca hoàn tất.

| Trạng thái | Mã ca | Kết quả / việc cần làm |
|---|---|---|
| Đạt (14) | M1-03, M1-06, M1-07, M1-09, M2-02, M2-03, M2-04, M3-01, M3-03, M3-07, M4-01, M4-03, M5-01, M5-03 | Đối chiếu với kết quả API đã ghi ở trên. |
| Không đạt (1) | M4-06 | Khách không đăng nhập đọc được 2 dòng lịch sử chat của phiên Bạn đọc (HTTP 200). Cần sửa API kiểm tra quyền sở hữu phiên; đây là lỗi riêng tư mức nghiêm trọng, theo dõi mã `QA-SEC-01`. Chạy lại ca này bằng khách và một tài khoản khác sau khi sửa. |
| Chạy một phần (7) | M1-04, M2-01, M3-06, M4-02, M4-04, M4-05, M5-04 | M1-04 chưa xác nhận nhánh mật khẩu ngắn; M2-01 mới xác nhận tìm không dấu; M3-06 chưa xác nhận người khác không thể hủy phiếu; M4-02 chưa chạy cả hai kiểu dấu; M4-04 mới xác nhận câu hỏi rỗng, cần xác nhận history thiếu `session_id`; M4-05 chưa có phiếu mượn đang hoạt động để kiểm tra nội dung cá nhân hóa; M5-04 mới xác nhận Bạn đọc bị chặn, cần thử thêm trạng thái không hợp lệ. |
| Chưa chạy (8) | M1-01, M1-02, M1-05, M1-08, M1-10, M3-02, M3-04, M3-05 | Cần hoàn thiện đăng ký mới/email trùng/mật khẩu ngắn/token sai/đổi mật khẩu; kiểm tra đặt mượn không token, sách hết bản và vượt hạn mức. |


## Chức năng còn thiếu/chưa kiểm thử

- 30 ca trong bảng là bộ kế hoạch; chưa chạy đủ cả 30 ca thủ công.
- Chưa chạy Postman Collection Runner/Newman; collection chưa bao phủ hết route API.
- Chưa thao tác click/keyboard đầy đủ hoặc kiểm thử mobile/responsive trên trình duyệt; HTTP 200 và đọc source không thay thế kiểm thử UI.
- Chưa kiểm thử MySQL/Laragon, Gemini API thật hoặc tải đồng thời.
- Chưa tạo Jira issue vì chưa kết nối Jira.
- Tài liệu API có CRUD danh mục nhưng source chưa có route thêm/sửa/xóa danh mục.
- Frontend đang mở được lấy từ bản trong Downloads; workspace Git gốc hiện không có thư mục `client`. Cần thống nhất bản frontend sẽ nộp cùng repo.
- Dữ liệu QA còn lưu: phiếu #4 returned, #5 cancelled, #6 rejected và lịch sử chat ở các phiên test; sách test ID 16 đã xóa; tồn sách ID 1 đã được khôi phục về 4.
- Build Vite độc lập chưa xác nhận do sandbox chặn ghi tệp tạm (`EPERM`).
## Mẫu báo cáo sau khi chạy
- Phiên bản/commit, môi trường, CSDL, ngày và người kiểm thử:
- Tổng số ca / Đạt / Không đạt / Bị chặn:
- Kết quả theo M1–M5:
- Jira key, mức độ, trạng thái và bằng chứng:
- Kết quả hồi quy và đề xuất nghiệm thu:
