# TicketBox - Use Case Design

## 1. Mục tiêu

Tài liệu này mô tả các use case chính của hệ thống TicketBox dựa trên các nhóm người dùng và chức năng đã thiết kế trong proposal, technical design và các specification module.

Hệ thống TicketBox phục vụ 5 nhóm actor chính:

- `Guest`: người chưa đăng nhập.
- `Audience`: khán giả mua vé.
- `Organizer`: ban tổ chức/quản lý concert.
- `Staff`: nhân sự soát vé tại cổng.
- `Admin`: quản trị viên hệ thống.

Ngoài ra hệ thống còn tích hợp với các external actor/system:

- `Payment Gateway`: MoMo/VNPAY.
- `Email/Push Service`: SMTP/FCM.
- `AI Service`: Gemini/OpenAI.
- `CSV Provider`: nguồn file danh sách khách mời VIP.

## 2. Use Case Diagram

```mermaid
flowchart LR
    Guest["Guest"]
    Audience["Audience"]
    Organizer["Organizer"]
    Staff["Staff"]
    Admin["Admin"]

    Payment["Payment Gateway<br/>MoMo/VNPAY"]
    Notify["Email/Push Service<br/>SMTP/FCM"]
    AI["AI Service<br/>Gemini/OpenAI"]
    CSV["CSV Provider<br/>VIP Guest List"]

    subgraph TicketBox["TicketBox System"]
        UC01["Xem danh sách concert"]
        UC02["Xem chi tiết concert & layout"]
        UC03["Đăng ký / Đăng nhập"]
        UC04["Chọn seat/slot"]
        UC05["Tạo order & giữ chỗ"]
        UC06["Thanh toán"]
        UC07["Nhận QR e-ticket"]
        UC08["Xem vé của tôi"]

        UC09["Tạo / cập nhật concert"]
        UC10["Cấu hình hạng vé"]
        UC11["Cấu hình layout seat/slot"]
        UC12["Publish / hủy concert"]
        UC13["Xem dashboard bán vé"]
        UC14["Upload PDF tạo Artist Bio"]
        UC15["Import CSV khách VIP"]

        UC16["Đăng nhập Staff + binding thiết bị"]
        UC17["Preload dữ liệu vé"]
        UC18["Quét QR online"]
        UC19["Quét QR offline"]
        UC20["Sync log check-in"]

        UC21["Quản lý user/role"]
        UC22["Duyệt Organizer"]
        UC23["Audit log & báo cáo hệ thống"]
        UC24["Gửi notification"]
    end

    Guest --> UC01
    Guest --> UC02
    Guest --> UC03

    Audience --> UC01
    Audience --> UC02
    Audience --> UC04
    Audience --> UC05
    Audience --> UC06
    Audience --> UC08
    UC06 --> Payment
    UC07 --> Notify
    UC06 --> UC07

    Organizer --> UC09
    Organizer --> UC10
    Organizer --> UC11
    Organizer --> UC12
    Organizer --> UC13
    Organizer --> UC14
    Organizer --> UC15
    UC14 --> AI
    UC15 --> CSV

    Staff --> UC16
    Staff --> UC17
    Staff --> UC18
    Staff --> UC19
    Staff --> UC20

    Admin --> UC21
    Admin --> UC22
    Admin --> UC23
    Admin --> UC12

    UC24 --> Notify
```

## 3. Danh sách use case tổng quan

