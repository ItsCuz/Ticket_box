# TicketBox - Thiết Kế Cơ Sở Dữ Liệu PostgreSQL

## 1. Mục Tiêu Thiết Kế

TicketBox sử dụng PostgreSQL làm cơ sở dữ liệu chính. Thiết kế hiện tại được sinh và quản lý bằng Prisma Migration, đồng thời đã được triển khai trên database `ticketbox` trong Docker.

Database tập trung vào các nhóm nghiệp vụ chính:

- Quản lý người dùng, vai trò và refresh token theo mô hình RBAC.
- Quản lý sự kiện/concert, nghệ sĩ, ảnh hiển thị, sơ đồ tổng quan và trạng thái duyệt.
- Quản lý hạng vé, khu vực `SEATING`/`STANDING`, ghế/slot và giới hạn mua theo người dùng.
- Quản lý order, thanh toán, e-ticket QR và check-in online/offline.
- Hỗ trợ Organizer import VIP guest CSV, tạo Artist Bio bằng AI và xem báo cáo.
- Hỗ trợ notification, audit log, yêu thích sự kiện và cấu hình hệ thống.

PostgreSQL phù hợp với bài toán này vì hệ thống cần transaction ACID, khóa dòng khi đặt vé, foreign key, unique index, truy vấn thống kê doanh thu/check-in và lưu dữ liệu JSON cho notification/payment payload.

## 2. Trạng Thái Database Hiện Tại

Database live hiện tại đang được tạo từ:

- `backend/prisma/schema.prisma`
- Migration `20260626081645_init_clean`
- Migration `20260627062938_re_create` là no-op để giữ lịch sử migration

Database có 21 bảng nghiệp vụ và 1 bảng nội bộ của Prisma:

| Nhóm | Bảng |
| --- | --- |
| Auth/RBAC | `roles`, `users`, `refresh_tokens` |
| Event/Organizer | `concerts`, `ticket_types`, `seats`, `artists`, `concert_artists` |
| Order/Payment/Ticket | `orders`, `order_items`, `payments`, `tickets` |
| Check-in | `checkin_devices`, `checkin_events` |
| AI/VIP/Notification | `artist_documents`, `guest_import_batches`, `vip_guests`, `notifications` |
| Audit/Khác | `audit_logs`, `user_favorites`, `system_settings` |
| Prisma | `_prisma_migrations` |

## 3. Enum

| Enum | Giá trị |
| --- | --- |
| `UserStatus` | `ACTIVE`, `DISABLED` |
| `KycStatus` | `PENDING`, `VERIFIED`, `REJECTED` |
| `EventCategory` | `CONCERT`, `SPORTS`, `THEATER`, `FESTIVAL` |
| `TicketZoneType` | `SEATING`, `STANDING` |
| `ConcertStatus` | `DRAFT`, `PENDING_REVIEW`, `PUBLISHED`, `SUSPENDED`, `CANCELLED`, `FINISHED` |
| `SeatStatus` | `AVAILABLE`, `RESERVED`, `SOLD`, `BLOCKED` |
| `OrderStatus` | `PENDING`, `PAID`, `FAILED`, `EXPIRED`, `CANCELLED`, `REFUNDED` |
| `OrderItemStatus` | `RESERVED`, `PAID`, `RELEASED`, `CANCELLED`, `REFUNDED` |
| `PaymentProvider` | `MOMO`, `VNPAY`, `MANUAL` |
| `PaymentStatus` | `INITIATED`, `SUCCEEDED`, `FAILED`, `TIMEOUT`, `REFUNDED` |
| `TicketStatus` | `VALID`, `SCANNED`, `CANCELLED`, `REFUNDED` |
| `CheckinMode` | `ONLINE`, `OFFLINE_SYNC` |
| `CheckinResult` | `ACCEPTED`, `DUPLICATE`, `INVALID`, `CANCELLED` |
| `ProcessingStatus` | `UPLOADED`, `PROCESSING`, `COMPLETED`, `FAILED` |
| `GuestStatus` | `IMPORTED`, `TICKET_ISSUED`, `CHECKED_IN`, `CANCELLED` |
| `NotificationChannel` | `EMAIL`, `PUSH`, `SMS`, `ZALO`, `IN_APP` |
| `NotificationType` | `TICKET_CONFIRMATION`, `REMINDER_24H`, `CONCERT_UPDATED`, `CONCERT_CANCELLED`, `SYSTEM_MESSAGE`, `ACCOUNT_UPDATE` |
| `NotificationStatus` | `PENDING`, `SENT`, `FAILED` |
| `AuditLogStatus` | `SUCCESS`, `FAILED` |

