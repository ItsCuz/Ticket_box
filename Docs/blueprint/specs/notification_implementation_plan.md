# Kế Hoạch Triển Khai: Module Thông Báo Đa Kênh (Notification Module)

Hệ thống thông báo cho nền tảng **TicketBox** được thiết kế theo **Strategy Pattern** kết hợp xử lý bất đồng bộ qua **RabbitMQ**, đáp ứng trọn vẹn 3 yêu cầu cốt lõi của đồ án:
1. **Xác nhận mua vé thành công**: Gửi thông báo trên App (`IN_APP`) và Email (`EMAIL`) kèm E-Ticket (mã vé, thông tin sự kiện, ghế ngồi và QR Code).
2. **Nhắc nhở sự kiện trước 24 giờ**: Hệ thống tự động gửi nhắc nhở cho khán giả trước khi concert diễn ra qua Cron Job tự động + API kích hoạt thủ công khi demo.
3. **Khả năng mở rộng (Extensibility - Plug & Play)**: Kiến trúc cho phép dễ dàng bổ sung kênh mới (`ZALO`, `SMS`) mà không cần thay đổi bất kỳ dòng code nào trong luồng xử lý Đơn hàng hay Sự kiện.

---

## Kiến Trúc Tổng Thể (System Architecture)

```mermaid
graph TD
    A[Payment Service / IPN Webhook] -->|1. Publish Event| Q(RabbitMQ: ticketbox.notification.queue)
    B[Concert Reminder Cron / API Trigger] -->|1. Publish Event| Q
    
    Q -->|2. Consume Async| C[NotificationConsumer]
    C -->|3. Save & Dispatch| D[NotificationDispatcherService]
    
    D -->|Strategy Lookup| E{Notification Provider Registry}
    
    E -->|channel: IN_APP| P1[InAppNotificationProvider]
    E -->|channel: EMAIL| P2[EmailNotificationProvider]
    E -->|channel: ZALO| P3[ZaloOaNotificationProvider - Skeleton]
    E -->|channel: SMS| P4[SmsNotificationProvider - Skeleton]
    
    P1 -->|Lưu DB is_read=false| DB[(PostgreSQL)]
    P2 -->|Nodemailer HTML / Dev Mock| MailServer[SMTP Server / Log Dev]
    P3 -->|Zalo OA Adapter| Zalo[Zalo OA API / Stub]
    P4 -->|SMS Gateway Adapter| SMS[SMS Gateway / Stub]
```

---

## Proposed Changes

### Core Notification Module (`src/core/notification/`)

#### [NEW] [notification.interface.ts](file:Ticket_box/backend/src/core/notification/interfaces/notification.interface.ts)
- Định nghĩa interface `INotificationProvider`:
  ```typescript
  export interface INotificationProvider {
    readonly channel: NotificationChannel;
    send(notification: NotificationPayload): Promise<boolean>;
  }
  ```

#### [NEW] [in-app.provider.ts](file:Ticket_box/backend/src/core/notification/providers/in-app.provider.ts)
- Implement `INotificationProvider` cho kênh `IN_APP`: Cập nhật/lưu trạng thái thông báo hiển thị trên ứng dụng.

#### [NEW] [email.provider.ts](file:Ticket_box/backend/src/core/notification/providers/email.provider.ts)
- Implement `INotificationProvider` cho kênh `EMAIL`:
  - Dùng `nodemailer` với HTML template responsive đẹp mắt cho E-Ticket (hiển thị thông tin Concert, địa điểm, suất diễn, ghế ngồi, QR code).
  - Cơ chế tự động Fallback: Nếu cấu hình SMTP đầy đủ sẽ gửi email thật; nếu chưa có SMTP sẽ tự động sang chế độ Dev Mock (ghi log payload + tạo file preview).

#### [NEW] [zalo-oa.provider.ts](Ticket_box/backend/src/core/notification/providers/zalo-oa.provider.ts) & [sms.provider.ts](file:Ticket_box/backend/src/core/notification/providers/sms.provider.ts)
- Skeleton/Stub providers cho `ZALO` và `SMS`, chứng minh tính Plug & Play theo chuẩn đồ án.

#### [NEW] [notification-dispatcher.service.ts](file:Ticket_box/backend/src/core/notification/notification-dispatcher.service.ts)
- Service trung gian quản lý Registry các Provider.
- Nhận request gửi thông báo -> Tạo bản ghi `Notification` trong DB -> Điều phối đến đúng Provider theo `channel`.

#### [NEW] [notification.consumer.ts](file:Ticket_box/backend/src/core/notification/notification.consumer.ts)
- Lắng nghe message từ RabbitMQ queue `RABBITMQ_NOTIFICATION_QUEUE` (hoặc fallback xử lý đồng bộ nếu RabbitMQ không khả dụng) để gửi thông báo không làm nghẽn luồng chính.

---

### Tích Hợp Luồng Thanh Toán Mua Vé Thành Công

#### [MODIFY] [payment.service.ts](file:Ticket_box/backend/src/modules/customer/payment/payment.service.ts)
- Khi thanh toán thành công (`status === 'SUCCESS'`) và vé (`Ticket`) đã được tạo:
  - Bắn sự kiện gửi `TICKET_CONFIRMATION` cho cả 2 kênh `IN_APP` và `EMAIL` kèm dữ liệu chi tiết vé.

---

### Module Nhắc Nhở Trước 24 Giờ (`src/modules/admin/reminder/` hoặc `src/core/notification/reminder/`)

#### [NEW] [concert-reminder.service.ts](file:Ticket_box/backend/src/core/notification/reminder/concert-reminder.service.ts)
- `@Cron('0 0 * * * *')` (quét định kỳ mỗi giờ):
  - Tìm các `Concert` diễn ra trong khoảng từ `now + 24h` đến `now + 25h`.
  - Tìm tất cả khán giả có vé `VALID` cho sự kiện đó và gửi thông báo `REMINDER_24H` (`IN_APP` + `EMAIL`).

#### [NEW] [concert-reminder.controller.ts](file:Ticket_box/backend/src/core/notification/reminder/concert-reminder.controller.ts)
- API Endpoint `POST /api/v1/admin/reminders/trigger-24h`:
  - Cho phép Admin hoặc Giảng viên/Nhóm phát triển kích hoạt thủ công tiến trình nhắc nhở 24h ngay lập tức khi demo đồ án (có thể truyền `concertId` hoặc quét toàn bộ).

---

## Verification Plan

### Automated Tests / Lệnh Kiểm Tra
1. **Kiểm tra build TypeScript**:
   ```powershell
   cd backend
   npm run build
   ```
2. **Kiểm tra luồng gửi xác nhận mua vé**:
   - Chạy thanh toán hoặc trigger sim IPN -> Kiểm tra DB bảng `Notification` xuất hiện 2 bản ghi (`IN_APP` và `EMAIL` với trạng thái `SENT`).
   - Kiểm tra log Email Mock hoặc Hộp thư thật nhận được E-Ticket HTML đẹp mắt.
3. **Kiểm tra API kích hoạt thủ công lời nhắc 24h (Demo Trigger)**:
   - Gọi endpoint `POST http://localhost:3000/api/v1/admin/reminders/trigger-24h`.
   - Kiểm tra DB tạo thông báo `REMINDER_24H` cho các khán giả có vé hợp lệ.