| ID | Use case | Actor chính | Mục tiêu |
| --- | --- | --- | --- |
| UC01 | Xem danh sách concert | Guest, Audience | Tìm concert đang/sắp mở bán |
| UC02 | Xem chi tiết concert & layout | Guest, Audience | Xem thông tin, giá vé, sơ đồ seat/slot |
| UC03 | Đăng ký / Đăng nhập | Guest | Tạo phiên đăng nhập và nhận token |
| UC04 | Chọn seat/slot | Audience | Chọn từng chỗ cho từng vé |
| UC05 | Tạo order & giữ chỗ | Audience | Tạo order pending, giữ seat/slot tạm thời |
| UC06 | Thanh toán | Audience | Thanh toán order qua Payment Gateway |
| UC07 | Nhận QR e-ticket | Audience | Nhận vé điện tử sau khi payment thành công |
| UC08 | Xem vé của tôi | Audience | Xem danh sách vé đã mua |
| UC09 | Tạo / cập nhật concert | Organizer | Quản lý thông tin sự kiện |
| UC10 | Cấu hình hạng vé | Organizer | Tạo SVIP/VIP/GA/CAT và giới hạn mua |
| UC11 | Cấu hình layout seat/slot | Organizer | Tạo sơ đồ seat/slot cho từng hạng vé |
| UC12 | Publish / hủy concert | Organizer, Admin | Mở bán hoặc hủy sự kiện |
| UC13 | Xem dashboard bán vé | Organizer | Theo dõi doanh thu, số vé bán, check-in |
| UC14 | Upload PDF tạo Artist Bio | Organizer | Sinh mô tả nghệ sĩ bằng AI |
| UC15 | Import CSV khách VIP | Organizer | Nhập danh sách khách mời VIP |
| UC16 | Đăng nhập Staff + binding thiết bị | Staff | Xác thực staff và thiết bị quét |
| UC17 | Preload dữ liệu vé | Staff | Tải danh sách vé hợp lệ về local DB |
| UC18 | Quét QR online | Staff | Xác thực vé trực tuyến |
| UC19 | Quét QR offline | Staff | Xác thực vé bằng local DB khi mất mạng |
| UC20 | Sync log check-in | Staff | Đồng bộ log offline lên server |
| UC21 | Quản lý user/role | Admin | Quản lý tài khoản và role RBAC |
| UC22 | Duyệt Organizer | Admin | Phê duyệt tài khoản ban tổ chức |
| UC23 | Audit log & báo cáo hệ thống | Admin | Theo dõi hành động nhạy cảm |
| UC24 | Gửi notification | System | Gửi email/push xác nhận và nhắc nhở |

## 4. Đặc tả use case chính

### UC01 - Xem danh sách concert

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Guest, Audience |
| Mục tiêu | Xem các concert đang public hoặc sắp mở bán |
| Tiền điều kiện | Concert có trạng thái `PUBLISHED` |
| Kích hoạt | User mở trang chủ hoặc trang danh sách concert |
| Hậu điều kiện | User thấy danh sách concert và có thể mở chi tiết |

Luồng chính:

1. User truy cập web app.
2. Frontend gọi API `GET /api/v1/concerts`.
3. Backend kiểm tra cache Redis.
4. Nếu cache hit, trả dữ liệu từ cache.
5. Nếu cache miss, backend query PostgreSQL và lưu lại cache.
6. Frontend hiển thị danh sách concert.

Kịch bản lỗi:

- Không có concert public: hiển thị empty state.
- Redis lỗi: fallback query PostgreSQL.
- API quá tải: rate limiter trả thông báo thử lại sau.

### UC02 - Xem chi tiết concert & layout

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Guest, Audience |
| Mục tiêu | Xem thông tin concert, hạng vé, số vé còn lại và sơ đồ chỗ ngồi |
| Tiền điều kiện | Concert `PUBLISHED` |
| Kích hoạt | User chọn một concert |
| Hậu điều kiện | User có thể chọn seat/slot nếu đã đăng nhập |

Luồng chính:

1. User mở trang chi tiết concert.
2. Frontend gọi API chi tiết concert.
3. Frontend gọi API layout.
4. Backend trả về `ticket_types`, `seats`, `svg_ref`, `status`.
5. Frontend render SVG seat map tương tác.
6. Seat/slot `AVAILABLE` được phép chọn; `RESERVED`, `SOLD`, `BLOCKED` bị disable.

Kịch bản lỗi:

- Concert không tồn tại hoặc chưa public: trả `404`.
- Layout cache cũ: khi tạo order, module Order kiểm tra lại seat trong DB.
- Seat vừa bị người khác giữ: frontend reload layout sau khi nhận lỗi `SEAT_NOT_AVAILABLE`.

### UC05 - Tạo order & giữ chỗ

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Audience |
| Mục tiêu | Tạo order pending và giữ seat/slot tạm thời |
| Tiền điều kiện | User đã đăng nhập, concert đang mở bán, seat/slot còn `AVAILABLE` |
| Kích hoạt | User bấm nút Reserve/Checkout |
| Hậu điều kiện | Order được tạo ở trạng thái `PENDING`, seat chuyển `RESERVED` |

Luồng chính:

1. Audience chọn một hoặc nhiều seat/slot.
2. Frontend gửi request tạo order kèm `Idempotency-Key`.
3. Backend xác thực JWT và quyền `ticket:reserve`.
4. Backend kiểm tra concert đang trong sales window.
5. Backend kiểm tra giới hạn `max_per_user`.
6. Backend mở transaction và lock các row seat bằng `FOR UPDATE`.
7. Backend tạo `orders` và `order_items`.
8. Backend chuyển seat sang `RESERVED`.
9. Backend tăng `reserved_quantity`.
10. Backend trả về order pending và `expires_at`.

