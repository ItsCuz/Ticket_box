# TicketBox - PostgreSQL Database Design

## 1. Muc Tieu Thiet Ke

Database dung PostgreSQL lam nguon du lieu chinh cho TicketBox. Thiet ke tap trung vao 5 yeu cau quan trong:

- Quan ly concert, hang ve, ghe/khu vuc va gioi han so ve moi user duoc mua.
- Dam bao khong oversell khi nhieu nguoi mua cung luc.
- Luu trang thai order/payment ro rang de xu ly timeout, webhook ve cham va idempotency.
- Ho tro QR e-ticket, check-in online/offline va xu ly duplicate scan.
- Ho tro module admin, notification, AI Artist Bio va VIP guest CSV import.

PostgreSQL phu hop vi can transaction ACID, row-level locking, constraint, index va truy van thong ke doanh thu/check-in.

## 2. Tong Quan Entity

```mermaid
erDiagram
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
```

## 3. Bang Chinh

### 3.1 `users`

Luu tai khoan cho 3 role trong he thong.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `email` | `citext` | Unique, khong phan biet hoa thuong |
| `password_hash` | `text` | Luu hash, khong luu plain password |
| `full_name` | `text` | Ten hien thi |
| `phone` | `text` | So dien thoai |
| `role` | `user_role` | `AUDIENCE`, `ORGANIZER`, `STAFF`, `ADMIN` |
| `status` | `user_status` | `ACTIVE`, `DISABLED` |

Ly do co `ADMIN`: de phan biet nguoi quan tri he thong voi `ORGANIZER` cua tung concert.

### 3.2 `concerts`

Luu thong tin su kien/concert.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `organizer_id` | `uuid` | FK den `users`, role organizer/admin |
| `title` | `text` | Ten concert |
| `artist_name` | `text` | Ten nghe si/nhom nghe si |
| `artist_bio` | `text` | Ket qua AI sinh tu PDF |
| `venue_name` | `text` | Dia diem |
| `starts_at` | `timestamptz` | Thoi gian bat dau |
| `sales_starts_at` | `timestamptz` | Mo ban |
| `sales_ends_at` | `timestamptz` | Ket thuc ban |
| `status` | `concert_status` | `DRAFT`, `PUBLISHED`, `CANCELLED`, `FINISHED` |

### 3.3 `ticket_types`

Moi concert co nhieu hang ve: SVIP, VIP, GA, CAT1, CAT2...

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK den `concerts` |
| `code` | `text` | Vi du `SVIP`, `VIP`, `GA` |
| `name` | `text` | Ten hien thi |
| `price` | `numeric(12,2)` | Gia ve |
| `total_quantity` | `integer` | Tong so ve mo ban |
| `reserved_quantity` | `integer` | So ve dang giu trong order pending |
| `sold_quantity` | `integer` | So ve da thanh toan |
| `max_per_user` | `integer` | Gioi han mua moi user |
| `has_assigned_seat` | `boolean` | Co chon ghe cu the hay chi la khu vuc |

Rang buoc quan trong:

- `reserved_quantity + sold_quantity <= total_quantity`
- `max_per_user > 0`
- `price >= 0`

Day la bang quan trong nhat de chong oversell cho ve khong co ghe cu the. Khi reserve ve, backend dung transaction + atomic update:

```sql
UPDATE ticket_types
SET reserved_quantity = reserved_quantity + :quantity
WHERE id = :ticket_type_id
  AND reserved_quantity + sold_quantity + :quantity <= total_quantity;
```

Neu so row update = 0 thi het ve.

### 3.4 `seats`

Dung cho so do ghe SVG hoac khu vuc co ghe cu the.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `ticket_type_id` | `uuid` | FK den `ticket_types` |
| `seat_code` | `text` | Vi du `A-01`, `VIP-B12` |
| `svg_ref` | `text` | Id/path de frontend map voi SVG |
| `status` | `seat_status` | `AVAILABLE`, `RESERVED`, `SOLD`, `BLOCKED` |

Voi ghe co so ghe cu the, backend nen lock row bang:

```sql
SELECT id
FROM seats
WHERE id = :seat_id AND status = 'AVAILABLE'
FOR UPDATE;
```

Sau do update thanh `RESERVED`.

### 3.5 `orders`

