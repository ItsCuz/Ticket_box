# Specification: Payment Processing & Lifecycle Management

## 1. Mô tả tổng quan

- Mục tiêu: Tính năng này chịu trách nhiệm quản lý toàn bộ vòng đời thanh toán của đơn đặt vé, tích hợp với các cổng thanh toán bên thứ ba (VNPAY, MoMo giả lập). Thiết kế tập trung vào việc đảm bảo tính toàn vẹn dữ liệu tài chính, chống trừ tiền trùng lặp (Idempotency), xử lý timeout đồng bộ và tự động đối soát bất đồng bộ để bảo vệ hệ thống dưới tải trọng flash sale.

- Actors:

    - Customer: Khán giả thực hiện thanh toán hóa đơn đặt vé.

    - Payment Gateways (VNPAY / MoMo): Hệ thống trung gian xử lý dòng tiền.

    - Asynchronous Reconcile Worker: Dịch vụ ngầm xử lý đối soát và tự động phục hồi trạng thái đơn hàng khi gặp sự cố timeout.

- Tiền điều kiện (Pre-conditions):

    - Đơn hàng đã được khởi tạo thành công trong bảng orders với trạng thái PENDING.

    - Hạng vé tương ứng trong ticket_types đã được cập nhật tăng reserved_quantity.

    - Các vị trí ghế trong bảng seats đã chuyển sang trạng thái RESERVED và được khóa tạm thời trong vòng 5 phút (Vòng đời của phiên đặt vé).

- State Matrix: 
    - Để chuẩn hóa các kịch bản chuyển đổi trạng thái giữa tầng lưu trữ dữ liệu bền vững và bộ nhớ đệm, hệ thống tuân thủ ma trận trạng thái sau:

| Tác vụ người dùng / Hệ thống | Trạng thái Đơn hàng (orders) | Trạng thái Ghế (seats) | Trạng thái Giao dịch (payments) | Thời gian giữ ghế (expires_at) | Hành vi xử lý tiếp theo |
|------------------------------|------------------------------|------------------------|----------------------------------|--------------------------------|-------------------------|
| 1. Chọn ghế → Tiến hành Checkout | PENDING | RESERVED | Chưa khởi tạo | NOW() + 5 phút | Khóa ghế tạm thời trên Redis/DB, hiển thị bộ đếm ngược trên UI. |
| 2. Bấm nút "Thanh toán" | PENDING | RESERVED | INITIATED | Giữ nguyên | Khởi tạo Idempotency-Key, gọi đồng bộ sang Gateway để lấy Redirect URL. |
| 3a. Webhook báo thành công | PAID | SOLD | SUCCEEDED | Vô hiệu hóa | Cập nhật Incremental Cache lên Redis, phát hành tickets và đẩy tin nhắn Notification qua RabbitMQ. |
| 3b. Webhook báo lỗi rõ ràng (Hủy/Thiếu số dư) | FAILED hoặc CANCELLED | AVAILABLE | FAILED | Vô hiệu hóa | Giải phóng ghế lập tức trên DB và Redis, nhả ghế cho người khác mua ngay. |
| 3c. Quá hạn 5 phút (Hệ thống bình thường) | EXPIRED | AVAILABLE | TIMEOUT | Vô hiệu hóa | Worker tự động quét, hủy đơn hàng, nhả ghế và trừ reserved_quantity. |
| 3d. Hạ cấp khẩn cấp khi Gateway lỗi (Circuit Breaker OPEN) | PENDING | RESERVED | INITIATED hoặc UNKNOWN | Gia hạn tạm thời | Tiếp tục giữ ghế, chờ Gateway phục hồi hoặc thực hiện đối soát bất đồng bộ để xác định kết quả giao dịch. |


## 2. Luồng chính 

### 2.1. Luồng Khởi tạo Thanh toán 

1. Khán giả tại giao diện Checkout chọn phương thức thanh toán (VNPAY hoặc MoMo) và nhấn nút "Thanh toán".

2. Frontend sinh (hoặc tái sử dụng) một mã định dạng duy nhất gắn liền với Booking_ID dưới dạng UUID v4, truyền lên Backend thông qua HTTP Header Idempotency-Key.

3. Payment Service:

    - Kiểm tra tính hợp lệ và duy nhất của Idempotency-Key qua bộ nhớ đệm Redis Atomic Operations bằng lệnh SET key Processing NX PX 300000 (Khóa trong 5 phút để xử lý).

    - Tính toán mã băm SHA-256 của Request Payload (request_fingerprint) để chống hành vi giả mạo (Replay Attack).