## 4. Tổng Quan Quan Hệ

```mermaid
erDiagram
    roles ||--o{ users : grants
    users ||--o{ refresh_tokens : owns
    users ||--o{ concerts : organizes
    users ||--o{ orders : places
    users ||--o{ tickets : owns
    users ||--o{ user_favorites : favorites
    users ||--o{ artist_documents : uploads
    users ||--o{ guest_import_batches : uploads
    users ||--o{ audit_logs : creates

    concerts ||--o{ ticket_types : has
    concerts ||--o{ orders : receives
    concerts ||--o{ tickets : issues
    concerts ||--o{ checkin_devices : assigns
    concerts ||--o{ artist_documents : has
    concerts ||--o{ guest_import_batches : imports
    concerts ||--o{ vip_guests : invites
    concerts ||--o{ notifications : triggers
    concerts ||--o{ concert_artists : includes
    concerts ||--o{ user_favorites : saved_by

    artists ||--o{ concert_artists : performs
    ticket_types ||--o{ seats : contains
    ticket_types ||--o{ order_items : reserved_as
    ticket_types ||--o{ tickets : issued_as
    seats ||--o{ order_items : selected_as
    seats ||--o{ tickets : printed_on

    orders ||--o{ order_items : includes
    orders ||--o{ payments : paid_by
    orders ||--o{ tickets : issues
    orders ||--o{ notifications : triggers
    tickets ||--o{ checkin_events : scanned_by
    tickets ||--o{ vip_guests : issued_to
    checkin_devices ||--o{ checkin_events : records
    guest_import_batches ||--o{ vip_guests : imports
```

## 5. Bảng Dữ Liệu

### 5.1 `roles`

Lưu danh sách role hệ thống theo mô hình RBAC.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `code` | `text` | Unique. Ví dụ `AUDIENCE`, `ORGANIZER`, `STAFF`, `ADMIN` |
| `name` | `text` | Tên hiển thị |
| `description` | `text` | Nullable |
| `is_system` | `boolean` | Mặc định `true` |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Quan hệ:

- `roles` 1-n `users`

Index/unique:

- `roles_code_key` trên `code`

### 5.2 `users`