Luu don dat ve.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | FK den `users` |
| `concert_id` | `uuid` | FK den `concerts` |
| `status` | `order_status` | `PENDING`, `PAID`, `FAILED`, `EXPIRED`, `CANCELLED`, `REFUNDED` |
| `total_amount` | `numeric(12,2)` | Tong tien |
| `expires_at` | `timestamptz` | Pending het han sau 5 phut |
| `idempotency_key` | `text` | Chia khoa chong tao order trung |

Unique index:

- `(user_id, idempotency_key)` de cung mot user gui lai request thi tra ve order cu.

### 3.6 `order_items`

Chi tiet tung loai ve/ghe trong order.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `order_id` | `uuid` | FK den `orders` |
| `ticket_type_id` | `uuid` | FK den `ticket_types` |
| `seat_id` | `uuid` | Nullable, dung khi chon ghe cu the |
| `quantity` | `integer` | So luong ve |
| `unit_price` | `numeric(12,2)` | Gia tai thoi diem mua |
| `status` | `order_item_status` | `RESERVED`, `PAID`, `RELEASED`, `CANCELLED`, `REFUNDED` |

Rang buoc:

- Neu `seat_id` khac null thi `quantity = 1`.
- Unique partial index tren `seat_id` khi item con `RESERVED` hoac `PAID` de mot ghe chi nam trong mot order dang giu/da ban. Khi order het han, item chuyen `RELEASED` nen ghe co the duoc ban lai.

### 3.7 `payments`

Luu moi lan giao dich voi MoMo/VNPAY gia lap.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `order_id` | `uuid` | FK den `orders` |
| `provider` | `payment_provider` | `MOMO`, `VNPAY`, `MANUAL` |
| `provider_transaction_id` | `text` | Ma giao dich tu cong thanh toan |
| `amount` | `numeric(12,2)` | So tien |
| `status` | `payment_status` | `INITIATED`, `SUCCEEDED`, `FAILED`, `TIMEOUT`, `REFUNDED` |
| `raw_payload` | `jsonb` | Luu webhook/redirect payload |

Unique index:

- `(provider, provider_transaction_id)` de webhook gui lai nhieu lan khong tao payment trung.

### 3.8 `tickets`

Ve dien tu sau khi order thanh toan thanh cong.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `order_id` | `uuid` | FK den `orders` |
| `user_id` | `uuid` | Chu ve |
| `concert_id` | `uuid` | Concert |
| `ticket_type_id` | `uuid` | Hang ve |
| `seat_id` | `uuid` | Nullable |
| `qr_token_hash` | `text` | Hash cua QR token, khong luu token plain |
| `status` | `ticket_status` | `VALID`, `SCANNED`, `CANCELLED`, `REFUNDED` |

QR nen sinh token random dai, chi luu hash trong DB. Khi check-in, server hash token gui len roi so sanh.

### 3.9 `checkin_devices`

Quan ly thiet bi soat ve.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `device_code` | `text` | Unique |
| `staff_id` | `uuid` | FK den `users`, role staff |
| `concert_id` | `uuid` | Concert duoc phan cong |
| `last_sync_at` | `timestamptz` | Lan sync gan nhat |

### 3.10 `checkin_events`

Luu moi lan quet QR, ca online va offline sync len.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `ticket_id` | `uuid` | FK den `tickets` |
| `device_id` | `uuid` | FK den `checkin_devices` |
| `staff_id` | `uuid` | FK den `users` |
| `scanned_at` | `timestamptz` | Thoi diem quet tren thiet bi |
| `sync_batch_id` | `uuid` | Gom log offline trong mot lan sync |
| `mode` | `checkin_mode` | `ONLINE`, `OFFLINE_SYNC` |
| `result` | `checkin_result` | `ACCEPTED`, `DUPLICATE`, `INVALID`, `CANCELLED` |

Rang buoc quan trong:

- Chi cho phep mot event `ACCEPTED` tren moi `ticket_id` bang partial unique index:

```sql
CREATE UNIQUE INDEX uq_one_accepted_checkin_per_ticket
ON checkin_events(ticket_id)
WHERE result = 'ACCEPTED';
```

Conflict rule: log nao duoc server accept truoc thi ve chuyen `SCANNED`; log sau thanh `DUPLICATE`.

### 3.11 `artist_documents`

Luu PDF press kit va trang thai AI processing.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK den `concerts` |
| `file_url` | `text` | Noi luu PDF |
| `raw_text` | `text` | Text extract tu PDF |
| `status` | `processing_status` | `UPLOADED`, `PROCESSING`, `COMPLETED`, `FAILED` |
| `error_message` | `text` | Loi neu co |