4. Backend tạo một bản ghi giao dịch trong bảng payments với trạng thái INITIATED.

5. Backend thực hiện lệnh gọi API đồng bộ sang cổng thanh toán đối tác (MoMo/VNPAY) để yêu cầu cấp phát liên kết thanh toán (Redirect URL). Thời gian chờ tối đa cho request này là 5 giây.

6. Cổng thanh toán trả về URL thành công, Backend lưu thông tin và phản hồi về cho Frontend để điều hướng trình duyệt của khán giả sang trang thanh toán của đối tác.

### 2.2. Luồng Xử lý Kết quả từ Cổng thanh toán 

1. Sau khi khán giả quét mã QR hoặc hoàn tất thanh toán trên giao diện đối tác, Cổng thanh toán gửi một request HTTP POST (Webhook/IPN) về API endpoint của TicketBox (/api/v1/payments/webhook/{provider}).

2. Webhook Receiver Service:

    - Thực hiện xác thực chữ ký số (Checksum/Signature Validation) bằng mã Secret Key của đối tác để đảm bảo request an toàn.

    - Ghi nhận hoặc đối chiếu bản ghi giao dịch dựa trên mã provider_transaction_id. Áp dụng quy tắc First-to-Verify Wins: Nhờ Unique Index (provider, provider_transaction_id), nếu webhook gửi trùng nhiều lần, hệ thống sẽ chặn đứng tại tầng DB, tránh tạo payment lặp lại.

3. Thực hiện khóa dòng dữ liệu của đơn hàng trong Database để xử lý tuần tự: SELECT * FROM orders WHERE id = :order_id FOR UPDATE;.

4. Nếu trạng thái đơn hàng hiện tại là PENDING và chưa quá mốc expires_at:

    - Cập nhật trạng thái orders.status sang PAID.

    - Cập nhật trạng thái payments.status sang SUCCEEDED và lưu raw_payload.

    - Thực hiện Atomic Update trên bảng ticket_types: Giảm reserved_quantity và tăng sold_quantity tương ứng với số vé đã mua thành công.

    - Cập nhật trạng thái của các ghế liên quan trong bảng seats từ RESERVED sang SOLD.

    - Cập nhật trực tiếp trạng thái ghế vật lý lên cụm Redis Hash (Incremental Cache Update) để đồng bộ thông tin sơ đồ ghế ngay lập tức mà không làm rỗng cache toàn bộ.

    - Tạo các bản ghi vé điện tử trong bảng tickets, băm bảo mật mã Token QR (qr_token_hash) và phát hành e-ticket.

5. Backend gửi message xác nhận thanh toán vào RabbitMQ để kích hoạt dịch vụ notification gửi Email/Push thông báo e-ticket cho khán giả bất đồng bộ, giải phóng thread xử lý nhanh nhất.

## 3. Các kịch bản lỗi & Xử lý ngoại lệ (Edge Cases & Exception Flows)

### 3.1. Chống lỗi Trừ tiền hai lần do Người dùng gửi Request trùng (Race Condition)

- Kịch bản: Khán giả bấm nút "Thanh toán" liên tục do mạng chậm, hoặc client tự động retry request cũ khi có tín hiệu mạng trở lại.

- Hành vi hệ thống:

    - Trường hợp 1 (Key có trạng thái Processing): Request thứ hai gửi lên trùng Idempotency-Key nhưng request thứ nhất vẫn đang xử lý ngầm. Redis trả về kết quả tồn tại khóa (Nil). Backend áp dụng cơ chế Fail-Fast, lập tức từ chối thực thi logic thanh toán lần 2 để bảo vệ tài nguyên, trả về mã lỗi HTTP 409 Conflict (hoặc HTTP 202 Accepted) kèm dữ liệu { "status": "Processing" }. Frontend nhận mã này sẽ duy trì trạng thái hiệu ứng Loading và khóa nút bấm.

    - Trường hợp 2 (Key có trạng thái Success): Giao dịch trước đó đã xử lý xong và ghi nhận thành công. Hệ thống đọc thẳng kết quả từ trường response_body lưu trong Redis để trả về ngay cho Client mà không gọi lại Backend hay gọi sang cổng đối tác, tiết kiệm tài nguyên tuyệt đối.

### 3.2. Cổng thanh toán gặp sự cố mất kết nối hoặc Timeout hệ thống

- Kịch bản: Khi gọi sang VNPAY/MoMo để lấy URL, kết nối bị từ chối (Connection Refused) hoặc quá thời gian 5 giây quy định không nhận được phản hồi.