Lưu tài khoản người dùng.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `email` | `varchar(255)` | Unique |
| `password_hash` | `text` | Hash mật khẩu |
| `full_name` | `text` | Tên hiển thị |
| `phone` | `text` | Nullable |
| `google_id` | `text` | Nullable |
| `totp_secret` | `text` | Nullable |
| `avatar_url` | `text` | Nullable |
| `role_id` | `uuid` | FK đến `roles.id`, mặc định audience role |
| `status` | `UserStatus` | Mặc định `ACTIVE` |
| `kyc_status` | `KycStatus` | Mặc định `VERIFIED` |
| `ban_reason` | `text` | Nullable |
| `banned_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Quan hệ:

- `users` n-1 `roles`
- `users` 1-n `concerts`, `orders`, `tickets`, `checkin_devices`, `checkin_events`, `artist_documents`, `guest_import_batches`, `notifications`, `audit_logs`, `refresh_tokens`, `user_favorites`

Index/unique:

- `users_email_key` trên `email`
- `users_role_id_idx` trên `role_id`

### 5.3 `refresh_tokens`

Lưu refresh token dạng hash để hỗ trợ refresh token rotation và revoke token.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | FK đến `users.id`, cascade delete |
| `token_hash` | `text` | Unique |
| `is_revoked` | `boolean` | Mặc định `false` |
| `expires_at` | `timestamptz` | Thời điểm hết hạn |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Index/unique:

- `refresh_tokens_token_hash_key`
- `refresh_tokens_user_id_idx`
- `refresh_tokens_token_hash_idx`

### 5.4 `concerts`

Lưu sự kiện do Organizer tạo và Admin duyệt.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `organizer_id` | `uuid` | FK đến `users.id` |
| `title` | `text` | Tên sự kiện |
| `category` | `EventCategory` | Mặc định `CONCERT` |
| `artist_name` | `text` | Tên nghệ sĩ/đội/nhóm biểu diễn |
| `artist_bio` | `text` | Nullable, kết quả AI Artist Bio |
| `description` | `text` | Nullable |
| `artist_image_url` | `text` | Nullable, ảnh nghệ sĩ |
| `cover_image_url` | `text` | Nullable, ảnh bìa |
| `thumbnail_url` | `text` | Nullable, ảnh đại diện/listing |
| `seat_map_url` | `text` | Nullable, sơ đồ tổng quan SVG |
| `venue_name` | `text` | Tên địa điểm |
| `venue_address` | `text` | Nullable |
| `city_code` | `text` | Nullable |
| `google_map_url` | `text` | Nullable |
| `starts_at` | `timestamptz` | Thời gian bắt đầu |
| `ends_at` | `timestamptz` | Nullable |
| `sales_starts_at` | `timestamptz` | Mở bán |
| `sales_ends_at` | `timestamptz` | Kết thúc bán |
| `min_price` | `numeric(12,2)` | Mặc định `0` |
| `status` | `ConcertStatus` | Mặc định `DRAFT` |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Ý nghĩa trạng thái:

- `DRAFT`: Organizer đang soạn.
- `PENDING_REVIEW`: Organizer gửi lên Admin duyệt.
- `PUBLISHED`: Admin đã duyệt, sự kiện được hiển thị cho khách hàng.
- `SUSPENDED`: Admin tạm khóa.
- `CANCELLED`: Sự kiện bị hủy.
- `FINISHED`: Sự kiện đã kết thúc.

Index:

- `concerts_status_starts_at_idx` trên `(status, starts_at)`

### 5.5 `artists` và `concert_artists`

`artists` lưu hồ sơ nghệ sĩ riêng, còn `concert_artists` là bảng nối nhiều-nhiều giữa concert và artist.

`artists`:

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `name` | `text` | Tên nghệ sĩ |
| `role` | `text` | Nullable, ví dụ singer, DJ, band |
| `bio` | `text` | Nullable |
| `image_url` | `text` | Nullable |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

`concert_artists`:

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK đến `concerts.id`, cascade delete |
| `artist_id` | `uuid` | FK đến `artists.id`, cascade delete |
| `is_headliner` | `boolean` | Mặc định `false` |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Unique:

- `concert_artists_concert_id_artist_id_key` trên `(concert_id, artist_id)`

### 5.6 `ticket_types`

Mỗi concert có nhiều hạng vé hoặc khu vực bán vé.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK đến `concerts.id`, cascade delete |
| `code` | `text` | Mã hạng vé, ví dụ `SVIP`, `VIP`, `GA` |
| `name` | `text` | Tên hiển thị |
| `price` | `numeric(12,2)` | Giá vé |
| `currency` | `char(3)` | Mặc định `VND` |
| `total_quantity` | `integer` | Tổng số vé mở bán |
| `reserved_quantity` | `integer` | Vé đang giữ bởi order pending, mặc định `0` |
| `sold_quantity` | `integer` | Vé đã bán, mặc định `0` |
| `max_per_user` | `integer` | Giới hạn mua mỗi user, mặc định `2` |
| `type` | `TicketZoneType` | `SEATING` hoặc `STANDING`, mặc định `SEATING` |
| `color_code` | `text` | Nullable, màu khu vực trên sơ đồ |
| `svg_ref` | `text` | Nullable, id vùng trong sơ đồ tổng quan |
| `detailed_map_url` | `text` | Nullable, sơ đồ chi tiết của khu vực |
| `sales_starts_at` | `timestamptz` | Nullable, override thời gian mở bán |
| `sales_ends_at` | `timestamptz` | Nullable, override thời gian kết thúc bán |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Ý nghĩa `type`:

- `STANDING`: khách chọn khu vực và số lượng vé.
- `SEATING`: khách chọn từng ghế/slot cụ thể trong khu vực.

Index/unique:

- `ticket_types_concert_id_code_key` trên `(concert_id, code)`
- `ticket_types_concert_id_idx` trên `concert_id`

Ghi chú: DB hiện tại chưa có `CHECK` constraint cho `price`, `max_per_user`, `reserved_quantity + sold_quantity <= total_quantity`. Các ràng buộc này đang được kiểm soát ở service layer khi tạo/cập nhật hạng vé và khi đặt vé.

### 5.7 `seats`

Lưu ghế thật hoặc slot ảo thuộc một hạng vé.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `ticket_type_id` | `uuid` | FK đến `ticket_types.id`, cascade delete |
| `seat_code` | `text` | Ví dụ `A-01`, `VIP-B12`, `GA-0001` |
| `svg_ref` | `text` | Nullable, id node ghế trong SVG chi tiết |
| `status` | `SeatStatus` | Mặc định `AVAILABLE` |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Index/unique:

- `seats_ticket_type_id_seat_code_key` trên `(ticket_type_id, seat_code)`
- `seats_ticket_type_id_status_idx` trên `(ticket_type_id, status)`

### 5.8 `orders`

Lưu đơn đặt vé.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | FK đến `users.id` |
| `concert_id` | `uuid` | FK đến `concerts.id` |
| `status` | `OrderStatus` | Mặc định `PENDING` |
| `total_amount` | `numeric(12,2)` | Mặc định `0` |
| `currency` | `char(3)` | Mặc định `VND` |
| `idempotency_key` | `text` | Chống tạo order trùng |
| `expires_at` | `timestamptz` | Thời điểm order pending hết hạn |
| `paid_at` | `timestamptz` | Nullable |
| `cancelled_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Index/unique:

- `orders_user_id_idempotency_key_key` trên `(user_id, idempotency_key)`
- `orders_user_id_status_created_at_idx` trên `(user_id, status, created_at)`
- `orders_status_expires_at_idx` trên `(status, expires_at)`

### 5.9 `order_items`

Lưu từng vé/ghế trong order.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `order_id` | `uuid` | FK đến `orders.id`, cascade delete |
| `ticket_type_id` | `uuid` | FK đến `ticket_types.id` |
| `seat_id` | `uuid` | FK đến `seats.id` |
| `quantity` | `integer` | Mặc định `1` |
| `unit_price` | `numeric(12,2)` | Giá tại thời điểm đặt |
| `status` | `OrderItemStatus` | Mặc định `RESERVED` |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Index:

- `order_items_order_id_idx` trên `order_id`

Ghi chú: Theo luồng hiện tại, mỗi `order_item` đại diện cho một ghế/slot được chọn. DB chưa có `CHECK quantity = 1`, nên rule này được enforce ở service layer.

### 5.10 `payments`

Lưu giao dịch thanh toán với provider.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `order_id` | `uuid` | FK đến `orders.id` |
| `provider` | `PaymentProvider` | `MOMO`, `VNPAY`, `MANUAL` |
| `provider_transaction_id` | `text` | Nullable |
| `amount` | `numeric(12,2)` | Số tiền |
| `currency` | `char(3)` | Mặc định `VND` |
| `status` | `PaymentStatus` | Mặc định `INITIATED` |
| `raw_payload` | `jsonb` | Mặc định `{}` |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Index/unique:

- `payments_provider_provider_transaction_id_key` trên `(provider, provider_transaction_id)`
- `payments_order_id_idx` trên `order_id`

### 5.11 `tickets`

Lưu e-ticket sau khi thanh toán thành công.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `order_id` | `uuid` | FK đến `orders.id` |
| `order_item_id` | `uuid` | Nullable, unique, FK đến `order_items.id` |
| `user_id` | `uuid` | FK đến `users.id` |
| `concert_id` | `uuid` | FK đến `concerts.id` |
| `ticket_type_id` | `uuid` | FK đến `ticket_types.id` |
| `seat_id` | `uuid` | FK đến `seats.id` |
| `qr_token_hash` | `text` | Unique, hash QR token |
| `status` | `TicketStatus` | Mặc định `VALID` |
| `issued_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `scanned_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Index/unique:

- `tickets_qr_token_hash_key`
- `tickets_qr_token_hash_idx`
- `tickets_user_id_concert_id_idx`
- `tickets_concert_id_status_idx`