`concerts.artist_bio` luu ket qua cuoi cung de frontend doc nhanh.

### 3.12 `guest_import_batches` va `vip_guests`

Phuc vu import CSV khach moi VIP.

`guest_import_batches` luu metadata moi lan import.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK den `concerts` |
| `file_name` | `text` | Ten file CSV |
| `status` | `processing_status` | Trang thai import |
| `total_rows` | `integer` | Tong dong |
| `success_rows` | `integer` | Dong hop le |
| `failed_rows` | `integer` | Dong loi |
| `error_log_url` | `text` | Link `import-error.txt` |

`vip_guests` luu tung khach moi.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `concert_id` | `uuid` | FK den `concerts` |
| `import_batch_id` | `uuid` | FK den batch |
| `email` | `citext` | Email khach |
| `phone` | `text` | So dien thoai |
| `guest_code` | `text` | Ma khach moi |
| `status` | `guest_status` | `IMPORTED`, `TICKET_ISSUED`, `CHECKED_IN`, `CANCELLED` |

Unique:

- `(concert_id, guest_code)`
- `(concert_id, email)`

### 3.13 `notifications`

Luu log notification de retry va audit.

| Cot | Kieu | Ghi chu |
| --- | --- | --- |
| `id` | `uuid` | Primary key |
| `user_id` | `uuid` | Nullable neu gui cho guest |
| `concert_id` | `uuid` | Nullable |
| `order_id` | `uuid` | Nullable |
| `channel` | `notification_channel` | `EMAIL`, `PUSH`, `SMS`, `ZALO` |
| `type` | `notification_type` | `TICKET_CONFIRMATION`, `REMINDER_24H`, `CONCERT_UPDATED`, `CONCERT_CANCELLED` |
| `status` | `notification_status` | `PENDING`, `SENT`, `FAILED` |
| `payload` | `jsonb` | Noi dung gui |

## 4. Transaction Quan Trong

### 4.1 Reserve ve khong co ghe

1. Backend nhan request kem `Idempotency-Key`.
2. Tao transaction.
3. Kiem tra idempotency theo `(user_id, idempotency_key)`.
4. Kiem tra so ve user da mua:
   - `tickets` status `VALID`/`SCANNED`
   - `orders` status `PENDING` chua het han
5. Atomic update `ticket_types.reserved_quantity`.
6. Tao `orders` + `order_items`.
7. Commit.

### 4.2 Payment succeeded

1. Nhan webhook provider.
2. Insert `payments` voi unique `(provider, provider_transaction_id)`.
3. Lock order `FOR UPDATE`.
4. Neu order da `PAID` thi tra ve thanh cong cu.
5. Neu order con `PENDING` va chua expired:
   - update order `PAID`
   - tru `reserved_quantity`
   - tang `sold_quantity`
   - tao row trong `tickets`
6. Neu order expired thi chuyen xu ly refund/manual review tuy requirement.

### 4.3 Expire pending order

Worker chay dinh ky:

1. Tim order `PENDING` co `expires_at < now()`.
2. Lock order `FOR UPDATE SKIP LOCKED`.
3. Chuyen order thanh `EXPIRED`.
4. Giam `ticket_types.reserved_quantity`.
5. Neu co ghe thi chuyen `seats.status` ve `AVAILABLE`.

### 4.4 Check-in

1. Hash QR token client gui len.
2. Tim ticket `VALID`.
3. Tao `checkin_events` result `ACCEPTED`.
4. Unique partial index dam bao chi co mot accepted check-in.
5. Neu conflict unique index thi insert event `DUPLICATE`.

## 5. Index Can Co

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

## 6. Ghi Chu Cho Bao Cao

Phan database design co the giai thich ngan gon nhu sau:

> Nhom su dung PostgreSQL lam primary database vi bai toan ban ve can transaction ACID, row-level locking va constraint manh de tranh oversell. Cac bang `ticket_types`, `orders`, `order_items`, `payments`, `tickets` duoc thiet ke quanh luong mua ve. So luong ve duoc kiem soat bang atomic update tren `ticket_types` va row lock tren `seats` neu la ve co ghe. Payment webhook duoc chong lap bang unique transaction id va idempotency key. Offline check-in duoc xu ly bang `checkin_events` va partial unique index chi cho phep mot lan quet hop le tren moi ticket.