- Hành vi hệ thống:

    - Phân định xử lý lỗi:

        - Nếu là lỗi kết nối mạng vật lý rõ ràng (HTTP 5xx / Connection Refused): Hệ thống thực hiện chiến lược Retry đồng bộ tối đa 2 lần ngay lập tức bằng thuật toán Exponential Backoff kết hợp Full Jitter để thử kết nối tới node khác của đối tác.

        - Nếu là lỗi Timeout quá 5 giây: Hệ thống KHÔNG thực hiện retry đồng bộ để tránh làm nghẽn thread-pool. Luồng xử lý chính lập tức coi request rơi vào vùng xám, trả quyền kiểm soát về cho Client, hạ cấp đơn hàng sang trạng thái PENDING.

    - Kích hoạt luồng Đối soát bất đồng bộ (Asynchronous Reconcile): Hệ thống đóng gói thông tin và đẩy một tác vụ đối soát ngầm (Reconcile Task) vào bộ lưu trữ bền vững (PostgreSQL hoặc Persistent Queue của RabbitMQ) với trạng thái Reconcile_Pending.

### 3.3. Webhook của Cổng thanh toán gửi về chậm khi Đơn hàng đã quá hạn (Expired Webhook)

- Kịch bản: Đơn hàng giữ ghế quy định thời gian thanh toán tối đa là 5 phút. Quá 5 phút khán giả mới hoàn tất thanh toán hoặc do mạng lỗi khiến Webhook gửi về TicketBox vào phút thứ 6, trong khi hệ thống đã chạy worker tự động hủy đơn và giải phóng ghế về trạng thái AVAILABLE.

- Hành vi hệ thống:

    - Khi Webhook gửi về, hệ thống thực hiện lệnh lock row FOR UPDATE và phát hiện trạng thái orders.status đã chuyển thành EXPIRED hoặc CANCELLED.

    - Hệ thống ghi nhận trạng thái giao dịch trong bảng payments là SUCCEEDED kèm theo provider_transaction_id để chứng minh tiền đã được trừ thực tế từ tài khoản khách hàng.

    - Hệ thống tuyệt đối không phát hành vé tự động vì ghế cũ có thể đã bị người khác mua mất. Đơn đặt vé được chuyển sang trạng thái đặc biệt cần xử lý nghiệp vụ: MANUAL_REVIEW_REQUIRED (hoặc tự động tạo yêu cầu hoàn tiền AUTO_REFUND_PENDING) để Ban tổ chức hoàn trả lại tiền cho khách hàng.

### 3.4. Cổng thanh toán trả kết quả thất bại chủ động

- Kịch bản: Khán giả chủ động bấm nút "Hủy giao dịch" tại trang thanh toán của đối tác, hoặc thẻ tín dụng/ví điện tử gửi thông báo từ chối thanh toán do sai mã định danh/không đủ số dư. Cổng thanh toán gửi ngay Webhook báo thất bại về hệ thống TicketBox.

- Hành vi hệ thống:

    - Webhook Receiver Service bắt được request, verify chữ ký số và thực thi lệnh lock row đơn hàng FOR UPDATE.

    - Hệ thống cập nhật payments.status = 'FAILED' và orders.status = 'FAILED' (hoặc CANCELLED).

    - Hệ thống chủ động giải phóng tài nguyên lập tức mà không chờ hết hạn 5 phút:

        - Thực hiện câu lệnh SQL chuyển trạng thái seats.status từ RESERVED về lại AVAILABLE.

        - Cập nhật trực tiếp lên Redis Hash để nhả ghế cho các khách hàng khác đang xếp hàng có thể chọn mua ngay lập tức.

        - Thực hiện Atomic Update giảm reserved_quantity trên bảng ticket_types.

### 3.5. Phát hiện bất thường và gian lận tài chính 

- **Phát hiện tấn công giả mạo Webhook (Fake Webhook / Replay Attack Detection):**
    - *Quy tắc phát hiện*: Khi API nhận được request Webhook báo kết quả từ MoMo/VNPAY, hệ thống băm (Hash) lại Payload mới và đối chiếu với trường `request_fingerprint` đã lưu trong Redis. Nếu mã hash không trùng khớp, hoặc chữ ký số (Signature) không hợp lệ, hệ thống kết luận đây là hành vi giả mạo kết quả thanh toán.
    - *Hành vi hệ thống*: Lập tức từ chối xử lý, trả về mã lỗi `HTTP 400 Bad Request`. Đồng thời, hệ thống ghi nhận một bản ghi log thất bại với `action_code: DATA_OWNERSHIP_VIOLATION` và gửi cảnh báo khẩn cấp đến Ban quản trị hệ thống để chặn IP nguồn gửi request độc hại.

