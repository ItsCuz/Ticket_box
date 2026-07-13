# TicketBox - Technical Design

## Kiến trúc tổng thể

TicketBox sử dụng kiến trúc web/backend tập trung, kết hợp background worker và cache để xử lý các tác vụ có tải cao hoặc không cần phản hồi đồng bộ.

Architectural style được chọn:

- API-first backend.
- Layered architecture cho backend nghiệp vụ.
- Event-driven/queue-based processing cho các tác vụ async như notification, CSV import, AI processing, payment reconcile và order expiration.
- Cache-aside với Redis cho dữ liệu đọc nhiều như danh sách concert, chi tiết concert và layout.
- PostgreSQL làm primary database để đảm bảo ACID transaction cho order, payment, ticket và check-in.

Các thành phần chính:

| Thành phần | Vai trò |
| --- | --- |
| Audience & Admin Web App | Giao diện cho khán giả mua vé và Organizer/Admin quản lý concert |
| Staff Mobile App | Giao diện quét QR, preload dữ liệu vé và sync log offline |
| API Gateway/Middleware | Xử lý rate limit, JWT authentication, RBAC authorization và request validation |
| Backend API | Xử lý nghiệp vụ chính: concert, layout, order, payment webhook, check-in, auth |
| Background Worker | Xử lý tác vụ async: gửi email, reminder, CSV import, AI bio, payment reconcile, expire order |
| PostgreSQL | Primary database lưu dữ liệu nhất quán |
| Redis | Cache, rate limiting, idempotency store, seat/slot temporary lock |
| Storage Volume/Object Storage | Lưu PDF, CSV, SVG layout, QR image hoặc error log |
| External Payment Gateway | MoMo/VNPAY giả lập hoặc production-like |
| AI Service | Gemini/OpenAI để sinh artist bio từ PDF |
| Email/Push Service | Gửi e-ticket, reminder và thông báo |

Luồng giao tiếp tổng quát:

```text
Web/Mobile Client
      ↓ HTTPS
API Gateway / Middleware
      ↓
Backend API
      ↓
PostgreSQL / Redis / Worker Queue
      ↓
External Services: Payment, AI, Email
```

## C4 Diagram

### Level 1 - System Context

Link diagram:

https://mermaid.ai/d/d7b8f0b1-40ed-46ac-8f04-0e7749e5729e

System context gồm:

- `Audience`: tìm concert, xem layout, chọn chỗ/slot, tạo order, thanh toán và nhận QR e-ticket.
- `Organizer`: tạo concert, cấu hình hạng vé/layout, upload PDF/CSV và xem dashboard.
- `Event Staff`: dùng mobile app để quét QR và sync log check-in.
- `Payment Gateway`: xử lý thanh toán qua MoMo/VNPAY.
- `AI Service`: xử lý PDF artist profile và sinh artist bio.
- `Email/Notification Service`: gửi e-ticket và reminder.
- `CSV Guest List Provider`: nguồn file CSV danh sách khách mời VIP từ đối tác hoặc nhãn hàng.

TicketBox là hệ thống trung tâm điều phối các actor và external system để đảm bảo luồng bán vé, thanh toán và check-in hoạt động nhất quán.

### Level 2 - Container

Link diagram:

https://mermaid.ai/d/ffe0fff0-5569-49bc-97f2-cbeedab809c9

Các container chính:

| Container | Công nghệ dự kiến | Vai trò |
| --- | --- | --- |
| Web Application | React/Next.js | UI cho Audience, Organizer và Admin |
| Staff Mobile App | React Native + SQLite | Quét QR online/offline, preload và sync log |
| API Gateway/Middleware | Node.js/Express/NestJS middleware | Rate limit, auth, RBAC, validation |
| Backend API | Node.js Express/NestJS | Xử lý nghiệp vụ đồng bộ |
| Background Worker | BullMQ/Node.js Worker | Xử lý queue và job nền |
| PostgreSQL | PostgreSQL 15 | Primary relational database |
| Redis | Redis Server | Cache, rate limit, idempotency, temporary lock |
| Storage | Local volume/Object storage | Lưu PDF, CSV, SVG, QR/error log |
| External Payment | MoMo/VNPAY | Thanh toán |
| External AI | Gemini/OpenAI | Sinh artist bio |
| Email/Push Provider | SMTP/FCM/API | Gửi notification |

Lưu ý thiết kế:

- C4 Level 2 chỉ mô tả container chính.
- Các module như Order, Concert, Payment Webhook, Check-in, Notification là component bên trong Backend API/Worker.
- Redis key chi tiết và Lua script nên được mô tả trong phần cơ chế bảo vệ hệ thống, không cần đưa quá sâu vào C4 Level 2.

## High-Level Architecture Diagram

Link diagram:

https://mermaid.ai/d/3e8640a8-acfa-43e7-8896-3242a311e946

High-level architecture tập trung vào luồng dữ liệu và các điểm tích hợp quan trọng:

- Web App gọi backend qua HTTPS.
- Staff Mobile App có SQLite local để hỗ trợ offline check-in.
- API Gateway kiểm soát rate limit, JWT authentication và RBAC.
- Backend API xử lý request nghiệp vụ chính.
- Redis hỗ trợ cache concert/layout, idempotency, rate limiting và temporary seat lock.
- PostgreSQL lưu dữ liệu nguồn chính cho concert, order, ticket, payment, check-in và user.
- Background Worker xử lý các tác vụ async như gửi mail, import CSV, AI processing và expire order.
- Payment Gateway, AI Service và Email Service là các hệ thống ngoài.

Các luồng quan trọng:

| Luồng | Mô tả |
| --- | --- |
| Concert browsing | Web đọc danh sách/chi tiết concert từ cache hoặc DB |
| Seat layout | Web lấy layout từ Redis cache, cache miss thì query PostgreSQL |
| Order reservation | Backend lock seat/slot, tạo order pending và giữ chỗ |
| Payment webhook | Payment Gateway gửi webhook, backend finalize order và tạo ticket |
| Notification | Worker gửi email/app notification sau khi ticket issued |
| Offline check-in | Mobile preload vé hợp lệ vào SQLite, sync log khi có mạng |
| AI Artist Bio | Worker extract PDF text và gọi AI service để sinh bio |
| CSV VIP Guest | Worker import CSV theo batch, validate từng dòng và ghi error log |

## Thiết kế cơ sở dữ liệu

Database chính: PostgreSQL.

Lý do lựa chọn:

- Bài toán order/payment/ticket cần ACID transaction.
- Cần row-level locking để chống tranh chấp seat/slot.
- Cần constraint và unique index để ngăn dữ liệu không hợp lệ.
- Cần truy vấn thống kê doanh thu, số vé bán, check-in theo concert.

Tài liệu chi tiết:

- `Docs/blueprint/database/ticketbox_database_design.md`
- `Docs/blueprint/database/ticketbox_schema_postgresql.sql`

Các entity chính:

| Entity | Vai trò |
| --- | --- |
| `users` | Tài khoản và role |
| `concerts` | Thông tin concert |
| `ticket_types` | Hạng vé/khu vực |
| `seats` | Chỗ/slot bán vé |
| `orders` | Đơn hàng |
| `order_items` | Từng vé trong đơn, mỗi item gắn một `seat_id` |
| `payments` | Giao dịch thanh toán |
| `tickets` | QR e-ticket sau khi thanh toán thành công |
| `checkin_devices` | Thiết bị staff |
| `checkin_events` | Log quét vé online/offline |
| `artist_documents` | PDF và trạng thái AI processing |
| `guest_import_batches` | Metadata import CSV |
| `vip_guests` | Khách mời VIP |
| `notifications` | Log gửi thông báo |

Nguyên tắc quan trọng:

- Mỗi ticket luôn gắn với một `seat_id`.
- Với GA hoặc khu vực không có ghế vật lý, hệ thống tạo slot ảo như `GA-0001`.
- Order pending giữ seat/slot trong thời gian giới hạn.
- Payment thành công mới tạo ticket.
- Check-in chỉ cho phép một event `ACCEPTED` trên mỗi ticket.

## Thiết kế kiểm soát truy cập

Tài liệu chi tiết:

- `Docs/blueprint/supporting/access-control-design.md`

Hệ thống sử dụng mô hình **Role-Based Access Control (RBAC)** kết hợp ownership validation.

RBAC được dùng để tách rõ:

- User là người sử dụng hệ thống.
- Role là nhóm quyền nghiệp vụ như `AUDIENCE`, `ORGANIZER`, `STAFF`, `ADMIN`.
- Permission là hành động cụ thể được phép thực hiện, ví dụ `event:create`, `ticket:reserve`, `attendee:checkin`.

Mô hình tổng quát:

```text
User -> Role -> Permissions
```

Trong database, role được lưu bằng bảng riêng `roles` thay vì hardcode trực tiếp trong enum của bảng `users`.

