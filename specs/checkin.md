# Đặc tả Tính năng: Module Soát Vé Di Động & Đồng Bộ Offline (Checkin Module)

## 1. Mô tả
Module Checkin quản lý toàn bộ quy trình xác thực quyền vào cổng sự kiện của khán giả bằng ứng dụng di động (React Native) dành cho nhân sự soát vé (Staff). Hệ thống hỗ trợ hai chế độ vận hành: Online (xác thực thời gian thực qua API Gateway) và Offline (đối chiếu SQLite nội bộ khi mất kết nối mạng tại sân vận động). Module áp dụng thuật toán phân xử xung đột nâng cao dựa trên mốc thời gian thực từ thiết bị máy quét để xử lý triệt để bài toán quay vòng vé, gian lận hoặc trùng lặp dữ liệu.

---

## 2. Luồng nghiệp vụ

### A. Luồng Khởi tạo Phiên làm việc & Tải trước dữ liệu (Pre-loading)
1. Nhân sự soát vé (`Staff`) đăng nhập vào Mobile App trước giờ mở cửa sự kiện.
2. Request đi qua `Backend API Gateway`, xác thực mã Token (JWT) mang quyền `Staff` thông qua `RBAC / Auth Middleware`. Hệ thống gọi API `POST /api/v1/checkin/sessions` để đăng ký thiết bị (`checkin_devices`) và kích hoạt ca trực (`staff_device_sessions`).
3. **Đo độ lệch thời gian (Time-spoofing Guard):** Lúc đăng nhập (khi có mạng), Mobile App gửi kèm giờ hệ thống hiện tại của điện thoại lên Server. Backend tính toán độ chênh lệch giữa giờ Server chuẩn và giờ điện thoại Staff theo công thức:
   $$\text{time\_offset} = \text{Giờ Server} - \text{Giờ Điện thoại}$$
   Giá trị `time_offset` này sẽ được lưu cố định vào bộ nhớ tạm của Mobile App để áp dụng tính toán khi quét Offline.
4. Ứng dụng tự động gọi API `GET /api/v1/checkin/pre-load?concert_id={id}` để tải toàn bộ danh sách vé hợp lệ của sự kiện. Danh sách tải về bao gồm mảng các chuỗi băm dữ liệu tĩnh `ticket_code` dạng UUID và trạng thái `is_checked_in = false`.
5. Mobile App thực hiện xóa dữ liệu phiên cũ và thực hiện chèn theo cụm (Bulk Insert) danh sách này vào bảng `LocalCheckInLogs` trong cơ sở dữ liệu nội bộ **SQLite** trên điện thoại.

### B. Luồng Quét vé Chế độ Ngoại tuyến (Offline Mode)
1. Tại các cổng soát vé có sóng điện thoại yếu hoặc mất kết nối mạng, Staff bật Camera trên ứng dụng React Native để quét mã QR trên e-ticket của khán giả.
2. Ứng dụng trích xuất chuỗi tĩnh `ticket_code` từ mã QR của khách (Mã QR này không chứa timestamp quét vé).
3. Mobile App thực hiện câu lệnh truy vấn trực tiếp trong SQLite nội bộ:
   * `SELECT is_checked_in FROM LocalTickets WHERE ticket_code = ?;`
4. Hệ thống phân xử kết quả hiển thị tức thì dưới máy Staff:
   * **Trường hợp 1 (Hợp lệ):** Nếu tìm thấy vé và `is_checked_in == false`. Ứng dụng ghi nhận thời gian quét dựa trên đồng hồ của điện thoại kết hợp bù trừ độ lệch:
     $$\text{checkin\_timestamp} = \text{Giờ Điện thoại hiện tại} + \text{time\_offset}$$
     Mobile App cập nhật trạng thái vé trong SQLite thành `true`, lưu log kèm `checkin_timestamp` và hiển thị màn hình **XANH** (Hợp lệ, cho phép qua cổng).
   * **Trường hợp 2 (Vé đã quét):** Nếu `is_checked_in == true`. Ứng dụng báo lỗi và hiển thị màn hình **ĐỎ** (Vé đã sử dụng tại cổng này từ trước).
   * **Trường hợp 3 (Không tồn tại):** Nếu không tìm thấy bản ghi mã vé trong SQLite. Hiển thị màn hình **VÀNG** (Vé không hợp lệ / Cảnh báo mã giả).

