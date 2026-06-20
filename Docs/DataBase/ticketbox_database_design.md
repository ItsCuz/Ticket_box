# TicketBox - PostgreSQL Database Design

## 1. Mục Tiêu Thiết Kế

Database dùng PostgreSQL làm nguồn dữ liệu chính cho TicketBox. Thiết kế tập trung vào 5 yêu cầu quan trọng:

- Quản lý concert, hạng vé, chỗ ngồi/slot bán vé và giới hạn số vé mỗi user được mua.
- Đảm bảo không oversell khi nhiều người mua cùng lúc.
- Lưu trạng thái order/payment rõ ràng để xử lý timeout, webhook về chậm và idempotency.
- Hỗ trợ QR e-ticket, check-in online/offline và xử lý duplicate scan.
- Hỗ trợ module admin, notification, AI Artist Bio và VIP guest CSV import.

PostgreSQL phù hợp vì cần transaction ACID, row-level locking, constraint, index và truy vấn thống kê doanh thu/check-in.

## 2. Tổng Quan Entity

```mermaid
erDiagram
    roles ||--o{ users : grants
    users ||--o{ concerts : organizes
    users ||--o{ orders : places
    concerts ||--o{ ticket_types : has
    ticket_types ||--o{ seats : contains
    orders ||--o{ order_items : includes
    ticket_types ||--o{ order_items : reserved_as
    seats ||--o{ order_items : selected_as
    orders ||--o{ payments : paid_by
    orders ||--o{ tickets : issues
    tickets ||--o{ checkin_events : scanned_by
    users ||--o{ checkin_events : staff_scans
    concerts ||--o{ artist_documents : has
    concerts ||--o{ vip_guests : invites
    guest_import_batches ||--o{ vip_guests : imports
    users ||--o{ notifications : receives
    users ||--o{ refresh_tokens : owns
```

## 3. Bảng Chính

### 3.1 `roles`

Lưu danh sách role của hệ thống theo mô hình RBAC.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `code` | `text` | Unique, ví dụ `AUDIENCE`, `ORGANIZER`, `STAFF`, `ADMIN` |
| `name` | `text` | Tên hiển thị của role |
| `description` | `text` | Mô tả quyền/ngữ cảnh sử dụng |
| `is_system` | `boolean` | Đánh dấu role mặc định của hệ thống |

Các role mặc định:

| Code | Ý nghĩa |
| --- | --- |
| `AUDIENCE` | Khán giả mua vé, xem vé của mình và thanh toán |
| `ORGANIZER` | Ban tổ chức tạo concert, cấu hình vé/layout và xem báo cáo |
| `STAFF` | Nhân sự soát vé tại cổng sự kiện |
| `ADMIN` | Quản trị viên hệ thống TicketBox |

Lý do tách bảng `roles`: hệ thống sử dụng RBAC nên role không nên hardcode hoàn toàn bằng enum trong `users`. Việc dùng bảng riêng giúp dễ mở rộng thêm role như `SUPER_ORGANIZER`, `SECURITY_STAFF` hoặc `SUPPORT_AGENT` mà không phải sửa kiểu dữ liệu enum trong database.

### 3.2 `users`

Lưu tài khoản người dùng và tham chiếu đến role hiện tại.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `email` | `citext` | Unique, không phân biệt hoa thường |
| `password_hash` | `text` | Lưu hash, không lưu plain password |
| `full_name` | `text` | Tên hiển thị |
| `phone` | `text` | Số điện thoại |
| `google_id` | `text` | Nullable. ID liên kết khi login qua Google |
| `totp_secret` | `text` | Nullable. Khóa bí mật cho Admin MFA |
| `role_id` | `uuid` | FK đến `roles.id` |
| `status` | `user_status` | `ACTIVE`, `DISABLED` |
| `created_at` | `timestamptz` | Thời gian tạo tài khoản |
| `updated_at` | `timestamptz` | Thời gian cập nhật gần nhất |

