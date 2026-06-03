# Đặc tả: Order

## Mô tả

Module Order xử lý luồng đặt vé của khán giả sau khi họ đã chọn concert và chọn các chỗ/slot muốn mua trên layout.

Chức năng chính của module:

- Tạo đơn hàng từ danh sách seat/slot mà user chọn.
- Giữ chỗ tạm thời trong thời gian giới hạn để user thực hiện thanh toán.
- Kiểm tra giới hạn số vé tối đa mỗi user được mua theo từng hạng vé.
- Chống tạo trùng order khi user bấm nhiều lần hoặc request bị retry do mạng chậm.
- Cập nhật trạng thái order theo kết quả thanh toán.
- Phát hành e-ticket sau khi payment thành công.
- Giải phóng seat/slot nếu order hết hạn, bị hủy hoặc payment thất bại.

Module này không trực tiếp xử lý giao dịch với cổng thanh toán. Việc gọi MoMo/VNPAY và xác minh webhook thuộc module Payment. Tuy nhiên, module Order là nơi lưu trạng thái cuối cùng của đơn hàng và quyết định khi nào vé được phát hành.

Các trạng thái chính:

| Trạng thái | Ý nghĩa |
| --- | --- |
| `PENDING` | Order đã được tạo, seat/slot đang được giữ tạm thời, chờ thanh toán |
| `PAID` | Thanh toán thành công, vé đã được phát hành |
| `FAILED` | Thanh toán thất bại, seat/slot được giải phóng |
| `EXPIRED` | Order quá thời gian giữ chỗ, seat/slot được giải phóng |
| `CANCELLED` | User hủy order trước khi thanh toán |
| `REFUNDED` | Order đã thanh toán nhưng được hoàn tiền |

## Luồng chính

### Luồng 1: Tạo order và giữ chỗ

1. Audience mở trang chi tiết concert và chọn một hoặc nhiều seat/slot trên sơ đồ.
2. Frontend gửi request tạo order đến backend, kèm `Idempotency-Key`.
3. Backend xác thực JWT và kiểm tra user có quyền `ticket:reserve`.
4. Backend kiểm tra concert:
   - Concert phải ở trạng thái `PUBLISHED`.
   - Thời gian hiện tại phải nằm trong khoảng mở bán.
   - Hạng vé phải thuộc concert đang mua.
5. Backend kiểm tra các seat/slot:
   - Seat/slot phải tồn tại.
   - Seat/slot phải thuộc đúng hạng vé.
   - Seat/slot phải đang ở trạng thái `AVAILABLE`.
6. Backend kiểm tra giới hạn vé của user:
   - Tổng số vé đã mua thành công.
   - Tổng số vé đang nằm trong order `PENDING` chưa hết hạn.
   - Tổng số vé đang yêu cầu trong request hiện tại.
7. Backend bắt đầu database transaction.
8. Backend lock các row `seats` được chọn bằng `SELECT ... FOR UPDATE`.
9. Backend tạo bản ghi trong `orders` với trạng thái `PENDING`.
10. Backend tạo nhiều dòng `order_items`, mỗi dòng ứng với một seat/slot và có `quantity = 1`.
11. Backend cập nhật trạng thái các seat/slot thành `RESERVED`.
12. Backend tăng `reserved_quantity` của các `ticket_types` liên quan.
13. Backend commit transaction.
14. Backend trả về order detail, tổng tiền, trạng thái `PENDING` và `expires_at`.

Ví dụ user mua 3 vé VIP:

```text
orders
- order_id = O1

order_items
- O1, ticket_type = VIP, seat_id = A-01, quantity = 1
- O1, ticket_type = VIP, seat_id = A-02, quantity = 1
- O1, ticket_type = VIP, seat_id = A-03, quantity = 1
```

### Luồng 2: Thanh toán thành công

1. Payment module nhận webhook thành công từ cổng thanh toán.
2. Payment module xác minh chữ ký và tính hợp lệ của giao dịch.
3. Backend lock order bằng `FOR UPDATE`.
4. Nếu order đã ở trạng thái `PAID`, hệ thống trả về kết quả cũ để tránh xử lý trùng webhook.
5. Nếu order còn `PENDING` và chưa hết hạn:
   - Cập nhật `orders.status = PAID`.
   - Cập nhật `order_items.status = PAID`.
   - Cập nhật `seats.status = SOLD`.
   - Giảm `reserved_quantity`.
   - Tăng `sold_quantity`.
   - Tạo e-ticket trong bảng `tickets`, mỗi `order_item` tạo một ticket.
6. Backend phát event `TicketIssued` để Notification module gửi email/app notification.

### Luồng 3: Order hết hạn