### C. Luồng Đồng bộ dữ liệu & Giải quyết xung đột (Sync & Conflict Resolution)
1. Ngay khi thiết bị di động khôi phục kết nối Internet, ứng dụng tự động gom toàn bộ mảng log offline trong SQLite (`[ticket_code, checkin_timestamp, device_id]`) và gửi lên Backend qua API `POST /api/v1/checkin/sync`.
2. Node.js API tiếp nhận gói dữ liệu, cho phép Bypass Rate Limiter (nhờ Token mang quyền Staff), và đẩy gói tin sự kiện `tickets.scanned` vào hàng đợi bền vững của **RabbitMQ**.
3. `Background Worker` (Node.js) tiêu thụ gói tin từ RabbitMQ và thực thi thuật toán phân xử tối cao **"First-to-Scan Wins"** để xử lý xung đột nhất quán muộn (Eventual Consistency):
   * **Trường hợp 1 (Không có xung đột):** Nếu mã vé trong PostgreSQL chưa từng có lịch sử quét, Postgres chấp nhận bản ghi này, cập nhật trạng thái vé thành `Scanned` và lưu mốc `checkin_timestamp` từ SQLite sang.
   * **Trường hợp 2 (Xung đột - Bản ghi Sync muộn có Timestamp LỚN HƠN):** Nếu mã vé trên PostgreSQL đã gán trạng thái `Scanned` (do quét Online hoặc máy khác Sync lên trước), và bản ghi đẩy lên muộn này có `checkin_timestamp` **muộn hơn** bản ghi hiện tại trên Postgres $\rightarrow$ Bản ghi muộn này bị Postgres đánh dấu trạng thái vi phạm là `INVALID_DUPLICATE` (Gian lận / Quét trùng).
   * **Trường hợp 3 (Xung đột oái ăm - Bản ghi Sync muộn có Timestamp NHỎ HƠN):** Nếu mã vé trên PostgreSQL đã gán trạng thái `Scanned`, nhưng bản ghi đẩy lên muộn này lại có `checkin_timestamp` **sớm hơn (nhỏ hơn)** bản ghi đang lưu trên Postgres. Hệ thống thực hiện lật ngược trạng thái (State Rollback):
     * Ghi đè cập nhật lượt quét đẩy lên muộn (vé thật) thành HỢP LỆ.
     * Lật ngược trạng thái lượt quét có timestamp lớn hơn trước đó (vé lậu) thành `INVALID_DUPLICATE`.
     * Kích hoạt Event qua RabbitMQ bắn cảnh báo khẩn cấp thời gian thực (gồm định vị mã ghế) về máy của Ban tổ chức và An ninh sân vận động để xử lý đối tượng cầm vé giả đang ngồi trong sân.

---

## 3. Cấu trúc bảng SQLite nội bộ trên Mobile App (Schema)
Để phục vụ lưu trữ offline dưới máy Staff, SQLite sẽ khởi tạo 2 bảng dữ liệu tối giản sau:

```sql
-- Bảng lưu trữ danh sách vé hợp lệ được Pre-load phục vụ đối chiếu offline
CREATE TABLE IF NOT EXISTS LocalTickets (
    ticket_code TEXT PRIMARY KEY,
    is_checked_in INTEGER DEFAULT 0
);

-- Bảng lưu trữ lịch sử nhật ký quét để chờ đồng bộ lên Postgres
CREATE TABLE IF NOT EXISTS LocalCheckInLogs (
    ticket_code TEXT PRIMARY KEY,
    checkin_timestamp TEXT NOT NULL, -- Định dạng ISO8601 (YYYY-MM-DDTHH:mm:ss.sssZ)
    device_id TEXT NOT NULL,
    sync_status INTEGER DEFAULT 0
);
```
## 4. Kịch bản lỗi & Xử lý ngoại lệ
Lỗi sập kết nối giữa chừng khi đang Sync: Thiết bị đang gửi mảng JSON log lên API thì mạng bị ngắt quãng.
* Cách xử lý: Ứng dụng React Native chỉ cập nhật trạng thái sync_status = 1 hoặc xóa các bản ghi log trong SQLite sau khi và chỉ khi nhận được phản hồi HTTP 200 OK thành công hoàn toàn từ Server. Nếu kết nối bị ngắt, log vẫn được bảo toàn nguyên vẹn dưới máy để tự động gửi lại ở chu kỳ sau.
## 5. Ràng buộc
API Sync (/api/v1/checkin/sync) bắt buộc phải bọc trong một Database Transaction mức cô lập cao hoặc sử dụng cơ chế Khóa dòng (SELECT ... FOR UPDATE trên PostgreSQL) để chặn đứng tình trạng hai Background Worker cùng xử lý một mã vé trùng lặp tại một thời điểm, tránh Race Condition làm sai lệch kết quả phân xử.
## 6. Tiêu chí chấp nhận
Ở chế độ ngoại tuyến hoàn toàn, Mobile App phải thực thi quét, đối soát SQLite và kết luận hiển thị kết quả Xanh/Đỏ/Vàng trên màn hình thiết bị trong thời gian dưới 200ms.

Khi xảy ra kịch bản lật ngược trạng thái, PostgreSQL phải cập nhật chính xác quyền sở hữu hợp lệ cho bản ghi có timestamp nhỏ nhất, đồng thời log cảnh báo gian lận phải được ghi nhận thành công và gửi tín hiệu cảnh báo về thực địa.