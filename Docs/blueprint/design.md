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

### ADR 6: JWT + Refresh Token Rotation vs Server-side Session

**Trạng thái:** Accepted.

**Bối cảnh:** TicketBox có Web App và Staff Mobile App cùng truy cập một Backend API. Hệ thống cần xác thực stateless cho request thường xuyên, nhưng vẫn phải hỗ trợ đăng xuất, thu hồi phiên và phát hiện refresh token bị tái sử dụng.

**Các phương án được xem xét:**

1. **Server-side session:** Server lưu toàn bộ session và client chỉ giữ session ID trong cookie.
2. **JWT access token dài hạn:** Mỗi request tự xác thực bằng chữ ký JWT, không cần refresh token.
3. **JWT access token ngắn hạn + refresh token rotation:** Access token dùng cho API; refresh token được xoay vòng và lưu trạng thái thu hồi ở server.

**Quyết định:** Chọn JWT access token ngắn hạn kết hợp refresh token rotation.

- Access token chứa định danh, role và permission để `JwtAuthGuard`/`RbacGuard` kiểm tra nhanh.
- Web giữ access token trong memory store; refresh token được gửi bằng cookie `HttpOnly`, `SameSite=Lax`, bật `Secure` ở production.
- Backend chỉ lưu SHA-256 hash của refresh token trong bảng `refresh_tokens`, không lưu token thô.
- Mỗi lần refresh sẽ thu hồi token cũ và phát hành token mới. Nếu token đã thu hồi bị dùng lại ngoài grace period, hệ thống thu hồi toàn bộ phiên của user và phát sự kiện cảnh báo bảo mật.

**Lý do chọn:**

- Phù hợp đồng thời với SPA và mobile client.
- API có thể xác thực phần lớn request mà không phải đọc session store.
- Refresh token có trạng thái server-side giúp đăng xuất và thu hồi phiên tốt hơn JWT hoàn toàn stateless.
- Không dùng JWT dài hạn vì khi token bị lộ, thời gian khai thác sẽ quá dài và khó thu hồi ngay.

**Đánh đổi và hệ quả:**

- Permission trong access token có thể cũ cho đến khi token hết TTL; thay đổi quyền khẩn cấp cần blacklist JWT hoặc thu hồi phiên.
- Refresh endpoint và bảng `refresh_tokens` trở thành thành phần stateful cần index, cleanup token hết hạn và giám sát reuse.
- Cookie refresh token yêu cầu CORS credentials và cấu hình HTTPS/cookie chính xác khi triển khai khác domain.
- Server-side session đơn giản hơn cho ứng dụng web thuần, nhưng tăng truy vấn session store và gây phụ thuộc mạnh hơn vào một kho session dùng chung khi scale ngang.

**Kiểm chứng trong code:**

- `backend/src/modules/auth/auth.service.ts`
- `backend/src/modules/auth/auth.controller.ts`
- `backend/prisma/schema.prisma` (`refresh_tokens`)
- `frontend/src/stores/auth.store.ts`

### ADR 7: RabbitMQ vs Kafka vs Redis-backed Queue

**Trạng thái:** Accepted.

**Bối cảnh:** Audit log, email e-ticket và notification không được làm tăng latency của login/payment. Hệ thống cần publish/consume bất đồng bộ, xác nhận message, retry và tách lỗi giữa request chính với external service.

**Các phương án được xem xét:**

| Phương án | Ưu điểm | Hạn chế trong phạm vi TicketBox |
| --- | --- | --- |
| RabbitMQ | Routing linh hoạt, ACK/NACK, durable queue, persistent message, dead-letter exchange; phù hợp job/event nghiệp vụ | Phải vận hành thêm broker và giám sát queue; không mạnh về replay lịch sử dài hạn |
| Kafka | Throughput lớn, partition và replay event log tốt | Hạ tầng và vận hành nặng so với quy mô đồ án; consumer semantics phức tạp hơn nhu cầu email/audit |
| Redis-backed Queue/BullMQ | Dễ dùng vì hệ thống đã có Redis; phù hợp background job đơn giản | Trộn cache/lock/rate-limit với queue làm tăng blast radius; độ bền phụ thuộc cấu hình Redis persistence |
| Gọi đồng bộ trực tiếp | Ít thành phần, dễ debug | Email/audit lỗi hoặc timeout sẽ kéo chậm và làm thất bại request chính |

**Quyết định:** Chọn RabbitMQ cho event audit và notification; scheduler nội bộ chỉ tạo job, còn công việc có thể chậm hoặc lỗi độc lập được đẩy qua queue/consumer.

**Lý do chọn:**

- Phù hợp mô hình command/event của email, push notification và audit hơn event streaming quy mô lớn.
- Exchange/routing key cho phép mở rộng thêm consumer mà không sửa publisher.
- Durable queue, persistent message, ACK/NACK và dead-letter exchange hỗ trợ retry và cô lập message lỗi.
- RabbitMQ Management UI đủ để nhóm quan sát queue, consumer và message trong lúc demo.

**Đánh đổi và hệ quả:**