1. Background worker chạy định kỳ để tìm order `PENDING` có `expires_at < now()`.
2. Worker lock các order hết hạn bằng `FOR UPDATE SKIP LOCKED`.
3. Worker chuyển `orders.status = EXPIRED`.
4. Worker chuyển `order_items.status = RELEASED`.
5. Worker chuyển các seat/slot liên quan về `AVAILABLE`.
6. Worker giảm `reserved_quantity` của hạng vé.
7. Worker invalidate cache layout để user khác thấy seat/slot vừa được giải phóng.

### Luồng 4: User hủy order pending

1. Audience gửi request hủy order.
2. Backend kiểm tra order thuộc về user hiện tại.
3. Backend chỉ cho hủy nếu order còn `PENDING`.
4. Backend chuyển order sang `CANCELLED`.
5. Backend giải phóng seat/slot giống luồng order hết hạn.

## Kịch bản lỗi

### Seat/slot đã bị giữ hoặc bán

Nếu một hoặc nhiều seat/slot trong request không còn `AVAILABLE`, backend trả về:

```http
409 Conflict
```

Mã lỗi đề xuất:

```text
SEAT_NOT_AVAILABLE
```

Frontend cần reload lại layout để user chọn chỗ khác.

### User mua vượt giới hạn vé

Nếu tổng số vé đã mua, vé đang pending và vé đang yêu cầu vượt `max_per_user`, backend trả về:

```http
409 Conflict
```

Mã lỗi đề xuất:

```text
TICKET_LIMIT_EXCEEDED
```

### Idempotency key bị gửi lại

Nếu user gửi lại cùng `Idempotency-Key`:

- Nếu payload giống request cũ và order đã tạo thành công, backend trả về order cũ.
- Nếu request cũ đang xử lý, backend trả về `409 Conflict` hoặc `202 Processing`.
- Nếu payload khác request cũ, backend trả về `409 Conflict`.

Mã lỗi đề xuất:

```text
IDEMPOTENCY_CONFLICT
```

### Payment webhook về trễ

Nếu webhook payment thành công về sau khi order đã `EXPIRED`, hệ thống không được tự động phát hành vé ngay.

Cách xử lý:

1. Ghi nhận payment trong bảng `payments`.
2. Đưa giao dịch vào trạng thái cần đối soát.
3. Tùy chính sách, hệ thống có thể refund hoặc yêu cầu admin xử lý thủ công.

### Order hết hạn khi user đang thanh toán

Nếu user quay lại từ payment gateway nhưng order đã `EXPIRED`, backend hiển thị thông báo order đã hết hạn và không cho nhận vé.

### Database transaction lỗi

Nếu transaction tạo order lỗi giữa chừng:

- Không tạo order bán dở.
- Không được giữ seat/slot vĩnh viễn.
- Backend rollback toàn bộ transaction.
- Redis/cache liên quan phải được invalidate nếu đã cập nhật tạm.

## Ràng buộc

- Mỗi order phải thuộc một user và một concert.
- Mỗi `order_item` ứng với đúng một vé và một `seat_id`.
- `order_items.quantity` luôn bằng `1`.
- Một seat/slot không thể nằm trong hai order active cùng lúc.
- Order `PENDING` phải có `expires_at`.
- Thời gian giữ order đề xuất: 5 phút.
- Chỉ order `PENDING` mới được chuyển sang `PAID`, `FAILED`, `EXPIRED` hoặc `CANCELLED`.
- Chỉ order `PAID` mới được phát hành ticket.
- Ticket chỉ được tạo một lần cho mỗi `order_item`.
- Redis có thể dùng để tăng tốc idempotency và lock tạm thời, nhưng PostgreSQL transaction/constraint là source of truth cuối cùng.
- API tạo order bắt buộc có `Idempotency-Key`.
- Backend phải kiểm tra quyền ở server, không tin vào trạng thái UI phía frontend.

## Tiêu chí chấp nhận

- Audience tạo được order từ nhiều seat/slot trong cùng một request.
- User mua nhiều vé cùng hạng vẫn có thể chọn chỗ riêng cho từng vé.
- Hai user không thể giữ cùng một seat/slot ở cùng thời điểm.
- User không thể mua vượt giới hạn `max_per_user`.
- Cùng một `Idempotency-Key` không tạo ra nhiều order trùng.
- Order `PENDING` hết hạn phải tự giải phóng seat/slot.
- Payment thành công chỉ phát hành ticket một lần, kể cả webhook bị gửi lại.
- Payment thất bại hoặc order bị hủy phải giải phóng seat/slot.
- Audience không xem được order của user khác.
- Organizer chỉ xem được order thuộc concert của mình.
- Layout được cập nhật hoặc invalidate cache sau khi seat/slot đổi trạng thái.

