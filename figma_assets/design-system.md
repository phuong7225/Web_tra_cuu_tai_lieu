# Design System: Thư viện OPAC

Lấy từ code của web (`client/src/style.css`, `Cover.jsx`, `Mascot.jsx`).

## Màu chính

| Tên trong Figma | Mã | Dùng cho |
|---|---|---|
| Navy | #14213D | Header, hero, nút, link, chữ chính (biến `--primary`) |
| Amber | #FFB000 | Nút tìm kiếm, tab đang chọn, gạch chân, nút chat, kệ sách |
| Kem (Paper) | #FFF8EA | Nền trang |
| Trắng | #FFFFFF | Thẻ, khung, chữ trên nền navy |
| Viền (Line) | #F0E2C4 | Viền ô nhập, thẻ, đường kẻ |
| Chữ phụ (Muted) | #5F6478 | Chú thích, nhãn |
| Hồng (Pink) | #FF5C7A | Điểm nhấn: lưỡi mascot, vài gáy sách |

Tỉ lệ: khoảng 60% nền sáng, 30% navy, 10% hổ phách.

## Màu trạng thái và phụ

| Tên | Nền | Chữ |
|---|---|---|
| Còn sách | #DCFCE7 | #166534 |
| Hết sách | #FEE2E2 | #991B1B |
| Báo lỗi | | #B91C1C |
| Bong bóng chatbot | #FFF3D6 | |
| Câu hỏi mẫu | #FFF0CC | |
| Tên sách khi rê chuột | | #A15C00 |
| Gáy sách trên kệ | #2F4270, #C98A00 | |

## Màu bìa sách theo danh mục

CNPM #1D3A8A · CSDL #0F5E59 · AI-ML #4C2A85 · WEB #9A3412 · MMT #14532D · KTPM #831843 · Khác #334155

## Chữ

Font **Inter** (Google Fonts), cỡ gốc 16 px. Độ đậm: 400, 600, 700, 800.

| Kiểu | Cỡ | Độ đậm |
|---|---|---|
| Tiêu đề hero | 25.6 đến 41.6 px (điện thoại 22.4) | Bold 700 |
| H1 | 32 px | Bold 700 |
| H2 | 24 px (trong phiếu mượn 17.6) | Bold 700 |
| Nội dung | 16 px | Regular 400 |
| Chữ chatbot | 14.7 px | Regular 400 |
| Nhãn trạng thái | 12.8 px | Regular 400 |
| Tác giả trên bìa | 11.5 px | Regular 400 |

H1, H2: letter spacing -2%. Cỡ H1, H2 là mặc định của trình duyệt.

## Bo góc, khoảng cách, bóng

- Ô nhập, nút, bìa ảnh: 8 px
- Thẻ, phiếu mượn, khung chat, bong bóng: 12 px
- Bộ lọc, thẻ sách khi rê chuột: 14 px
- Hero: 20 px
- Bìa sách tự vẽ: 4 px cạnh trái, 10 px cạnh phải
- Nhãn trạng thái: bo tròn hết
- Nội dung rộng tối đa 1000 px; lưới sách cách nhau 16 px (điện thoại 9.6)
- Bóng thẻ khi rê chuột: y 14, blur 30, #14213D 14%

## Khung Figma

- Desktop: 1440 px
- Mobile: 390 px (ảnh trong `mobile/` xuất ở 2x, rộng 780 px)
- Điểm chuyển bố cục: 640 px

## Logo / mascot "Ngó"

Vẽ bằng SVG 64×64 trong `client/src/Mascot.jsx`: nền navy bo 14, thân amber, mắt trắng, lưỡi hồng.