```text
roles
  id
  code
  name
  description
  is_system

users
  id
  email
  password_hash
  role_id -> roles.id
```

Lý do tách bảng `roles`:

- Phù hợp với mô hình RBAC.
- Dễ mở rộng thêm role mới mà không cần sửa enum database.
- Giúp tài liệu access control và database design thống nhất với nhau.
- Cho phép các role hệ thống như `AUDIENCE`, `ORGANIZER`, `STAFF`, `ADMIN` được seed sẵn khi khởi tạo database.

Các role:

| Role | Mô tả |
| --- | --- |
| `GUEST` | Người chưa đăng nhập, không lưu trong bảng `users` |
| `AUDIENCE` | Người mua vé |
| `ORGANIZER` | Ban tổ chức/đơn vị chủ quản concert |
| `STAFF` | Nhân sự soát vé |
| `ADMIN` | Quản trị viên hệ thống |

Permission được kiểm tra ở backend thông qua middleware. Với phạm vi đồ án, permission có thể được khai báo trong source code/config theo từng role. Nếu cần mở rộng sau này, hệ thống có thể bổ sung thêm bảng `permissions` và `role_permissions`.

Ví dụ permission theo role:

| Role | Permission tiêu biểu |
| --- | --- |
| `GUEST` | `event:view`, `event:detail:view`, `ticket:price:view` |
| `AUDIENCE` | `ticket:reserve`, `ticket:buy`, `ticket:view_own`, `payment:create` |
| `ORGANIZER` | `event:create`, `event:update_own`, `event:config_layout`, `ticket:view_sales_own`, `document:upload` |
| `STAFF` | `attendee:scan_ticket`, `attendee:checkin`, `staff:sync_data` |
| `ADMIN` | `user:manage`, `event:manage_all`, `report:view`, `organizer:approve` |

Authorization flow:

```text
Client Request
      ↓
Authentication Middleware - Verify JWT
      ↓
RBAC Authorization Middleware - Check permission
      ↓
Ownership Validation - Check resource scope
      ↓
Business Logic
```

Ví dụ ownership:

- Audience chỉ xem order của chính mình.
- Organizer chỉ sửa concert có `organizer_id` của mình.
- Staff chỉ check-in concert được phân công.
- Admin có quyền toàn hệ thống.

JWT strategy:

- Access token TTL ngắn, ví dụ 15 phút.
- Refresh token lưu bằng HttpOnly Secure Cookie.
- Refresh token rotation để giảm replay attack.
- Admin yêu cầu MFA.
- Staff có thể ràng buộc với device ID.

## Thiết kế các cơ chế bảo vệ hệ thống

Tài liệu chi tiết:

- `Docs/blueprint/supporting/system-protection-mechanisms.md`

### Kiểm soát tải đột biến

Giải pháp: Token Bucket rate limiting tại API Gateway.

Mục tiêu:

- Cho phép burst ngắn hợp lệ khi mở bán.
- Giới hạn request rate trung bình.
- Bảo vệ backend và database connection pool.
- Hạn chế bot/scalper spam request.

Ngưỡng đề xuất:

- Public browsing API: giới hạn theo IP.
- Reserve/order API: giới hạn chặt hơn theo `user_id + concert_id`.
- Login API: giới hạn theo IP và email để chống brute force.

### Xử lý cổng thanh toán không ổn định

Giải pháp:

- Circuit Breaker.
- Timeout ngắn.
- Retry với exponential backoff và jitter.
- Async reconcile khi gateway timeout.
- Idempotency cho webhook/payment request.

Mục tiêu:

- Không để lỗi payment gateway làm sập luồng xem concert hoặc tạo order.
- Không retry vô hạn.
- Không phát hành vé nếu trạng thái payment chưa chắc chắn.
- Có cơ chế đối soát khi response bị mất nhưng tiền có thể đã bị trừ.

### Chống trừ tiền hai lần

Giải pháp:

- `Idempotency-Key` cho request tạo order/payment.
- Unique transaction id cho webhook provider.
- Redis lưu trạng thái request nhanh.
- PostgreSQL unique constraint là lớp bảo vệ cuối cùng.

Luồng xử lý:

```text
Request có Idempotency-Key
      ↓
Kiểm tra key trong Redis/DB
      ↓
Nếu chưa có: xử lý request
Nếu đang xử lý: trả Processing/Conflict
Nếu đã thành công: trả kết quả cũ
Nếu payload khác: trả Conflict
```

