# Đặc tả Tính năng: Module Hệ Thống Thông Báo & Nhắc Nhở (Notification Module)

## 1. Mô tả
Module Notification chịu trách nhiệm quản lý, tạo lập và phát hành toàn bộ các thông điệp tương tác tới khán giả. Module bao gồm việc gửi Email xác nhận kèm mã QR e-ticket ngay lập tức sau khi thanh toán thành công (Transactional Notification) và chạy các tiến trình tự động quét hệ thống để gửi thông báo nhắc nhở trước khi sự kiện diễn ra 24 giờ (Automated Reminder Job). Module được thiết kế theo kiến trúc mở nhằm đảm bảo dễ dàng tích hợp thêm các kênh truyền thông mới (Zalo OA, SMS) trong tương lai mà không làm ảnh hưởng đến mã nguồn lõi.

---

## 2. Luồng nghiệp vụ

### A. Luồng Gửi thông báo xác nhận tức thời (Transactional Notification)
1. Ngay khi API đặt vé nhận tín hiệu thanh toán thành công từ cổng MoMo/VNPAY thông qua Webhook IPN, hệ thống cập nhật cơ sở dữ liệu PostgreSQL và phát hành một sự kiện `payment.success` (chứa thông tin `order_id` và khách hàng) vào **RabbitMQ Exchange**.
2. **RabbitMQ** định tuyến tin nhắn sự kiện này vào hàng đợi bền vững `notification.email.queue` để xử lý bất đồng bộ, giải phóng băng thông cho luồng xử lý chính.
3. **Background Worker** (Node.js) đóng vai trò là Consumer liên tục lắng nghe hàng đợi để bốc dữ liệu ra thực thi ngầm:
   * Worker truy vấn PostgreSQL để lấy thông tin chi tiết các mã vé (`ticket_code`) vừa sinh của đơn hàng.
   * Sử dụng thư viện chuyên dụng để render mã QR code dạng hình ảnh từ chuỗi băm bảo mật của vé.
   * Tiến hành sinh (generate) file vé điện tử dạng PDF chuyên nghiệp chứa đầy đủ thông tin vị trí ghế, điều khoản tham gia và mã QR code hình ảnh nói trên.
4. Worker kích hoạt module thông báo để gửi Email kèm tệp e-ticket PDF đính kèm về hòm thư của khán giả thông qua dịch vụ SMTP/Nodemailer, đồng thời đẩy một thông báo Push Notification qua Firebase Cloud Messaging (FCM) để hiển thị ngay trên Web/App của khách hàng.

### B. Luồng Hàng đợi nhắc nhở tự động trước 24 giờ (Automated Reminder Job)
1. Hệ thống thiết lập một tiến trình chạy ngầm tự động (Cronjob/Worker) thực thi với chu kỳ **cứ mỗi 1 tiếng quét hệ thống một lần**.
2. Tiến trình thực hiện truy vấn vào cơ sở dữ liệu PostgreSQL để lọc ra toàn bộ các đơn hàng đã thanh toán thành công (`status = 'Paid'`) thuộc các Concert có thời gian bắt đầu nằm trong khung giờ đúng 24 giờ tiếp theo.
3. Danh sách thông tin khách hàng đủ điều kiện được gom lại và đẩy thành các Job xử lý vào hàng đợi `notification.reminder.queue` trên **RabbitMQ**.
4. Background Worker tiêu thụ hàng đợi này, tự động lặp qua danh sách và gọi nhà cung ứng dịch vụ để gửi email nhắc nhở hàng loạt tới khán giả về thời gian, địa điểm, sơ đồ khán đài và các lưu ý chuẩn bị sẵn mã QR tại cổng kiểm soát.

---

## 3. Kiến trúc mở rộng kênh gửi (Open-Extension Architecture)
Để đảm bảo hệ thống dễ dàng bổ sung các kênh thông báo mới như Zalo OA hay SMS trong tương lai theo đúng yêu cầu thiết kế, module áp dụng cấu trúc **Strategy/Factory Pattern** trong JavaScript/Node.js:

* **Định nghĩa lớp cơ sở (Interface/Abstract Class):**
```javascript
class BaseNotificationProvider {
    async sendAsync(recipient, message, payload) {
        throw new Error("Phương thức sendAsync() bắt buộc phải được cài đặt cụ thể!");
    }
}
```
* **Cài đặt các dịch vụ cụ thể (Concrete Strategies):**
Hệ thống ban đầu hiện thực hóa hai nhà cung cấp là EmailProvider (sử dụng thư viện Nodemailer/SendGrid) và AppPushProvider (sử dụng Firebase Admin SDK).

* **Vận hành Factory điều phối:**
Toàn bộ mã nguồn nghiệp vụ của hệ thống chỉ giao tiếp qua NotificationFactory. Khi Ban tổ chức yêu cầu tích hợp thêm kênh Zalo OA, thành viên phụ trách chỉ cần phát triển một lớp ZaloProvider kế thừa từ BaseNotificationProvider và đăng ký vào Factory, tuyệt đối không cần chỉnh sửa hay làm gián đoạn mã nguồn hiện tại của luồng đặt vé hay thanh toán.
## 4. Kịch bản lỗi & Xử lý ngoại lệ
Lỗi sập dịch vụ bên thứ ba (Server SMTP/Gateway API bị lỗi hoặc nghẽn): Khi Background Worker gọi lệnh gửi Mail/Push thông báo nhưng nhà cung cấp bên thứ ba trả về lỗi timeout hoặc từ chối dịch vụ.

* Cách xử lý: Worker sẽ từ chối xác nhận tin nhắn với RabbitMQ (gửi lệnh nack kèm thuộc tính requeue = true). Tin nhắn sự kiện sẽ tự động quay ngược lại hàng đợi để chờ một Worker khác bốc ra xử lý lại (Retry) sau một khoảng thời gian trễ có cấu hình. Cơ chế cô lập lỗi này đảm bảo thông báo gửi vé của khách hàng không bao giờ bị mất vĩnh viễn khỏi hệ thống.
## 5. Ràng buộc
Nội dung email Transaction đính kèm vé QR phải được tối ưu hóa dung lượng hình ảnh và nén tệp PDF để tổng dung lượng tệp gửi đi không vượt quá 2MB, tránh việc bị bộ lọc an ninh của các nhà cung cấp email lớn (Gmail, Outlook) đánh dấu là thư rác (Spam).

Hàng đợi RabbitMQ xử lý nhắc nhở và thông báo phải được cấu hình thuộc tính bền vững durable = true kết hợp thuộc tính tin nhắn persistent = true để đảm bảo không bị thất lạc danh sách Job kể cả khi Container RabbitMQ bị khởi động lại đột ngột.
## 6. Tiêu chí chấp nhận
Khán giả phải nhận được email xác nhận e-ticket chứa QR code trong vòng tối đa 30 giây kể từ tích tắc cổng thanh toán MoMo/VNPAY gửi kết quả IPN thành công về hệ thống.

Hệ thống gửi nhắc nhở tự động 24 giờ phải hoạt động chính xác theo chu kỳ quét, đảm bảo tính lũy kế, không gửi trùng lặp 2 lần email nhắc nhở cho cùng một tài khoản trong cùng một sự kiện concert.