Lý do có `ADMIN`: để phân biệt người quản trị hệ thống với `ORGANIZER` của từng concert.

### 3.3 `concerts`

Lưu thông tin sự kiện/concert.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `organizer_id` | `uuid` | FK đến `users`, role organizer/admin |
| `title` | `text` | Tên concert |
| `artist_name` | `text` | Tên nghệ sĩ/nhóm nghệ sĩ |
| `artist_bio` | `text` | Kết quả AI sinh từ PDF |
| `venue_name` | `text` | Địa điểm |
| `starts_at` | `timestamptz` | Thời gian bắt đầu |
| `sales_starts_at` | `timestamptz` | Mở bán |
| `sales_ends_at` | `timestamptz` | Kết thúc bán |
| `status` | `concert_status` | `DRAFT`, `PUBLISHED`, `CANCELLED`, `FINISHED` |

### 3.4 `ticket_types`

Mỗi concert có nhiều hạng vé: SVIP, VIP, GA, CAT1, CAT2...

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK đến `concerts` |
| `code` | `text` | Ví dụ `SVIP`, `VIP`, `GA` |
| `name` | `text` | Tên hiển thị |
| `price` | `numeric(12,2)` | Giá vé |
| `total_quantity` | `integer` | Tổng số vé mở bán |
| `reserved_quantity` | `integer` | Số vé đang giữ trong order pending |
| `sold_quantity` | `integer` | Số vé đã thanh toán |
| `max_per_user` | `integer` | Giới hạn mua mỗi user |

Ràng buộc quan trọng:

- `reserved_quantity + sold_quantity <= total_quantity`
- `max_per_user > 0`
- `price >= 0`

Đây là bảng quan trọng để chống oversell theo từng hạng vé. Khi reserve vé, backend dùng transaction + atomic update:

```sql
UPDATE ticket_types
SET reserved_quantity = reserved_quantity + :quantity
WHERE id = :ticket_type_id
  AND reserved_quantity + sold_quantity + :quantity <= total_quantity;
```

Nếu số row update = 0 thì hết vé.

Trong phạm vi đồ án này, nhóm có thể quy ước **mọi hạng vé đều cho chọn chỗ**. Khi đó `ticket_types` thể hiện hạng giá/khu vực như SVIP, VIP, GA, CAT1, CAT2; còn `seats` thể hiện từng chỗ/slot có thể bán trong hạng đó. Với GA không có ghế vật lý, vẫn có thể tạo các slot ảo như `GA-0001`, `GA-0002` để user chọn hoặc để hệ thống tự assign.

### 3.5 `seats`

Dùng cho sơ đồ ghế SVG hoặc slot bán vé. Trong thiết kế này, mỗi ticket sau khi mua sẽ gắn với đúng một `seat_id`.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `ticket_type_id` | `uuid` | FK đến `ticket_types` |
| `seat_code` | `text` | Ví dụ `A-01`, `VIP-B12`, `GA-0001` |
| `svg_ref` | `text` | Id/path để frontend map với SVG |
| `status` | `seat_status` | `AVAILABLE`, `RESERVED`, `SOLD`, `BLOCKED` |

Khi user chọn chỗ, backend nên lock row bằng:

```sql
SELECT id
FROM seats
WHERE id = :seat_id AND status = 'AVAILABLE'
FOR UPDATE;
```

Sau đó update thành `RESERVED`.

### 3.6 `orders`

Lưu đơn đặt vé.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | FK đến `users` |
| `concert_id` | `uuid` | FK đến `concerts` |
| `status` | `order_status` | `PENDING`, `PAID`, `FAILED`, `EXPIRED`, `CANCELLED`, `REFUNDED` |
| `total_amount` | `numeric(12,2)` | Tổng tiền |
| `expires_at` | `timestamptz` | Pending hết hạn sau 5 phút |
| `idempotency_key` | `text` | Chìa khóa chống tạo order trùng |

Unique index:

- `(user_id, idempotency_key)` để cùng một user gửi lại request thì trả về order cũ.