### 5.12 `checkin_devices`

Lưu thiết bị soát vé được phân công cho concert.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `device_code` | `text` | Unique |
| `staff_id` | `uuid` | FK đến `users.id` |
| `concert_id` | `uuid` | FK đến `concerts.id` |
| `name` | `text` | Nullable |
| `last_sync_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Unique:

- `checkin_devices_device_code_key`

### 5.13 `checkin_events`

Lưu log quét vé online và offline sync.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `ticket_id` | `uuid` | Nullable, FK đến `tickets.id` |
| `device_id` | `uuid` | Nullable, FK đến `checkin_devices.id` |
| `staff_id` | `uuid` | Nullable, FK đến `users.id` |
| `sync_batch_id` | `uuid` | Nullable |
| `qr_token_hash` | `text` | Nullable, lưu hash khi không map được ticket |
| `mode` | `CheckinMode` | `ONLINE`, `OFFLINE_SYNC` |
| `result` | `CheckinResult` | `ACCEPTED`, `DUPLICATE`, `INVALID`, `CANCELLED` |
| `reason` | `text` | Nullable |
| `scanned_at` | `timestamptz` | Thời điểm quét trên thiết bị |
| `synced_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Index:

- `checkin_events_ticket_id_idx`
- `checkin_events_device_id_scanned_at_idx`

Ghi chú: DB hiện tại chưa có partial unique index để đảm bảo chỉ một `ACCEPTED` trên mỗi ticket. Luồng chống quét trùng được xử lý ở service layer.

### 5.14 `artist_documents`

Lưu PDF tài liệu nghệ sĩ và trạng thái xử lý AI Artist Bio.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK đến `concerts.id`, cascade delete |
| `uploaded_by` | `uuid` | FK đến `users.id` |
| `file_url` | `text` | URL hoặc đường dẫn file PDF |
| `raw_text` | `text` | Nullable |
| `status` | `ProcessingStatus` | Mặc định `UPLOADED` |
| `error_message` | `text` | Nullable |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

`concerts.artist_bio` lưu kết quả cuối cùng để frontend đọc nhanh.

### 5.15 `guest_import_batches`

Lưu metadata mỗi lần Organizer import danh sách khách VIP.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK đến `concerts.id`, cascade delete |
| `uploaded_by` | `uuid` | FK đến `users.id` |
| `file_name` | `text` | Tên file CSV |
| `status` | `ProcessingStatus` | Mặc định `UPLOADED` |
| `total_rows` | `integer` | Mặc định `0` |
| `success_rows` | `integer` | Mặc định `0` |
| `failed_rows` | `integer` | Mặc định `0` |
| `error_log_url` | `text` | Nullable |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `finished_at` | `timestamptz` | Nullable |

### 5.16 `vip_guests`

Lưu từng khách mời VIP sau khi import.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK đến `concerts.id`, cascade delete |
| `import_batch_id` | `uuid` | Nullable, FK đến `guest_import_batches.id` |
| `email` | `varchar(255)` | Email khách mời |
| `phone` | `text` | Số điện thoại |
| `full_name` | `text` | Họ tên |
| `guest_code` | `text` | Mã khách mời |
| `status` | `GuestStatus` | Mặc định `IMPORTED` |
| `ticket_id` | `uuid` | Nullable, FK đến `tickets.id` |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Index/unique:

- `vip_guests_concert_id_guest_code_key` trên `(concert_id, guest_code)`
- `vip_guests_concert_id_email_key` trên `(concert_id, email)`
- `vip_guests_concert_id_status_idx` trên `(concert_id, status)`

### 5.17 `notifications`

Lưu thông báo gửi qua email, push, Zalo, SMS hoặc in-app.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | Nullable, FK đến `users.id` |
| `concert_id` | `uuid` | Nullable, FK đến `concerts.id` |
| `order_id` | `uuid` | Nullable, FK đến `orders.id` |
| `channel` | `NotificationChannel` | Kênh gửi |
| `type` | `NotificationType` | Loại thông báo |
| `recipient` | `text` | Email, token thiết bị hoặc định danh người nhận |
| `subject` | `text` | Nullable |
| `payload` | `jsonb` | Mặc định `{}` |
| `status` | `NotificationStatus` | Mặc định `PENDING` |
| `scheduled_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `sent_at` | `timestamptz` | Nullable |
| `failed_reason` | `text` | Nullable |
| `is_read` | `boolean` | Mặc định `false` |
| `read_at` | `timestamptz` | Nullable |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |
| `updated_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Index:

- `notifications_status_scheduled_at_idx` trên `(status, scheduled_at)`

### 5.18 `audit_logs`

Lưu log audit cho các hành động quan trọng.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `bigint` | Primary key, autoincrement |
| `user_id` | `uuid` | Nullable, FK đến `users.id`, set null khi user bị xóa |
| `action_code` | `varchar(50)` | Mã hành động |
| `status` | `AuditLogStatus` | `SUCCESS`, `FAILED` |
| `ip_address` | `varchar(45)` | IPv4/IPv6 |
| `user_agent` | `text` | Nullable |
| `payload` | `jsonb` | Mặc định `{}` |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Index:

- `audit_logs_user_id_action_code_idx`
- `audit_logs_created_at_idx`
- `audit_logs_ip_address_created_at_idx`

### 5.19 `user_favorites`

Lưu sự kiện người dùng yêu thích.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | FK đến `users.id`, cascade delete |
| `concert_id` | `uuid` | FK đến `concerts.id`, cascade delete |
| `created_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

Index/unique:

- `user_favorites_user_id_concert_id_key` trên `(user_id, concert_id)`
- `user_favorites_user_id_idx` trên `user_id`

### 5.20 `system_settings`

Lưu cấu hình hệ thống dạng key-value.

| Cột | Kiểu | Ghi chú |
| --- | --- | --- |
| `key` | `varchar(100)` | Primary key |
| `value` | `jsonb` | Giá trị cấu hình |
| `updated_at` | `timestamptz` | Mặc định `CURRENT_TIMESTAMP` |

## 6. Luồng Dữ Liệu Quan Trọng

### 6.1 Tạo và duyệt concert

1. Organizer tạo record trong `concerts` với `status = DRAFT`.
2. Organizer cấu hình ảnh, sơ đồ tổng quan `seat_map_url`, thông tin địa điểm và thời gian bán vé.
3. Organizer tạo `ticket_types`, chọn `type = STANDING` hoặc `SEATING`.
4. Với hạng `SEATING`, Organizer tạo danh sách `seats`.
5. Khi hoàn tất, Organizer gửi duyệt và hệ thống đổi concert sang `PENDING_REVIEW`.
6. Admin duyệt, concert chuyển sang `PUBLISHED`.

### 6.2 Đặt vé và giữ ghế

1. Customer chọn concert và hạng vé.
2. Nếu là `STANDING`, customer chọn số lượng vé.
3. Nếu là `SEATING`, customer chọn từng `seat_id`.
4. Backend kiểm tra `max_per_user`, trạng thái hạng vé/ghế và tồn kho.
5. Backend tạo `orders` trạng thái `PENDING`, tạo `order_items`, cập nhật `reserved_quantity` hoặc trạng thái ghế.
6. Order có `expires_at`; nếu quá hạn, worker chuyển order sang `EXPIRED` và giải phóng vé/ghế.

### 6.3 Thanh toán và sinh e-ticket

1. Payment provider trả webhook hoặc redirect.
2. Backend ghi `payments`.
3. Nếu payment thành công, order chuyển `PAID`.
4. Backend tạo `tickets`, gắn `order_item_id`, `ticket_type_id`, `seat_id` và `qr_token_hash`.
5. Notification service gửi email/push chứa e-ticket QR.

### 6.4 Check-in

1. Staff app quét QR và gửi token/hash lên API.
2. Backend tìm `tickets` theo `qr_token_hash`.
3. Nếu vé hợp lệ, tạo `checkin_events` kết quả `ACCEPTED` và cập nhật ticket sang `SCANNED`.
4. Nếu vé đã quét hoặc không hợp lệ, tạo log `DUPLICATE` hoặc `INVALID`.
5. Với offline mode, app sync cụm log lên server, server lưu `sync_batch_id` để truy vết.

### 6.5 AI Artist Bio

1. Organizer upload hoặc khai báo PDF press kit trong `artist_documents`.
2. Backend xử lý AI, cập nhật `artist_documents.status`.
3. Kết quả bio cuối cùng được lưu vào `concerts.artist_bio`.

### 6.6 Import VIP guests

1. Organizer upload CSV.
2. Backend tạo `guest_import_batches`.
3. Backend validate từng dòng, ghi khách hợp lệ vào `vip_guests`.
4. Batch lưu tổng số dòng, số dòng thành công, số dòng lỗi và `finished_at`.

## 7. Index Đang Có Trong DB

| Bảng | Index/Unique |
| --- | --- |
| `roles` | `roles_code_key` |
| `users` | `users_email_key`, `users_role_id_idx` |
| `refresh_tokens` | `refresh_tokens_token_hash_key`, `refresh_tokens_user_id_idx`, `refresh_tokens_token_hash_idx` |
| `concerts` | `concerts_status_starts_at_idx` |
| `ticket_types` | `ticket_types_concert_id_code_key`, `ticket_types_concert_id_idx` |
| `seats` | `seats_ticket_type_id_seat_code_key`, `seats_ticket_type_id_status_idx` |
| `orders` | `orders_user_id_idempotency_key_key`, `orders_user_id_status_created_at_idx`, `orders_status_expires_at_idx` |
| `order_items` | `order_items_order_id_idx` |
| `payments` | `payments_provider_provider_transaction_id_key`, `payments_order_id_idx` |
| `tickets` | `tickets_qr_token_hash_key`, `tickets_qr_token_hash_idx`, `tickets_user_id_concert_id_idx`, `tickets_concert_id_status_idx` |
| `checkin_devices` | `checkin_devices_device_code_key` |
| `checkin_events` | `checkin_events_ticket_id_idx`, `checkin_events_device_id_scanned_at_idx` |
| `concert_artists` | `concert_artists_concert_id_artist_id_key` |
| `vip_guests` | `vip_guests_concert_id_guest_code_key`, `vip_guests_concert_id_email_key`, `vip_guests_concert_id_status_idx` |
| `notifications` | `notifications_status_scheduled_at_idx` |
| `audit_logs` | `audit_logs_user_id_action_code_idx`, `audit_logs_created_at_idx`, `audit_logs_ip_address_created_at_idx` |
| `user_favorites` | `user_favorites_user_id_concert_id_key`, `user_favorites_user_id_idx` |

## 8. Ghi Chú Về Ràng Buộc

DB hiện tại chủ yếu enforce bằng:

- Primary key.
- Foreign key.
- Unique index.
- Enum type.
- Index phục vụ truy vấn.

Một số rule nghiệp vụ quan trọng đang được enforce ở service layer thay vì DB `CHECK`/partial unique index:

- `reserved_quantity + sold_quantity <= total_quantity`.
- `price >= 0`, `max_per_user > 0`.
- Mỗi `order_item` tương ứng một vé/ghế với `quantity = 1`.
- Chỉ một lần check-in hợp lệ (`ACCEPTED`) cho mỗi ticket.
- Không oversell vé cuối khi nhiều người đặt cùng lúc.

Nếu muốn tăng tính nhất quán ở tầng DB, nhóm có thể bổ sung migration sau để thêm `CHECK` constraint và partial unique index. Tuy nhiên, tài liệu này phản ánh đúng database live hiện tại của project.

## 9. Ghi Chú Cho Báo Cáo

Có thể trình bày ngắn gọn:

> Nhóm sử dụng PostgreSQL làm primary database cho TicketBox vì bài toán bán vé cần transaction ACID, foreign key, unique index và khả năng truy vấn thống kê. Schema hiện tại được quản lý bằng Prisma Migration, gồm các nhóm bảng RBAC, concert/layout, order/payment/ticket, check-in, notification, AI Artist Bio và VIP guest import. Các unique index như `(user_id, idempotency_key)`, `(concert_id, code)`, `(ticket_type_id, seat_code)`, `(provider, provider_transaction_id)` giúp tránh dữ liệu trùng. Các rule nghiệp vụ phức tạp như chống oversell, giới hạn vé mỗi user, giải phóng ghế khi order hết hạn và xử lý duplicate check-in được kiểm soát ở service layer kết hợp transaction.