Kịch bản lỗi:

- Seat đã bị giữ/bán: trả `409 SEAT_NOT_AVAILABLE`.
- User vượt giới hạn vé: trả `409 TICKET_LIMIT_EXCEEDED`.
- Idempotency key trùng payload khác: trả `409 IDEMPOTENCY_CONFLICT`.
- Order tạo lỗi giữa chừng: rollback transaction.

### UC06 - Thanh toán

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Audience |
| Actor phụ | Payment Gateway |
| Mục tiêu | Thanh toán order pending và chuyển order sang paid |
| Tiền điều kiện | Order đang `PENDING`, chưa hết hạn |
| Kích hoạt | User chọn phương thức thanh toán |
| Hậu điều kiện | Payment success thì order `PAID`, seat `SOLD`, ticket được phát hành |

Luồng chính:

1. User bấm thanh toán.
2. Backend tạo payment record `INITIATED`.
3. Backend gọi Payment Gateway để lấy redirect URL.
4. User hoàn tất thanh toán trên gateway.
5. Gateway gửi webhook/IPN về TicketBox.
6. Backend xác minh chữ ký webhook.
7. Backend lock order bằng `FOR UPDATE`.
8. Backend chuyển order sang `PAID`.
9. Backend tạo ticket và phát event notification.

Kịch bản lỗi:

- Gateway timeout: order giữ trạng thái pending/payment unknown và đưa vào reconcile worker.
- Webhook gửi trùng: unique provider transaction id chặn xử lý trùng.
- Webhook về sau khi order expired: đưa vào manual review hoặc refund.
- Gateway báo thất bại rõ ràng: order `FAILED`, seat trả về `AVAILABLE`.

### UC07 - Nhận QR e-ticket

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Audience |
| Actor phụ | Email/Push Service |
| Mục tiêu | Nhận vé điện tử có QR code sau khi thanh toán thành công |
| Tiền điều kiện | Order đã `PAID`, ticket đã được tạo |
| Kích hoạt | Event `TicketIssued` |
| Hậu điều kiện | User nhận email/app notification và xem vé trong tài khoản |

Luồng chính:

1. Order service phát event `TicketIssued`.
2. Notification worker consume event.
3. Worker query chi tiết ticket.
4. Worker render QR/e-ticket.
5. Worker gửi email và push notification.
6. Hệ thống ghi log notification.

Kịch bản lỗi:

- Email service timeout: retry với backoff.
- Gửi nhiều lần cùng event: dedupe theo `ticket_id + notification_type`.
- Worker lỗi: message quay lại queue hoặc vào dead-letter queue sau số lần retry tối đa.

### UC09 - Tạo / cập nhật concert

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Organizer |
| Mục tiêu | Tạo và chỉnh sửa thông tin concert |
| Tiền điều kiện | Organizer đã được duyệt và có quyền `event:create` |
| Kích hoạt | Organizer mở admin dashboard |
| Hậu điều kiện | Concert được tạo ở trạng thái `DRAFT` |

Luồng chính:

1. Organizer nhập thông tin concert.
2. Backend kiểm tra quyền và ownership.
3. Backend validate tên, nghệ sĩ, địa điểm, thời gian.
4. Backend tạo concert `DRAFT`.
5. Organizer tiếp tục cấu hình hạng vé và layout.

Kịch bản lỗi:

- Organizer chưa được duyệt: trả `403`.
- Thời gian không hợp lệ: trả `INVALID_SALES_WINDOW`.
- Sửa concert của organizer khác: trả `403`.

### UC10 - Cấu hình hạng vé

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Organizer |
| Mục tiêu | Tạo các hạng vé như SVIP, VIP, GA, CAT1, CAT2 |
| Tiền điều kiện | Concert thuộc Organizer và đang `DRAFT` |
| Kích hoạt | Organizer mở màn hình ticket type |
| Hậu điều kiện | Hạng vé được lưu và sẵn sàng cấu hình layout |

Luồng chính:

1. Organizer nhập mã hạng vé, tên, giá, số lượng và `max_per_user`.
2. Backend kiểm tra `code` không trùng trong concert.
3. Backend kiểm tra giá và số lượng hợp lệ.
4. Backend lưu `ticket_types`.

Kịch bản lỗi:

- Trùng `code`: trả `TICKET_TYPE_CODE_DUPLICATED`.
- `max_per_user <= 0`: trả validation error.
- Sửa số lượng thấp hơn số vé đã reserve/sold: từ chối.

### UC11 - Cấu hình layout seat/slot

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Organizer |
| Mục tiêu | Tạo danh sách seat/slot và liên kết với SVG layout |
| Tiền điều kiện | Concert đã có ticket type |
| Kích hoạt | Organizer upload/tạo layout |
| Hậu điều kiện | Seat/slot được tạo với trạng thái `AVAILABLE` |

Luồng chính:

1. Organizer upload SVG hoặc tạo layout.
2. Organizer import/tạo danh sách seat/slot.
3. Backend validate `seat_code` và `svg_ref`.
4. Backend lưu seat/slot theo từng `ticket_type`.
5. Backend invalidate layout cache.

Kịch bản lỗi:

- `seat_code` trùng trong hạng vé.
- `svg_ref` trùng trong concert.
- Số seat vượt `total_quantity`.
- Xóa seat đã `RESERVED` hoặc `SOLD`.

### UC14 - Upload PDF tạo Artist Bio

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Organizer |
| Actor phụ | AI Service |
| Mục tiêu | Tạo mô tả nghệ sĩ ngắn gọn từ PDF press kit |
| Tiền điều kiện | Organizer có quyền quản lý concert |
| Kích hoạt | Organizer upload file PDF |
| Hậu điều kiện | `concerts.artist_bio` được cập nhật nếu xử lý thành công |

Luồng chính:

1. Organizer upload PDF.
2. Backend lưu file vào storage.
3. Backend tạo job AI processing.
4. Worker extract raw text từ PDF.
5. Worker gọi AI Service để sinh bio dưới 200 từ.
6. Worker cập nhật `concerts.artist_bio`.

Kịch bản lỗi:

- PDF sai định dạng hoặc quá lớn: từ chối upload.
- AI Service timeout: retry hoặc đánh dấu `FAILED`.
- Extract text rỗng: yêu cầu upload file khác.

### UC15 - Import CSV khách VIP

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Organizer |
| Actor phụ | CSV Provider |
| Mục tiêu | Import danh sách khách mời VIP theo batch |
| Tiền điều kiện | Organizer có quyền `document:upload` |
| Kích hoạt | Organizer upload CSV hoặc worker phát hiện file định kỳ |
| Hậu điều kiện | Khách hợp lệ được lưu vào `vip_guests`, dòng lỗi được ghi log |

Luồng chính:

1. Organizer upload CSV trên UI hoặc đặt file theo mẫu `<concert-uuid>__<tên-file>.csv` vào thư mục inbox.
2. API kiểm tra quyền sở hữu concert, định dạng CSV và giới hạn file 5 MB.
3. Backend tạo một bản ghi `guest_import_batches` ở trạng thái `PROCESSING`.
4. Bộ đọc CSV kiểm tra đủ các cột `full_name`, `email`, `phone`, `guest_code` rồi validate từng dòng.
5. Các dòng trùng email hoặc `guest_code` trong cùng file bị loại ngay khi parse.
6. Backend ghi các dòng hợp lệ bằng `createMany(..., skipDuplicates: true)`; hai unique constraint `(concert_id, email)` và `(concert_id, guest_code)` bảo đảm chạy lại cùng file không tạo dữ liệu trùng.
7. Dòng sai hoặc trùng với dữ liệu đã có được ghi vào file `<batch-id>-import-error.txt`; Organizer có thể tải báo cáo từ API của batch.
8. Batch chuyển sang `COMPLETED` với tổng số dòng thành công/thất bại. Giao diện cập nhật danh sách khách và lịch sử import.

Luồng worker định kỳ:

1. Cron chạy lúc 02:00 mỗi ngày theo múi giờ `Asia/Ho_Chi_Minh` và khóa chống chạy chồng trong cùng tiến trình.
2. Worker quét các file `.csv` trong `VIP_GUEST_IMPORT_DIR`.
3. Mỗi file được xử lý độc lập; lỗi của một file không làm dừng các file còn lại.
4. File thành công được chuyển vào `processed`; file lỗi được chuyển vào `failed` và có thêm file `.error.txt` nêu nguyên nhân.

Kịch bản lỗi:

- File không phải CSV: từ chối.
- File sai quy ước tên khi chạy định kỳ: chuyển vào `failed`, không ảnh hưởng file khác.
- Thiếu header, email sai định dạng hoặc thiếu phone/guest code: bỏ qua dòng và ghi error log.
- Guest code/email trùng trong concert: bỏ qua dòng đó.
- Upload lại cùng file: unique constraint và `skipDuplicates` giữ cho import idempotent.
- Cron đang chạy: lần kích hoạt mới trả về `IMPORT_ALREADY_RUNNING` thay vì xử lý chồng.

### UC18 - Quét QR online

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Staff |
| Mục tiêu | Xác thực QR ticket theo thời gian thực |
| Tiền điều kiện | Staff đã đăng nhập, thiết bị được phân công concert |
| Kích hoạt | Staff quét QR khi có mạng |
| Hậu điều kiện | Ticket hợp lệ chuyển sang `SCANNED` |

Luồng chính:

1. Staff mở mobile app.
2. Staff quét QR.
3. Mobile app gửi token/hash lên API.
4. Backend xác thực staff, device và concert scope.
5. Backend kiểm tra ticket `VALID`.
6. Backend tạo `checkin_events` result `ACCEPTED`.
7. Backend chuyển ticket sang `SCANNED`.
8. App hiển thị màn hình xanh.

Kịch bản lỗi:

- QR không hợp lệ: hiển thị vàng/đỏ.
- Ticket đã scan: trả `DUPLICATE`.
- Staff không được phân công concert: trả `403`.

### UC19 - Quét QR offline

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Staff |
| Mục tiêu | Cho phép soát vé khi mất mạng |
| Tiền điều kiện | Mobile app đã preload danh sách vé hợp lệ |
| Kích hoạt | Staff quét QR trong offline mode |
| Hậu điều kiện | Log quét được lưu local và chờ sync |

Luồng chính:

1. App phát hiện mất mạng.
2. Staff quét QR.
3. App xác thực QR bằng dữ liệu local.
4. Nếu ticket hợp lệ và chưa quét trên thiết bị, app hiển thị xanh.
5. App lưu log vào SQLite.
6. Khi có mạng, app sync log lên backend.

Kịch bản lỗi:

- Vé không có trong local DB: hiển thị cảnh báo.
- Vé đã quét trên thiết bị: hiển thị duplicate.
- Thiết bị chưa preload dữ liệu: không cho offline check-in.

### UC20 - Sync log check-in

| Thuộc tính | Nội dung |
| --- | --- |
| Actor chính | Staff |
| Mục tiêu | Đồng bộ log offline lên server và xử lý conflict |
| Tiền điều kiện | Thiết bị có log offline và đã có mạng lại |
| Kích hoạt | App tự động hoặc staff bấm sync |
| Hậu điều kiện | Log được ghi vào server, duplicate được đánh dấu |

Luồng chính:

1. App gom log offline theo batch.
2. App gửi API sync kèm device ID, staff ID, timestamp.
3. Backend validate token và device binding.
4. Backend ghi log vào queue hoặc DB.
5. Worker xử lý theo rule conflict.
6. Vé hợp lệ đầu tiên được `ACCEPTED`.
7. Log trùng được đánh dấu `DUPLICATE`.

Kịch bản lỗi:

- Mạng chập chờn: retry batch.
- Log gửi trùng: backend xử lý idempotent.
- Timestamp lệch bất thường: backend flag để review.

## 5. Ma trận Actor - Use case

| Actor | Use case được phép |
| --- | --- |
| Guest | UC01, UC02, UC03 |
| Audience | UC01, UC02, UC04, UC05, UC06, UC07, UC08 |
| Organizer | UC09, UC10, UC11, UC12, UC13, UC14, UC15 |
| Staff | UC16, UC17, UC18, UC19, UC20 |
| Admin | UC21, UC22, UC23, UC12 |
| System | UC24, expire order worker, reconcile worker, reminder worker |

## 6. Ràng buộc use case quan trọng

- Mọi use case ghi dữ liệu quan trọng phải đi qua authentication và authorization middleware.
- Organizer chỉ thao tác trên concert thuộc quyền sở hữu.
- Staff chỉ check-in concert được phân công.
- Audience chỉ xem order/ticket của chính mình.
- Tạo order bắt buộc dùng `Idempotency-Key`.
- Payment webhook phải xác minh chữ ký và chống xử lý trùng.
- Seat/slot chỉ có một trạng thái bán tại một thời điểm.
- Offline check-in chấp nhận eventual consistency nhưng server là nguồn quyết định cuối cùng.
- Notification phải retry an toàn và tránh gửi trùng.

