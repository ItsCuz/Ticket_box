# Samples

## AI Artist Bio

- File mẫu: `artist-bio-sample.pdf`
- Mục đích: dùng để demo checklist AI Artist Bio.
- Luồng kiểm thử:
  1. Đăng nhập Organizer.
  2. Vào `/organizer/artist-documents`.
  3. Chọn concert.
  4. Upload `artist-bio-sample.pdf`.
  5. Bấm `Generate bio`.
  6. Mở phần `Xem text đã trích xuất/làm sạch` để chụp minh chứng pipeline.
  7. Kiểm tra `Artist Bio hiện tại` đã có bio ngắn do Gemini sinh.

## Guest List CSV

- File hợp lệ: `vip-guest-sample.csv`.
- File có lỗi và dữ liệu trùng: `vip-guest-with-errors.csv`.
- Luồng kiểm thử thủ công:
  1. Đăng nhập Organizer và vào `/organizer/guests`.
  2. Chọn concert thuộc Organizer.
  3. Upload `vip-guest-with-errors.csv`.
  4. Kiểm tra các dòng hợp lệ được import, các dòng sai/trùng bị bỏ qua.
  5. Bấm `Tải báo cáo dòng lỗi/trùng` và đối chiếu số dòng trong file báo cáo.
  6. Upload lại cùng file để chứng minh unique constraint và `skipDuplicates` không tạo khách trùng.
- Luồng kiểm thử worker định kỳ:
  1. Đặt `VIP_GUEST_IMPORT_ENABLED=true` và cấu hình `VIP_GUEST_IMPORT_DIR`.
  2. Đổi tên file thành `<concert-uuid>__vip-guest-sample.csv` rồi đặt vào thư mục inbox.
  3. Worker chạy lúc 02:00 theo múi giờ `Asia/Ho_Chi_Minh`.
  4. File thành công được chuyển vào `processed`; file lỗi được chuyển vào `failed` kèm file `.error.txt`.