### 3.7 `order_items`

Chi tiết từng loại vé/ghế trong order.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `order_id` | `uuid` | FK đến `orders` |
| `ticket_type_id` | `uuid` | FK đến `ticket_types` |
| `seat_id` | `uuid` | Bắt buộc, mỗi item ứng với một chỗ/slot |
| `quantity` | `integer` | Luôn bằng `1` trong thiết kế chọn chỗ cho từng vé |
| `unit_price` | `numeric(12,2)` | Giá tại thời điểm mua |
| `status` | `order_item_status` | `RESERVED`, `PAID`, `RELEASED`, `CANCELLED`, `REFUNDED` |

Ràng buộc:

- Mỗi dòng `order_items` ứng với đúng một vé và một `seat_id`.
- `quantity = 1`.
- Unique partial index trên `seat_id` khi item còn `RESERVED` hoặc `PAID` để một ghế chỉ nằm trong một order đang giữ/đã bán. Khi order hết hạn, item chuyển `RELEASED` nên ghế có thể được bán lại.

Quy ước lưu dữ liệu:

- Dù user mua nhiều vé cùng một hạng, mỗi vé vẫn có một dòng `order_items` riêng.
- Ví dụ user mua 3 vé VIP ghế `A-01`, `A-02`, `A-03` thì cùng một `order_id` sẽ có 3 dòng `order_items`, mỗi dòng trỏ đến một `seat_id` khác nhau.
- Ví dụ user mua 2 vé GA slot `GA-0001`, `GA-0002` thì cũng có 2 dòng `order_items`, không gom thành `quantity = 2`.

### 3.8 `payments`

Lưu mỗi lần giao dịch với MoMo/VNPAY giả lập.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `order_id` | `uuid` | FK đến `orders` |
| `provider` | `payment_provider` | `MOMO`, `VNPAY`, `MANUAL` |
| `provider_transaction_id` | `text` | Mã giao dịch từ cổng thanh toán |
| `amount` | `numeric(12,2)` | Số tiền |
| `status` | `payment_status` | `INITIATED`, `SUCCEEDED`, `FAILED`, `TIMEOUT`, `REFUNDED` |
| `raw_payload` | `jsonb` | Lưu webhook/redirect payload |

Unique index:

- `(provider, provider_transaction_id)` để webhook gửi lại nhiều lần không tạo payment trùng.

### 3.9 `tickets`

Vé điện tử sau khi order thanh toán thành công.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `order_id` | `uuid` | FK đến `orders` |
| `user_id` | `uuid` | Chủ vé |
| `concert_id` | `uuid` | Concert |
| `ticket_type_id` | `uuid` | Hạng vé |
| `seat_id` | `uuid` | Bắt buộc, chỗ/slot của vé |
| `qr_token_hash` | `text` | Hash của QR token, không lưu token plain |
| `status` | `ticket_status` | `VALID`, `SCANNED`, `CANCELLED`, `REFUNDED` |

QR nên sinh token random dài, chỉ lưu hash trong DB. Khi check-in, server hash token gửi lên rồi so sánh.

### 3.10 `checkin_devices`

Quản lý thiết bị soát vé.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `device_code` | `text` | Unique |
| `staff_id` | `uuid` | FK đến `users`, role staff |
| `concert_id` | `uuid` | Concert được phân công |
| `last_sync_at` | `timestamptz` | Lần sync gần nhất |

### 3.11 `checkin_events`

Lưu mỗi lần quét QR, cả online và offline sync lên.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `ticket_id` | `uuid` | FK đến `tickets` |
| `device_id` | `uuid` | FK đến `checkin_devices` |
| `staff_id` | `uuid` | FK đến `users` |
| `scanned_at` | `timestamptz` | Thời điểm quét trên thiết bị |
| `sync_batch_id` | `uuid` | Gom log offline trong một lần sync |
| `mode` | `checkin_mode` | `ONLINE`, `OFFLINE_SYNC` |
| `result` | `checkin_result` | `ACCEPTED`, `DUPLICATE`, `INVALID`, `CANCELLED` |

