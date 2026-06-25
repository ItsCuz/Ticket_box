# TicketBox Backend API

Hệ thống Backend cho nền tảng bán vé và check-in sự kiện TicketBox, xây dựng dựa trên [NestJS](https://nestjs.com/) và Prisma ORM.

## Yêu cầu hệ thống (Prerequisites)
Để chạy được hệ thống, máy tính của bạn cần cài đặt sẵn:
- **Node.js** (v18 trở lên)
- **PostgreSQL** (v14 trở lên)
- **Redis** (dùng cho Rate Limiter, Cache, Queue)
- **RabbitMQ** (dùng cho hệ thống Asynchronous Audit Logging)

## Hướng dẫn cài đặt (Installation)

1. **Clone repository và cài đặt thư viện:**
   ```bash
   cd backend
   npm install
   ```

2. **Thiết lập biến môi trường:**
   Tạo file cấu hình từ file mẫu `.env.example`:
   ```bash
   cp .env.example .env
   ```
   *Lưu ý: Bạn phải mở file `.env` và điều chỉnh lại các thông số kết nối Database, Redis, RabbitMQ cho đúng với môi trường local của bạn.*

3. **Khởi tạo Database & Seed dữ liệu:**
   Chạy các lệnh sau để tự động tạo schema database và đổ dữ liệu giả lập:
   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

4. **Chạy server:**
   ```bash
   npm run start:dev
   ```
   - API sẽ chạy tại: `http://localhost:3000/api/v1`
   - Tài liệu Swagger: `http://localhost:3000/api/docs`

---

## Thông tin Tài khoản Test (Seed Data)

Sau khi chạy lệnh `npx prisma db seed`, hệ thống đã tự động tạo ra một môi trường giả lập hoàn chỉnh (bao gồm sự kiện, vé, sơ đồ ghế, thanh toán và lịch sử quét vé). 
Dưới đây là danh sách các tài khoản cố định đã được tạo sẵn để bạn đăng nhập và test chức năng trên Frontend hoặc Mobile App:

- **Mật khẩu chung cho mọi tài khoản:** `Admin@123`

| Vai trò (Role) | Chức năng chính | Email đăng nhập |
| --- | --- | --- |
| **Admin** | Quản trị toàn hệ thống, quản lý user, duyệt sự kiện. | `admin@ticketbox.com` |
| **Organizer** | Tạo và quản lý sự kiện, cấu hình vé, xem thống kê. | `organizer@ticketbox.com` |
| **Customer** | Xem sự kiện, chọn ghế, đặt vé, thanh toán. | `customer@ticketbox.com` |
| **Staff** | Dùng Mobile App quét mã QR check-in khán giả. | `staff1@ticketbox.com` (từ 1 đến 5) |

*(Ngoài các tài khoản cố định trên, hệ thống còn sinh ngẫu nhiên thêm 50 Customers và 4 Organizers để phục vụ test phân trang. Bạn có thể tra cứu email của họ trong database).*

---

## Kiến trúc API Gateway & Security
Hệ thống được thiết kế theo chuẩn bảo mật và xử lý tải cao, áp dụng các kỹ thuật tiên tiến tại Gateway:
- **Dynamic Rate Limiting (Token Bucket)**: Chống DDoS, tự động chặn dải IP Spam, khóa tài khoản nghi ngờ xâm nhập, hỗ trợ thay đổi limit nóng qua biến môi trường.
- **Cache-Aside Pattern**: Giảm tải Database với bộ 3 cơ chế chống Cache Stampede (qua TTL Jitter), Cache Penetration (qua Null Marker), và Cache Breakdown (qua Mutex Lock).
- **Idempotency Control**: Ngăn chặn duplicate request (tránh lỗi double-charge khi thanh toán hoặc tạo trùng đơn hàng) qua `Idempotency-Key` kết hợp Payload Hash Signature.
- **Webhook Signature Protection**: Xác minh tính toàn vẹn của webhook gửi từ VNPay/MoMo bằng HMAC, và bảo vệ mạng bằng thư viện `ip-range-check` (lọc dải IP chuẩn CIDR).
- **Asynchronous Logging**: Đẩy Log Audit bất đồng bộ qua RabbitMQ với thời gian phản hồi `< 2ms` và tích hợp `Graceful Degradation` (tự động ghi file text cục bộ nếu RabbitMQ sập).