### Caching

Đối tượng cần cache:

- Danh sách concert public.
- Chi tiết concert.
- Layout seat/slot.
- Ticket type summary và số lượng còn lại.

Chiến lược:

- Cache-aside cho concert detail/list.
- TTL ngắn cho layout vì trạng thái seat thay đổi liên tục.
- Invalidate cache khi seat chuyển `AVAILABLE`, `RESERVED`, `SOLD`, `BLOCKED`.
- Dùng random TTL jitter để giảm cache avalanche.

### Seat/Slot consistency

Giải pháp:

- Redis temporary lock để giảm tranh chấp trong peak traffic.
- PostgreSQL transaction và row lock là source of truth.
- Lock seat theo thứ tự ổn định để giảm deadlock.
- Order pending hết hạn phải giải phóng seat.

Ràng buộc:

- Một seat/slot không thể được giữ bởi hai order active.
- Một ticket chỉ được phát hành sau khi order `PAID`.
- Một seat/slot `SOLD` không được quay lại `AVAILABLE` nếu không có refund/cancel policy rõ ràng.

### Bot protection và anti-scalping

Giải pháp:

- Rate limiting theo IP/user/event.
- CAPTCHA hoặc step-up challenge tại endpoint giữ chỗ.
- Giới hạn số vé mỗi user theo hạng vé.
- Theo dõi hành vi bất thường như gửi reserve request quá dày.
- Có thể cooldown tài khoản trước khi khóa hẳn để tránh ảnh hưởng user thật.

### Offline check-in

Giải pháp:

- QR e-ticket có token/hash hoặc chữ ký để chống giả mạo.
- Staff Mobile App preload danh sách vé hợp lệ trước sự kiện.
- SQLite local lưu ticket valid và log quét offline.
- Khi có mạng, app sync log về backend.
- Backend xử lý conflict theo nguyên tắc chỉ một check-in hợp lệ trên mỗi ticket.

Ràng buộc:

- Local DB cần được mã hóa.
- Log offline cần có timestamp, device ID và staff ID.
- Server vẫn là nguồn quyết định cuối cùng khi sync.

## Các quyết định kỹ thuật quan trọng (ADR)

### ADR 1: PostgreSQL vs NoSQL

Quyết định: chọn PostgreSQL.

Lý do:

- Order/payment/ticket cần ACID transaction.
- Cần constraint để chống oversell và duplicate check-in.
- Cần query thống kê doanh thu/check-in.

Đánh đổi:

- Cần tối ưu index và connection pool.
- Cần dùng Redis/cache để giảm tải đọc trong peak traffic.

### ADR 2: Redis cho cache, rate limiting và temporary lock

Quyết định: dùng Redis.

Lý do:

- Redis phù hợp cho dữ liệu ngắn hạn, TTL và atomic operation.
- Giúp giảm tải PostgreSQL khi mở bán.
- Hỗ trợ Token Bucket và idempotency store nhanh.

Đánh đổi:

- Redis không phải source of truth cuối cùng cho order/ticket.
- Cần fallback về PostgreSQL constraint khi Redis mất key hoặc bị restart.

### ADR 3: JWT + Refresh Token

Quyết định: dùng JWT access token ngắn hạn và refresh token rotation.

Lý do:

- Phù hợp SPA/mobile app.
- Stateless cho API request.
- Refresh token rotation giảm rủi ro token replay.

Đánh đổi:

- Permission trong access token có thể stale trong thời gian TTL.
- Cần cơ chế revoke session/token version nếu muốn thu hồi quyền ngay.

### ADR 4: Queue/Worker cho tác vụ async

Quyết định: dùng background worker.

Lý do:

- Email, reminder, CSV import, AI bio và payment reconcile không nên block request chính.
- Giảm latency cho user.
- Dễ retry khi external service lỗi.

Đánh đổi:

- Cần theo dõi job status và retry policy.
- Cần đảm bảo job idempotent.

### ADR 5: Mỗi vé gắn một seat/slot

Quyết định: mọi hạng vé đều có seat/slot, kể cả GA bằng slot ảo.

Lý do:

- User mua nhiều vé vẫn chọn được chỗ riêng cho từng vé.
- Dễ quản lý QR ticket và check-in.
- Dễ chống bán trùng vì mỗi vé map tới một `seat_id`.

Đánh đổi:

- GA cần sinh nhiều slot ảo.
- Layout data có thể lớn, cần cache và pagination/chunk nếu concert cực lớn.