Ràng buộc quan trọng:

- Chỉ cho phép một event `ACCEPTED` trên mỗi `ticket_id` bằng partial unique index:

```sql
CREATE UNIQUE INDEX uq_one_accepted_checkin_per_ticket
ON checkin_events(ticket_id)
WHERE result = 'ACCEPTED';
```

Conflict rule: log nào được server accept trước thì vé chuyển `SCANNED`; log sau thành `DUPLICATE`.

### 3.12 `artist_documents`

Lưu PDF press kit và trạng thái AI processing.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK đến `concerts` |
| `file_url` | `text` | Nơi lưu PDF |
| `raw_text` | `text` | Text extract từ PDF |
| `status` | `processing_status` | `UPLOADED`, `PROCESSING`, `COMPLETED`, `FAILED` |
| `error_message` | `text` | Lỗi nếu có |

`concerts.artist_bio` lưu kết quả cuối cùng để frontend đọc nhanh.

### 3.13 `guest_import_batches` và `vip_guests`

Phục vụ import CSV khách mời VIP.

`guest_import_batches` lưu metadata mỗi lần import.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK đến `concerts` |
| `file_name` | `text` | Tên file CSV |
| `status` | `processing_status` | Trạng thái import |
| `total_rows` | `integer` | Tổng dòng |
| `success_rows` | `integer` | Dòng hợp lệ |
| `failed_rows` | `integer` | Dòng lỗi |
| `error_log_url` | `text` | Link `import-error.txt` |

`vip_guests` lưu từng khách mời.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK đến `concerts` |
| `import_batch_id` | `uuid` | FK đến batch |
| `email` | `citext` | Email khách |
| `phone` | `text` | Số điện thoại |
| `guest_code` | `text` | Mã khách mời |
| `status` | `guest_status` | `IMPORTED`, `TICKET_ISSUED`, `CHECKED_IN`, `CANCELLED` |

Unique:

- `(concert_id, guest_code)`
- `(concert_id, email)`

### 3.14 `notifications`

Lưu log notification để retry và audit.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | Nullable nếu gửi cho guest |
| `concert_id` | `uuid` | Nullable |
| `order_id` | `uuid` | Nullable |
| `channel` | `notification_channel` | `EMAIL`, `PUSH`, `SMS`, `ZALO` |
| `type` | `notification_type` | `TICKET_CONFIRMATION`, `REMINDER_24H`, `CONCERT_UPDATED`, `CONCERT_CANCELLED` |
| `status` | `notification_status` | `PENDING`, `SENT`, `FAILED` |
| `payload` | `jsonb` | Nội dung gửi |

### 3.15 `audit_logs`

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| id  | bigserial | Primary key. Kiểu số nguyên lớn tự tăng, tránh tràn bộ nhớ khi log tích tụ. |
| user_id | uuid | FK đến users, người thực hiện hành động. Để NULL nếu đăng nhập lỗi.|
| action_code | varchar(50) | NOT NULL. Mã hành động (Vd: USER_LOGIN_FAILED, TICKET_REFUNDED). |
| status | varchar(20) | NOT NULL. Trạng thái thực thi: SUCCESS hoặc FAILED. |
| payload | jsonb | NOT NULL. Lưu chi tiết ngữ cảnh request body hoặc thông tin cũ/mới. |
| ip_address | varchar(45) | NOT NULL. Địa chỉ IP của client (Hỗ trợ cả định dạng IPv4 và IPv6). |
| user_agent | text | Thông tin thiết bị/trình duyệt của client gửi request (Hỗ trợ chặn Bot/Tool). |
| created_at | timestamptz | DEFAULT NOW(). Thời gian chính xác Worker ghi nhận log theo chuẩn UTC. |

### 3.16 `refresh_tokens`