- **Phát hiện hành vi Spam Request Thanh toán:**
    - *Quy tắc phát hiện*: Hệ thống áp dụng thuật toán Token Bucket dựa trên cặp định danh `User_ID + Event_ID`. Nếu một tài khoản cố tình gửi request giữ ghế và thanh toán vượt quá hạn mức cho phép (quá 2 lần/giây).
    - *Hành vi hệ thống*: Kích hoạt cơ chế phòng thủ Fail-Fast, lập tức từ chối xử lý request và trả về mã lỗi `HTTP 429 Too Many Requests`. Đồng thời, tài khoản đó sẽ tự động bị đưa vào danh sách nghi vấn spam và bị giới hạn quyền đặt vé đối với sự kiện đó trong vòng 10 phút để đảm bảo tính công bằng cho các khán giả khác.

## 4. Các ràng buộc kỹ thuật & Thiết kế chi tiết (Technical Constraints)

### 4.1. Cơ chế cô lập lỗi đối tác bằng Circuit Breaker

Để bảo vệ toàn bộ hệ thống TicketBox không bị sập dây chuyền (Cascading Failure) khi cổng thanh toán đối tác bị tê liệt hoàn toàn, hệ thống áp dụng cấu hình Circuit Breaker cho Payment Service với các tham số cụ thể:

- Sliding Window: Count-Based hoặc Time-Based theo dõi trong 30 giây gần nhất.

- Minimum Number of Calls: Yêu cầu tối thiểu 10 request gọi sang cổng thanh toán để bắt đầu tính tỷ lệ lỗi, tránh trường hợp kích hoạt sai khi hệ thống mới khởi động.

- Failure Rate Threshold: Đạt ngưỡng 50% (Nếu quá một nửa số request gọi sang MoMo/VNPAY bị timeout hoặc trả về lỗi 5xx), mạch điện sẽ tự động chuyển sang trạng thái OPEN.

- Wait Duration in Open State: Mạch sẽ ngắt hoàn toàn và cô lập cổng thanh toán đó trong vòng 30 giây. Toàn bộ request mua vé qua cổng lỗi trong thời gian này sẽ bị chặn ngay lập tức tại API Gateway.

### 4.2. Hạ cấp tính năng mượt mà (Advanced Graceful Degradation)
Khi Circuit Breaker của một cổng thanh toán chuyển sang trạng thái OPEN:

- Multi-Gateway Fallback: Hệ thống tự động disable cổng thanh toán lỗi trên giao diện UI của Web/Mobile, hiển thị dòng trạng thái "Phương thức thanh toán này hiện đang bảo trì" và chủ động ưu tiên đề xuất các phương thức thay thế còn hoạt động (Ví dụ: Chuyển từ MoMo sang VNPAY hoặc Thẻ quốc tế).

- Asynchronous Payment Mode (Giữ ghế khẩn cấp): Trong trường hợp toàn bộ cổng thanh toán tê liệt vào giờ cao điểm Flash Sale, hệ thống cho phép hạ cấp luồng nghiệp vụ: Chấp nhận cho khán giả tạo đơn hàng thành công, tự động nâng thời gian giữ ghế tạm thời từ 5 phút lên tối đa 15 phút và chuyển đơn hàng về trạng thái Pending Payment. Khán giả nhận được thông báo mềm yêu cầu quay lại hoàn tất thanh toán sau khi hệ thống đối tác phục hồi mà không bị hủy mất vị trí ghế đã giành giật thành công.

### 4.3. Thuật toán vận hành Worker đối soát bất đồng bộ (Reconcile Strategy)

Hệ thống triển khai một tập hợp các Background Worker chạy độc lập để tiêu thụ các tác vụ lưu trong hàng đợi Reconcile Task.

- Để tránh gây quá tải (Retry Storm) cho cả hạ tầng nội bộ lẫn hệ thống API của đối tác, Worker bắt buộc phải áp dụng chiến lược giãn cách Exponential Backoff kết hợp Full Jitter theo công thức tính toán thời gian chờ giữa các lần thử lại:

$$\text{Wait\_Time} = \text{Random}(0,\ \text{Base\_Interval} \times 2^{\text{attempt}})$$

