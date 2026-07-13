# Báo Cáo Phân Tích Kỹ Thuật API Gateway
*(Cập nhật: Mới nhất sau khi hoàn thiện code)*

Tài liệu này liệt kê và phân tích chi tiết các kỹ thuật bảo vệ hệ thống đã được implement thành công tại tầng API Gateway của hệ thống TicketBox.

## 1. Rate Limiting (Giới hạn Lưu Lượng)
**Mô hình áp dụng:** Token Bucket (Thông qua Redis).
**Vị trí:** `RateLimiterMiddleware`.
**Phân tích kỹ thuật:**
- **Flexible Throttling:** Phân chia lưu lượng rạch ròi theo nghiệp vụ để chống nghẽn chéo:
  - `public-browse`: 100 req/s (Tải cao cho việc xem sự kiện).
  - `auth-login`: 10 req/s (Giới hạn thấp để chống brute-force mật khẩu).
  - `order` & `payment`: 2-3 req/s (Rất thấp để đảm bảo ổn định luồng checkout và payment gateway đối tác).
  - `default`: Áp dụng 50 req/s cho các route chưa được định nghĩa để làm "Lưới an toàn" (Safety Net), chống DDoS.
- **Dynamic Configuration:** Tốc độ làm đầy (Refill) và sức chứa (Capacity) được nạp động từ `.env`, hỗ trợ thay đổi cấu hình nóng (hot-reload) lúc sự kiện mở bán vé.
- **Bảo mật Chủ Động:**
  - `IP Blacklist`: Chặn ngay tại gateway các IP spam.
  - `Suspect Intruder`: Khóa tạm thời tài khoản có dấu hiệu khả nghi.
  - `Anti-Scalping (Suspect Spam)`: Khóa tài khoản sử dụng tool auto-click để spam tạo đơn ở endpoint `/orders`.

## 2. Authorization & Authentication
**Mô hình áp dụng:** Global Guards (JWT + RBAC).
**Vị trí:** `JwtAuthGuard`, `RbacGuard`.
**Phân tích kỹ thuật:**
- **Fail-Fast:** Middleware chặn các request không có JWT hoặc không đủ quyền truy cập ngay tại tầng mạng thay vì đẩy xuống Business Logic layer (Database), giúp bảo vệ Database không phải chịu tải xác thực vô ích.
- Áp dụng nguyên tắc `Least Privilege` thông qua custom decorator `@RequirePermissions()`.

## 3. Idempotency (Tính Lũy Đẳng)
**Mô hình áp dụng:** Redis Atomic Lock (SET NX) & Fingerprint Hashing.
**Vị trí:** `IdempotencyInterceptor`.
**Phân tích kỹ thuật:**
- **Ngăn chặn Double-Charge / Double-Booking:** Áp dụng bắt buộc cho `POST /orders` và `POST /payments/initiate` bằng Header `Idempotency-Key` (UUIDv4).
- **Phòng chống Replay Attack:** Body Payload của request được băm (hash sha256) làm vân tay (fingerprint) lưu kèm khóa. Nếu attacker lấy lại Idempotency-Key và thử gửi với payload khác, hệ thống sẽ từ chối.
- Tự động Cache kết quả trả về của một request đã thành công, để nếu UI có lỡ retry lại, gateway vẫn trả về data cũ không tính toán lại.

## 4. Cache-Aside Pattern Tiên Tiến
**Mô hình áp dụng:** Interceptor tích hợp 3 cơ chế bảo vệ phân tán.
**Vị trí:** `CacheAsideInterceptor`.
**Phân tích kỹ thuật:**
- **Chống Cache Stampede:** Ghi cache kèm thêm thông số `Jitter` (một khoảng thời gian ngẫu nhiên cộng thêm vào TTL) để các key không bao giờ hết hạn cùng một phần nghìn giây.
- **Chống Cache Penetration:** Hacker có thể cố tình gọi liên tục vào các ID sự kiện không tồn tại. Interceptor lưu chuỗi marker `__NULL__` thay vì để miss. Lần gọi sau, hệ thống trả về HTTP 404 từ Cache mà không xuống chọc DB.
- **Chống Cache Breakdown (Thundering Herd):** Sử dụng Mutex Lock (`acquireCacheLock`). Nếu cache hết hạn và hàng ngàn người cùng lúc yêu cầu tải lại, chỉ 1 thread được vào DB, các thread khác sleep đợi cache mới có.

## 5. Webhook Signature & IP Whitelisting
**Mô hình áp dụng:** HMAC Cryptography & CIDR IP Validation.
**Vị trí:** `WebhookSignatureGuard`.
**Phân tích kỹ thuật:**
- **HMAC SHA-256 / SHA-512:** Tính toán lại chữ ký điện tử từ Payload của MoMo/VNPAY và so sánh với chữ ký gửi đến, đảm bảo dữ liệu không bị thay đổi trên đường truyền (Man-in-the-middle).
- **IP Range Check:** Chỉ chấp nhận request từ các dải IP CIDR chuẩn của đối tác (ví dụ: `203.162.0.0/16`), lọc bỏ mọi server lạ gọi vào `/webhook`.

## 6. Asynchronous Audit Logging (Graceful Degradation)
**Mô hình áp dụng:** Non-blocking RabbitMQ Publisher.
**Vị trí:** `AuditService`.
**Phân tích kỹ thuật:**
- Tốc độ là yếu tố then chốt ở API Gateway. Thay vì Write Log bằng PostgreSQL trực tiếp làm chậm tốc độ <2ms của request, Gateway đẩy log lên Message Broker (`ticketbox.audit.exchange`).
- **Graceful Degradation:** Nếu RabbitMQ bị sập do quá tải, Service tự nhận biết và fallback xuống ghi Local Logger nội bộ (Fail-silent), request của người dùng vẫn tiếp tục mượt mà.
