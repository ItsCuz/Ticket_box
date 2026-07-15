# Bộ dữ liệu demo tạo concert

Bộ dữ liệu này dùng để demo trọn luồng **Organizer tạo concert -> cấu hình hạng vé và ghế -> gửi duyệt -> Admin duyệt và cấp Staff -> Customer chọn vé**.

## 1. Thư mục và mục đích file

| File | Dùng tại màn hình |
| --- | --- |
| `concert-data.json` | Tạo concert mới |
| `cover.png` | Ảnh bìa concert |
| `thumbnail.png` | Ảnh đại diện concert |
| `overview-map.svg` | Sơ đồ tổng quan của concert |
| `ticket-types.csv` | Dữ liệu nhập cho ba hạng vé |
| `seat-batches.csv` | Dữ liệu tạo từng hàng ghế |
| `svip-seating-map.svg` | SVG chi tiết cho hạng SVIP |
| `vip-seating-map.svg` | SVG chi tiết cho hạng VIP |
| `aurora-falls-press-kit.pdf` | PDF thử chức năng AI Artist Bio |
| `expected-ai-bio.md` | Kết quả AI tham khảo |
| `vip-guests.csv` | CSV khách VIP hợp lệ |
| `vip-guests-with-errors.csv` | CSV thử lỗi và dữ liệu trùng |

## 2. Tạo concert

Đăng nhập bằng tài khoản Organizer, mở `/organizer/concerts/new` và nhập dữ liệu trong `concert-data.json`.

Upload các file sau:

- **Ảnh đại diện:** `thumbnail.png`
- **Ảnh bìa:** `cover.png`
- **Sơ đồ tổng quan:** `overview-map.svg`

Sau khi lưu, concert phải có trạng thái `DRAFT`.

## 3. Tạo hạng vé

Mở trang **Cấu hình hạng vé** của concert và lần lượt nhập ba dòng trong `ticket-types.csv`.

Quy tắc liên kết SVG:

- SVIP dùng `svg_ref = zone_svip`.
- VIP dùng `svg_ref = zone_vip`.
- GA dùng `svg_ref = zone_ga`.
- Hai hạng `SEATING` upload SVG chi tiết tương ứng.
- Hạng `STANDING` không cần SVG chi tiết và không tạo ghế.

## 4. Tạo ghế

Với từng hạng `SEATING`, nhập lần lượt các batch trong `seat-batches.csv`.

Ví dụ SVIP:

1. Hàng `A`, bắt đầu `1`, số lượng `5`, SVG prefix `svip`.
2. Hàng `B`, bắt đầu `1`, số lượng `8`, SVG prefix `svip`.
3. Hàng `C`, bắt đầu `1`, số lượng `5`, SVG prefix `svip`.

Backend sẽ sinh các ref như `svip_A1`, `svip_A2`, ... đúng với `data-seat-ref` trong SVG chi tiết. Tổng số ghế phải đúng bằng `total_quantity` của hạng vé.

## 5. AI Artist Bio và khách VIP

- Upload `aurora-falls-press-kit.pdf` tại trang **AI Artist Bio** và yêu cầu sinh bio.
- Đối chiếu kết quả với `expected-ai-bio.md`; nội dung thực tế có thể khác câu chữ nhưng phải dưới 200 từ và đúng dữ liệu PDF.
- Import `vip-guests.csv` để demo luồng thành công.
- Import lại cùng file để demo idempotency/trùng dữ liệu.
- Import `vip-guests-with-errors.csv` để demo validation và error log.

## 6. Gửi duyệt và kiểm tra Staff

1. Từ trang chi tiết concert, gửi concert cho Admin duyệt.
2. Đăng nhập Admin, mở concert đang chờ và nhấn **Duyệt**.
3. Hệ thống phải tạo đúng `3` tài khoản Staff riêng cho concert.
4. Admin và Organizer đều xem được tài khoản cùng mật khẩu tạm để bàn giao cho nhân viên soát vé thực tế.
5. Danh sách bàn giao không yêu cầu họ tên hoặc số điện thoại của nhân viên.

## 7. Kiểm tra phía Customer

1. Mở chi tiết concert đã được duyệt và đang trong thời gian bán vé.
2. Sơ đồ tổng quan phải hiển thị đủ SVIP, VIP và GA.
3. Bấm GA: hệ thống mở bộ chọn số lượng vé đứng, giới hạn tối đa `4` vé/tài khoản.
4. Bấm SVIP hoặc VIP: hệ thống hiển thị đúng số hàng và số ghế đã cấu hình.
5. SVIP phải có ba hàng với số ghế lần lượt `5 - 8 - 5`, qua đó kiểm tra việc render hàng ghế có độ dài khác nhau.

## 8. Kết quả mong đợi

- Tổng sức chứa: `168` vé.
- SVIP: `18` ghế, tối đa `2` vé/tài khoản.
- VIP: `30` ghế, tối đa `4` vé/tài khoản.
- GA: `120` vé đứng, tối đa `4` vé/tài khoản.
- Staff được yêu cầu/cấp: `3` tài khoản.