- Các mốc thời gian Polling truy vấn trạng thái giao dịch (Query Order Status API của đối tác) được thiết lập tăng dần một cách ngẫu nhiên hóa: Thử lại sau 30 giây, 2 phút, 5 phút, 15 phút, và tối đa là 1 giờ cho đến khi xác định được trạng thái cuối cùng của dòng tiền.

## 5. Tiêu chí chấp nhận (Acceptance Criteria - AC)

### AC 1: Khởi tạo thanh toán thành công và chống lỗi oversell

- Given: Khán giả Customer_A có đơn hàng Order_01 hợp lệ ở trạng thái PENDING, các ghế liên quan đang được khóa RESERVED thành công trên Redis và Database.

- When: Customer_A chọn cổng thanh toán MoMo và nhấn nút xác nhận đặt lệnh.

- Then: Hệ thống tạo bản ghi payments trạng thái INITIATED, gọi thành công sang MoMo trong vòng < 5 giây, nhận về link redirect hợp lệ và trả về cho client điều hướng an toàn.

### AC 2: Chống trừ tiền 2 lần khi khán giả lạm dụng spam nút bấm (Idempotency)

- Given: Khán giả Customer_B thực hiện thanh toán cho đơn hàng Order_02. Hệ thống đang xử lý request thanh toán đầu tiên của đơn hàng này và khóa Idempotency-Key trên Redis với trạng thái Processing.

- When: Do sốt ruột, Customer_B liên tục click chuột 3 lần vào nút "Thanh toán" trong cùng một giây.

- Then: 2 request gửi lên sau lập tức bị chặn đứng tại tầng API Gateway, hệ thống trả về mã phản hồi HTTP 409 Conflict kèm thông tin hệ thống đang xử lý giao dịch gốc, tuyệt đối không gửi lệnh thanh toán trùng lặp sang cổng đối tác.

### AC 3: Tự động phục hồi trạng thái đơn hàng sau sự cố cổng thanh toán bị Timeout

- Given: Đơn hàng Order_03 rơi vào trạng thái lỗi vùng xám do cổng VNPAY bị timeout quá 5 giây khi xử lý. Đơn hàng bị hạ cấp tạm thời sang trạng thái PENDING trên UI và một tác vụ Reconcile Task được tạo ra dưới DB. Khán giả thực tế đã bị trừ tiền trên app ngân hàng.

- When: Sau đó 2 phút, cổng VNPAY khôi phục kết nối ổn định. Worker ngầm chạy luồng đối soát tự động kích hoạt cuộc gọi ngầm truy vấn trạng thái đơn hàng sang VNPAY.

- Then: Worker nhận được kết quả xác nhận giao dịch thành công từ VNPAY, tự động cập nhật trạng thái đơn hàng sang PAID, chuyển trạng thái các ghế liên quan từ RESERVED sang SOLD, sinh mã vé điện tử tickets và bắn notification báo e-ticket thành công cho khách hàng, hoàn tất quy trình tự phục hồi dữ liệu tự động.

### AC 4: Giải phóng tài nguyên lập tức khi nhận tin báo lỗi rõ ràng từ Webhook

- Given: Khán giả Customer_C đang có đơn hàng Order_04 giữ vị trí ghế Seat_A10 ở trạng thái RESERVED.

- When: Customer_C thực hiện thanh toán tại giao diện MoMo nhưng bấm nút "Từ chối giao dịch" khiến MoMo bắn Webhook báo lỗi loại User_Cancelled về hệ thống.

- Then: Ngay khi tiếp nhận Webhook, hệ thống cập nhật đơn hàng thành CANCELLED, đồng thời đưa trạng thái ghế Seat_A10 trên cả PostgreSQL và Redis Cache về lại trạng thái AVAILABLE ngay tại giây đó.

### AC 5: Kích hoạt chế độ Giữ ghế khẩn cấp 15 phút khi cổng đối tác sập

- Given: Cụm Circuit Breaker của cổng MoMo đang chuyển sang trạng thái OPEN do tỷ lệ timeout vượt quá 50%.

- When: Khán giả Customer_D tiến hành Checkout đơn hàng Order_05 tại thời điểm này.

- Then: API Gateway từ chối tạo giao dịch đồng bộ sang MoMo, tự động ẩn phương thức MoMo trên giao diện và kích hoạt chế độ Asynchronous Payment Mode. Đơn hàng Order_05 được thiết lập trường thời gian hết hạn kéo dài lên thành NOW() + 15 phút, ghế của Customer_D vẫn được bảo vệ an toàn ở trạng thái RESERVED để chờ cổng thanh toán khôi phục.