- Broker là một dependency ngoài; cần health check, reconnect và theo dõi queue depth.
- Publisher phải gắn event ID/idempotency key vì message có thể được giao lại ít nhất một lần.
- Consumer phải idempotent; chỉ ACK sau khi xử lý thành công, còn lỗi tạm thời phải retry có giới hạn trước khi chuyển dead-letter queue.
- TicketBox không có khả năng replay lịch sử dài hạn như Kafka. Nếu sau này cần event sourcing/analytics streaming lớn, quyết định này phải được xem xét lại.
- Khi RabbitMQ không khả dụng, audit fallback xuống local logger; notification fallback sang direct dispatch. Request nghiệp vụ chính không phụ thuộc tuyệt đối vào broker, nhưng hệ thống phải phát cảnh báo để tránh fallback kéo dài.

**Kiểm chứng trong code:**

- `backend/src/core/audit/audit.service.ts`
- `backend/src/core/audit/audit.consumer.ts`
- `backend/src/core/notification/notification-queue.service.ts`
- `backend/src/core/notification/notification.consumer.ts`
- `docker-compose.yml` (`rabbitmq`)

### ADR 8: Hybrid Locking cho đặt vé dưới tải đồng thời

**Trạng thái:** Accepted.

**Bối cảnh:** Khi nhiều customer chọn cùng ghế hoặc cùng user gửi nhiều request mua vé, hệ thống phải phản hồi nhanh nhưng vẫn bảo đảm không oversell. Redis có tốc độ cao nhưng không phải source of truth; PostgreSQL bảo đảm transaction nhưng giữ lock quá lâu sẽ làm giảm throughput.

**Các phương án được xem xét:**

1. **Chỉ Redis distributed lock:** Fast-fail tốt nhưng có rủi ro mất lock khi Redis restart, TTL hết giữa transaction hoặc cache và database lệch nhau.
2. **Chỉ PostgreSQL pessimistic locking:** `SELECT ... FOR UPDATE` bảo vệ dữ liệu gốc mạnh, nhưng mọi request cạnh tranh đều chiếm connection và chờ trong transaction.
3. **Optimistic locking:** Thêm cột `version`, cập nhật với điều kiện version cũ và retry khi conflict. Phù hợp dữ liệu ít tranh chấp nhưng gây nhiều retry ở thời điểm mở bán vé cuối.
4. **Hybrid Redis + PostgreSQL:** Redis loại request thua sớm; PostgreSQL transaction và row lock quyết định kết quả cuối cùng.

**Quyết định:** Dùng chiến lược hybrid theo hai lớp.

1. Backend lấy Redis lock theo `seat_id` bằng Lua check-and-set nguyên tử, owner là `user_id`, TTL 300 giây.
2. Chỉ request lấy được toàn bộ Redis lock mới mở PostgreSQL transaction.
3. Transaction khóa row user và các seat bằng `SELECT ... FOR UPDATE`, đọc lại trạng thái ghế và giới hạn `max_per_user`.
4. Chỉ khi mọi seat còn `AVAILABLE`, hệ thống mới tạo order/order item và chuyển ghế sang `RESERVED`.
5. Khi transaction lỗi, Redis lock đã lấy phải được giải phóng; khi order hết hạn, job expiration trả ghế về trạng thái bán được.

**Lý do chọn:**

- Redis tạo cơ chế fast-fail, giảm số transaction phải chờ trong PostgreSQL lúc cao điểm.
- PostgreSQL là hàng rào nhất quán cuối cùng nếu Redis mất key, restart hoặc hai request vượt qua ở các thời điểm khác nhau.
- Pessimistic row lock phù hợp vùng dữ liệu có contention cao và transaction ngắn như giữ ghế/giới hạn vé.
- Optimistic locking vẫn có thể dùng cho cập nhật ít tranh chấp như metadata concert, nhưng không được chọn làm cơ chế chính cho vé cuối.

**Đánh đổi và hệ quả:**

- Phải quản lý hai loại lock và bảo đảm thứ tự lấy lock nhất quán để tránh deadlock.
- TTL Redis phải dài hơn thời gian transaction nhưng không được dài hơn thời gian giữ ghế nghiệp vụ.
- Release lock an toàn cần compare-and-delete theo owner bằng Lua; xóa key trực tiếp có thể xóa nhầm lock mới nếu lock cũ đã hết TTL rồi được cấp lại.
- Raw SQL `FOR UPDATE` phải dùng parameter binding thay vì nối chuỗi ID để giảm rủi ro injection và lỗi escape.
- Cần concurrency test chứng minh hai request cùng ghế chỉ có một request thành công và request còn lại nhận `409 Conflict`/`SEAT_NOT_AVAILABLE`.

**Kiểm chứng trong code:**

- `backend/src/core/redis/redis.service.ts`
- `backend/src/core/redis/redis-keys.constants.ts`
- `backend/src/modules/customer/order/order.service.ts`
- `backend/src/modules/customer/order/tests/concurrent-seat-booking.spec.ts`
- `backend/src/modules/customer/order/tests/concurrent-ticket-limit.spec.ts`