Lưu trữ và quản lý trạng thái của Refresh Token để triển khai cơ chế Refresh Token Rotation và chống trộm Token.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | FK đến `users` |
| `token_hash` | `text` | Giá trị mã hóa SHA-256 của Refresh Token |
| `is_revoked` | `boolean` | `true` nếu bị thu hồi do phát hiện trộm token hoặc user logout |
| `expires_at` | `timestamptz` | Thời điểm hết hạn của token (thường là 7 ngày) |
| `created_at` | `timestamptz` | Ngày sinh ra token |

## 4. Transaction Quan Trọng

### 4.1 Reserve vé không có ghế

1. Backend nhận request kèm `Idempotency-Key`.
2. Tạo transaction.
3. Kiểm tra idempotency theo `(user_id, idempotency_key)`.
4. Kiểm tra số vé user đã mua:
   - `tickets` status `VALID`/`SCANNED`
   - `orders` status `PENDING` chưa hết hạn
5. Atomic update `ticket_types.reserved_quantity`.
6. Tạo `orders` + `order_items`.
7. Commit.

### 4.2 Payment succeeded

1. Nhận webhook provider.
2. Insert `payments` với unique `(provider, provider_transaction_id)`.
3. Lock order `FOR UPDATE`.
4. Nếu order đã `PAID` thì trả về thành công cũ.
5. Nếu order còn `PENDING` và chưa expired:
   - update order `PAID`
   - trừ `reserved_quantity`
   - tăng `sold_quantity`
   - tạo row trong `tickets`
6. Nếu order expired thì chuyển xử lý refund/manual review tùy requirement.

### 4.3 Expire pending order

Worker chạy định kỳ:

1. Tìm order `PENDING` có `expires_at < now()`.
2. Lock order `FOR UPDATE SKIP LOCKED`.
3. Chuyển order thành `EXPIRED`.
4. Giảm `ticket_types.reserved_quantity`.
5. Nếu có ghế thì chuyển `seats.status` về `AVAILABLE`.

### 4.4 Check-in

1. Hash QR token client gửi lên.
2. Tìm ticket `VALID`.
3. Tạo `checkin_events` result `ACCEPTED`.
4. Unique partial index đảm bảo chỉ có một accepted check-in.
5. Nếu conflict unique index thì insert event `DUPLICATE`.

## 5. Index Cần Có

- `users(email)`
- `concerts(status, starts_at)`
- `ticket_types(concert_id)`
- `seats(ticket_type_id, status)`
- `orders(user_id, status, created_at)`
- `orders(status, expires_at)` cho worker expire.
- `order_items(order_id)`
- `payments(order_id)`, `payments(provider, provider_transaction_id)`
- `tickets(qr_token_hash)`, `tickets(user_id, concert_id)`, `tickets(concert_id, status)`
- `checkin_events(ticket_id)`, `checkin_events(device_id, scanned_at)`
- `vip_guests(concert_id, guest_code)`, `vip_guests(concert_id, email)`
- `notifications(status, scheduled_at)`
- `audit_logs(user_id, action_code)`, `audit_logs(created_at DESC)`, `audit_logs(ip_address, created_at) WHERE status = 'FAILED'`
- `refresh_tokens(token_hash)`, `refresh_tokens(user_id)`

## 6. Ghi Chú Cho Báo Cáo

Phần database design có thể giải thích ngắn gọn như sau:

> Nhóm sử dụng PostgreSQL làm primary database vì bài toán bán vé cần transaction ACID, row-level locking và constraint mạnh để tránh oversell. Các bảng `ticket_types`, `orders`, `order_items`, `payments`, `tickets` được thiết kế quanh luồng mua vé. Số lượng vé được kiểm soát bằng atomic update trên `ticket_types` và row lock trên `seats` nếu là vé có ghế. Payment webhook được chống lặp bằng unique transaction id và idempotency key. Offline check-in được xử lý bằng `checkin_events` và partial unique index chỉ cho phép một lần quét hợp lệ trên mỗi ticket.
