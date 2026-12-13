# QUY ĐỊNH THƯ VIỆN OPAC-AI

## Tài khoản và phân quyền
- BR01: Email không trùng.
- BR02: Ba vai trò: sinh viên, thủ thư, quản trị viên.
- BR03: Tài khoản phải hợp lệ và không bị khóa.

## Đặt mượn và giữ chỗ
- BR04: Tối đa 5 bản sao đang mượn hoặc giữ chỗ, tính tổng cả hai.
- BR05: Chỉ giữ chỗ bản sao khả dụng.
- BR06: Không giữ chỗ trùng bản sao.
- BR07: Giữ chỗ đến hết ngày hẹn nhận.
- BR08: Khi hết hạn, giải phóng bản sao.

## Mượn, gia hạn và trả
- BR09: Thời hạn mượn 14 ngày kể từ khi nhận sách.
- BR10: Gia hạn tối đa một lần.
- BR11: Gia hạn thêm 7 ngày.
- BR12: Chỉ gia hạn khi đang mượn, chưa quá hạn và đủ điều kiện.
- BR13: Hủy trước khi nhận sách, theo trạng thái hợp lệ.
- BR14: Thủ thư xác nhận giao sách.
- BR15: Thủ thư xác nhận trả và cập nhật bản sao.
- BR16: Thông tin phạt chỉ theo chính sách đã xác nhận. Chưa có mức phạt cụ thể trong nguồn. Thanh toán phạt trực tuyến ngoài phạm vi.

## Trạng thái
Phiếu: PENDING (chờ duyệt), APPROVED (đã duyệt), BORROWING (đang mượn), RETURNED (đã trả). Luồng chính theo thứ tự này. REJECTED (từ chối), CANCELLED (đã hủy), EXPIRED (hết hạn) là nhánh kết thúc trước giao sách theo điều kiện. Gia hạn cập nhật hạn trả.
Bản sao: AVAILABLE (khả dụng), RESERVED (giữ chỗ), BORROWED (đang mượn), UNAVAILABLE (không khả dụng).

## Chatbot và bảo mật
- BR17: AI chỉ đọc và trả lời trong phạm vi.
- BR18: Không tiết lộ dữ liệu cá nhân, mật khẩu, API Key.
- Chatbot hỗ trợ tra cứu, đề xuất, FAQ, vị trí và tình trạng sách; lịch sử hội thoại phải đúng quyền.
- Không tự duyệt phiếu, đặt mượn, hủy, gia hạn hoặc sửa dữ liệu.
- Khi thiếu dữ liệu, thông báo chưa xác minh được; không suy đoán.
- Số bản sao, vị trí, hạn trả và trạng thái cá nhân phải lấy từ API được phép truy cập, không dùng dữ liệu tĩnh thay thế.

## Thông tin chưa xác nhận
Giờ mở cửa, địa chỉ phòng/kệ cụ thể, mức phạt, quy trình mất/hỏng sách, điều kiện chi tiết gia hạn và các trường hợp hủy hợp lệ chưa được nguồn xác định đầy đủ. Hướng dẫn người dùng liên hệ thủ thư; không tự đặt quy định.
