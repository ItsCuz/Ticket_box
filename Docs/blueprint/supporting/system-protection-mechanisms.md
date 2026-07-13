# System Protection Mechanisms

## 1. Burst Traffic Control

### 1.1. Problem Statement

Hệ thống TicketBox có thể phải xử lý lưu lượng truy cập cực lớn khi mở bán vé cho các sự kiện nổi tiếng. Trong các thời điểm cao điểm, hàng chục nghìn người dùng có thể đồng thời gửi request truy cập trang sự kiện, chọn ghế và thanh toán.

Nếu không có cơ chế kiểm soát phù hợp:

* API backend có thể bị quá tải,
* database connection pool bị exhausted,
* latency tăng đột biến,
* cascading failure có thể xảy ra trên toàn hệ thống.

Do đó, hệ thống cần một cơ chế kiểm soát traffic nhằm:

* bảo vệ backend service,
* duy trì availability,
* đảm bảo fairness giữa người dùng,
* hạn chế bot traffic và abusive request.

---

### 1.2. Candidate Approaches

| Algorithm      | Ưu điểm                     | Nhược điểm                       |
| -------------- | --------------------------- | -------------------------------- |
| Fixed Window   | Đơn giản, dễ triển khai     | Không xử lý tốt traffic burst    |
| Sliding Window | Chính xác hơn Fixed Window  | Tốn memory và computational cost |
| Leaky Bucket   | Traffic ổn định             | Không phù hợp burst ngắn hợp lệ  |
| Token Bucket   | Cho phép short burst hợp lý | Phức tạp hơn Fixed Window        |

---

### Chosen Solution: Token Bucket

Hệ thống lựa chọn **Token Bucket** làm cơ chế rate limiting chính tại API Gateway nhằm kiểm soát tải đột biến trong thời điểm mở bán vé.

### TicketBox Traffic Characteristics

Workload của hệ thống TicketBox có đặc điểm rất khác so với các hệ thống CRUD thông thường.

Trong thời điểm mở bán:

* hàng chục nghìn người dùng truy cập gần như đồng thời, mỗi người thường thực hiện nhiều request liên tiếp trong vài giây đầu tiên.
* traffic có tính burst cực cao, nhưng phần lớn burst này là hành vi hợp lệ của người dùng thật.

Ví dụ:

* user refresh trang concert liên tục,
* request seat availability nhiều lần,
* retry request khi mạng chậm,
* gửi nhiều request chọn ghế gần như cùng lúc.

Điều này tạo ra một loại workload: có burst traffic rất lớn, nhưng không hoàn toàn là malicious traffic.

Do đó, cơ chế rate limiting cần: cho phép burst ngắn hợp lệ nhưng vẫn giới hạn request rate trung bình, đồng thời bảo vệ backend khỏi overload.

### Tại sao Token Bucket là lựa chọn phù hợp cho TicketBox?

Lý do là vì: 

* cho phép xử lý burst traffic ngắn hạn,
* không reject request hợp lệ quá sớm,
* vẫn đảm bảo giới hạn throughput dài hạn.

Cơ chế hoạt động:

* mỗi user/IP có một bucket token,
* token được refill đều theo thời gian,
* request chỉ được xử lý nếu bucket còn token.

Điều này cho phép: user tích lũy token trong thời gian nhàn rỗi, sau đó sử dụng nhiều request liên tiếp trong thời điểm mở bán.

Ví dụ:

```text
Bucket Capacity: 20 tokens
Refill Rate: 5 tokens/second

Nếu user không gửi request trong vài giây: bucket sẽ đầy token.

Khi mở bán: user có thể gửi burst khoảng 20 request ngay lập tức, nhưng sau đó request rate sẽ bị giới hạn theo refill rate.

Đây là behavior rất phù hợp với hành vi refresh liên tục của user thật, nhưng vẫn ngăn bot spam request vô hạn.
```


### Tại sao các phương pháp khác không phù hợp?

#### Fixed Window

Fixed Window chia thời gian thành các khoảng cố định. Vấn đề với TicketBox là traffic tập trung cực mạnh tại boundary của time window.

Ví dụ:

```text
Fixed Window: tối đa 100 request/phút.
User gửi:
    - 100 request tại giây 59
    - thêm 100 request tại giây 60

Kết quả: 200 request được xử lý gần như liên tục, tạo traffic spike rất lớn khiến backend dễ bị overload.
```

Điều này đặc biệt nguy hiểm với TicketBox vì hàng chục nghìn user có thể cùng truy cập tại thời điểm mở bán. Thêm vào đó, điểm yếu của Fixed Window là nó quá máy móc. Thuật toán này rất dễ 'hạ sát' nhầm người dùng thật, chỉ vì họ có thói quen bấm F5 hoặc click nút mua liên tục vài lần ngay khi vừa mở bán.

User experience sẽ bị ảnh hưởng đáng kể vì request hợp lệ bị reject, seat availability hiển thị chậm, cũng như tăng khả năng user spam retry nhiều hơn.

#### Sliding Window

Sliding Window cải thiện fairness tốt hơn Fixed Window bằng cách: tính request trên rolling time window giúp tránh traffic spike tại boundary. Tuy nhiên, TicketBox không chỉ cần fairness mà còn cần xử lý burst hợp lệ với latency thấp, cũng như hoạt động hiệu quả ở quy mô rất lớn.

Sliding Window có một số hạn chế:

* Higher Memory & Computational Cost: nó cần lưu timestamp request hoặc maintain rolling counter phức tạp hơn. Trong peak traffic có hàng chục nghìn user đồng thời với hàng triệu request/phút. Việc tracking sliding window cho toàn bộ user làm tăng memory usage, tăng CPU overhead tại gateway layer.

* Too Strict for Legitimate Burst: Sliding Window ưu tiên fairness cao nhưng lại không thân thiện với burst traffic hợp lệ ngắn hạn. Ví dụ: user refresh seat availability nhiều lần trong vài giây đầu mở bán, request có thể bị throttle sớm dù hành vi hoàn toàn hợp lệ. Trong TicketBox, burst ngắn là expected behavior, không phải abnormal behavior.

#### Leaky Bucket

Mặc dù Leaky Bucket giúp dòng traffic đổ vào backend cực kỳ ổn định và đều đặn nhờ tốc độ đầu ra cố định, nhưng nó lại không hợp với một hệ thống như TicketBox. Vào thời điểm mở bán vé, cái TicketBox cần không phải là một dòng traffic 'êm đềm, chậm rãi', mà là khả năng phản hồi và xử lý phản ứng cực nhanh cho những khách hàng đang giành giật từng giây để mua vé.

Hạn chế lớn nhất của Leaky Bucket trong bài toán này là hệ quả tăng nghẽn độ trễ. Bằng cách đưa request vào queue để điều tiết tải đầu ra ổn định, thuật toán vô tình bắt các request đến sau gánh chịu thời gian chờ đợi kéo dài. Trong kịch bản săn vé concert đầy cạnh tranh, vài giây delay đồng nghĩa với việc user bị mất lượt giữ chỗ, biến trải nghiệm mua sắm trở thành một thảm họa.

### Tại sao Token Bucket là the Best Trade-off?

| Criteria                | Fixed Window | Sliding Window | Leaky Bucket | Token Bucket |
| ----------------------- | ------------ | -------------- | ------------ | ------------ |
| Burst Handling          | Poor         | Medium         | Poor         | Excellent    |
| Fairness                | Low          | High           | Medium       | High         |
| User Experience         | Medium       | Medium         | Poor         | Excellent    |
| Latency                 | Low          | Medium         | High         | Low          |
| Distributed Scalability | High         | Medium         | High         | High         |
| Flash Sale Suitability  | Poor         | Medium         | Poor         | Excellent    |

Token Bucket mang lại sự cân bằng tốt nhất giữa:

* backend protection,
* user experience,
* throughput,
* scalability,
* burst tolerance.

Đây là lý do hệ thống TicketBox lựa chọn Token Bucket thay vì: Fixed Window, Sliding Window, hoặc Leaky Bucket.

---

### Architecture

```text id="1g6zv8"
Client Request
      ↓
API Gateway
      ↓
Token Bucket Rate Limiter
      ↓
Application Services
```

Mỗi user hoặc IP sẽ có: token capacity và token refill rate riêng.

### Additional Protection

Ngoài rate limiting, TicketBox còn áp dụng queue-based processing cho một số tác vụ không cần xử lý đồng bộ ngay lập tức. Cụ thể, các tác vụ như: gửi email xác nhận booking, gửi notification,... được xử lý theo hướng event-driven thay vì thực hiện trực tiếp trong request-response cycle.

Ví dụ:

```text id="4b0z7q"
Booking Success
      ↓
Publish Event
      ↓
Email Service Consumer
      ↓
Send Confirmation Email
```

Cách tiếp cận này giúp:

* giảm thời gian phản hồi cho người dùng,
* tránh các tác vụ phụ làm block booking request,
* giảm áp lực lên backend trong thời điểm traffic tăng cao.

Trong bối cảnh TicketBox, khi có lượng lớn giao dịch đồng thời trong thời gian mở bán vé, việc tách các non-critical task ra khỏi luồng xử lý chính giúp hệ thống ổn định hơn và hạn chế cascading failure khi một service phụ gặp sự cố.

---

## 2. Payment Gateway Failure Handling

### 2.1. Problem Statement

Payment Gateway như VNPAY hoặc MoMo có thể:

* timeout,
* trả lỗi liên tục,
* phản hồi chậm,
* hoặc hoàn toàn unavailable.

Nếu backend tiếp tục retry vô hạn:

* thread pool có thể bị exhausted,
* latency lan rộng sang các service khác,
* cascading failure xảy ra toàn hệ thống.

Do đó cần cơ chế:

* cô lập lỗi payment service,
* giảm phụ thuộc runtime,
* duy trì stability của toàn hệ thống,
* đồng thời đảm bảo tính toàn vẹn dữ liệu giao dịch.

### Chosen Solution: Circuit Breaker + Graceful Degradation

Hệ thống sử dụng:

* Circuit Breaker pattern,
* kết hợp Graceful Degradation,
* Retry với Exponential Backoff,
* Idempotency Key,
* và Asynchronous Reconcile mechanism.

### 2.2. Circuit Breaker
#### Tại sao chọn Circuit Breaker?

Circuit Breaker giúp:

* ngăn backend tiếp tục gọi tới payment service đang lỗi,
* giảm resource consumption,
* tránh cascading failure.

So với retry đơn thuần:

* retry liên tục có thể khiến tình trạng tệ hơn,
* tăng latency toàn hệ thống,
* làm payment gateway càng quá tải.

Circuit Breaker đặc biệt phù hợp với TicketBox vì:

* hệ thống phụ thuộc trực tiếp vào payment gateway để finalize booking,
* traffic tăng đột biến trong thời điểm mở bán vé có thể làm gateway đối tác trở nên không ổn định,
* failure từ payment provider có khả năng lan rộng sang booking service nếu không được cô lập.

#### Circuit Breaker States

```text id="nq0v8c"
Closed
   ↓ (failure threshold exceeded)
Open
   ↓ (cooldown timeout)
Half-Open
   ↓
Closed / Open
```

#### State Description

| State     | Description                      |
| --------- | -------------------------------- |
| Closed    | Request hoạt động bình thường    |
| Open      | Chặn request tới payment gateway |
| Half-Open | Cho phép một số request test     |

#### Circuit Breaker Configuration

Để Circuit Breaker hoạt động ổn định trong môi trường production-like, hệ thống áp dụng các tham số cấu hình sau:

| Configuration                | Value       | Description                           |
| ---------------------------- | ----------- | ------------------------------------- |
| Sliding Window Type          | Time-based  | Theo dõi lỗi trong 30 giây gần nhất   |
| Minimum Number of Calls      | 10 Requests | Tránh false positive khi traffic thấp |
| Failure Rate Threshold       | 50%         | Open circuit nếu hơn 50% request lỗi  |
| Wait Duration in Open State  | 30 giây     | Thời gian cô lập gateway              |
| Permitted Calls in Half-Open | 3 Requests  | Số request test recovery              |

#### Configuration Rationale

* Time-Based Sliding Window

    Hệ thống sử dụng time-based window thay vì count-based vì traffic TicketBox thay đổi rất nhanh trong thời điểm mở bán vé nên cần phản ứng theo tình trạng lỗi thực tế trong khoảng thời gian gần nhất.

    Ví dụ: nếu trong 30 giây gần nhất, hơn 50% payment request timeout,hệ thống sẽ nhanh chóng cô lập gateway đang lỗi.

* Minimum Number of Calls

    Nếu chỉ có 1 hoặc 2 request lỗi lúc hệ thống khởi động, circuit breaker không nên immediately open.

    Do đó, yêu cầu tối thiểu 10 request trước khi bắt đầu tính failure rate, tránh false trigger.

* Open State Duration

    30 giây được chọn vì:

    * đủ để gateway đối tác recovery tạm thời,
    * tránh spam retry liên tục,
    * giảm pressure lên payment infrastructure.

### 2.3. Timeout & Retry Strategy

* Payment request timeout: 5 giây
* Retry tối đa: 2 lần
* Chiến lược giãn cách: Áp dụng Exponential Backoff kết hợp Full Jitter (Độ nhiễu ngẫu nhiên hóa).

$$
\text{Wait\_Time} = \text{Random}(0,\ \text{Base} \times 2^{\text{attempt}})
$$

Mục tiêu thiết kế: Việc kiểm soát chặt chẽ số lượng và thêm yếu tố ngẫu nhiên (Jitter) nhằm phá vỡ sự đồng bộ của các request thử lại, ngăn chặn hiện tượng Retry Storm trùng lặp theo chu kỳ, giảm hiệu ứng khuếch đại tải, bảo vệ tài nguyên nội bộ lẫn tài nguyên của đối tác.

### 2.4. Asynchronous Reconcile

Khi xảy ra hiện tượng Timeout, để đảm bảo tác vụ đối soát không bị mất mát kể cả khi hệ thống Backend bị sập hoặc khởi động lại (Durability), kiến trúc vận hành như sau:

* Tài nguyên lưu trữ: Reconcile Task không lưu ở bộ nhớ RAM lâm thời mà được đẩy vào một Persistent Queue (như RabbitMQ / Kafka) hoặc ghi nhận trực tiếp vào Database với trạng thái Reconcile_Pending.

* Cơ chế Polling/Worker: Các Worker ngầm sẽ tiêu thụ tác vụ này, thực hiện gọi API Query Order Status của đối tác theo chu kỳ tăng dần (ví dụ: sau 30 giây, 2 phút, 5 phút, 15 phút) cho đến khi xác định được trạng thái cuối cùng của dòng tiền.

Flow xử lý:

```text id="1z5u6j"
Payment Timeout
       ↓
Create Reconcile Task
       ↓
Query Gateway Order Status API
       ↓
Update Final Booking Status
```

#### Reconcile Logic

| Gateway Result    | System Action                |
| ----------------- | ---------------------------- |
| Payment Success   | Update booking thành Success |
| Payment Not Found | Retry hoặc mark failed       |
| Payment Pending   | Continue reconciliation      |

#### Tại sao Asynchronous Reconcile lại cần thiết?

Retry đơn thuần không đủ an toàn vì gateway có thể đã trừ tiền nhưng response bị mất do network issue. Nếu hệ thống retry ngay, duplicate transaction có thể xảy ra.

Asynchronous reconcile giúp: đồng bộ trạng thái thực tế của dòng tiền, đảm bảo booking status cuối cùng chính xác.


### 2.5. Phối hợp giữa Retry phối hợp đồng bộ và Đối soát bất đồng bộ

Để tối ưu hóa thời gian phản hồi cho khách hàng mà vẫn đảm bảo tính an toàn dữ liệu, hệ thống phân định rõ ranh giới xử lý lỗi kết nối (Network Failure) và lỗi quá tải thời gian chờ (Timeout):

* Trường hợp lỗi kết nối rõ ràng (Connection Refused / HTTP 5xx từ Gateway): Hệ thống thực hiện chiến lược Retry đồng bộ (tối đa 2 lần) ngay tại thời điểm đó với hy vọng kết nối được thiết lập lại tới node khác của Gateway.

* Trường hợp Timeout (Đã gửi request nhưng quá 5 giây không phản hồi): Hệ thống KHÔNG thực hiện Retry đồng bộ. Request lập tức được coi là rơi vào vùng xám, luồng xử lý chính trả quyền kiểm soát về cho Client (Hạ cấp sang Pending Payment), đồng thời kích hoạt luồng Asynchronous Reconcile để xử lý ngầm.


### 2.6. Advanced Graceful Degradation

Nếu Circuit Breaker chuyển sang trạng thái Open, hệ thống không hủy toàn bộ luồng mua vé ngay lập tức. Thay vào đó, TicketBox chuyển sang chế độ degraded operation.

#### Asynchronous Payment Mode

Khi payment gateway gặp sự cố:

* hệ thống vẫn tạo booking,
* giữ ghế tạm thời cho user,
* chuyển booking sang trạng thái Pending Payment.

```text id="5v7q4m"
Seat Selected
      ↓
Booking Created
      ↓
Pending Payment
      ↓
Retry Payment / Alternative Gateway
```

Ghế được giữ tối đa 15 phút trước khi auto release.

Điều này giúp user không mất ghế ngay lập tức và giảm frustration trong thời điểm flash sale.

#### Multi-Gateway Fallback

Nếu một gateway bị lỗi hoàn toàn, UI sẽ disable gateway đó và hiển thị trạng thái Temporarily Unavailable.

Ví dụ:

```
MoMo bị Open Circuit -> hệ thống tự động ưu tiên:
  * VNPAY,
  * Visa/Mastercard,
  * hoặc Bank Transfer.
```

#### UX Fallback Strategy

Thay vì hiển thị lỗi cứng, hệ thống cung cấp thông báo mềm và hướng dẫn rõ ràng.

Ví dụ:

```text id="p2r8tk"
"Cổng thanh toán MoMo hiện đang tạm thời không khả dụng.
Để tránh mất ghế đã chọn, vui lòng hoàn tất thanh toán bằng phương thức khác trong vòng 15 phút."
```

Điều này giúp:

* duy trì booking conversion rate,
* giảm abandoned checkout,
* cải thiện user experience trong thời điểm hệ thống gặp sự cố.

### 2.7. Overall Benefits

Kiến trúc này giúp TicketBox:

* cô lập lỗi payment gateway,
* tránh cascading failure,
* ngăn duplicate payment,
* duy trì data consistency,
* tăng khả năng phục hồi hệ thống,
* và đảm bảo trải nghiệm người dùng ổn định trong thời điểm traffic cao.

---

## 3. Duplicate Payment Prevention

### 3.1. Problem Statement

Người dùng có thể:

* nhấn nút thanh toán nhiều lần,
* refresh browser,
* retry request khi mạng chập chờn.

Nếu hệ thống không xử lý duplicate request:

* user có thể bị trừ tiền nhiều lần,
* duplicate booking xảy ra,
* transaction inconsistency xuất hiện.

### 3.2. Chosen Solution: Idempotency Key

Hệ thống sử dụng **Idempotency Key** cho toàn bộ payment request.

#### Tại sao chọn Idempotency Key?

Idempotency Key phù hợp vì:

* hoạt động tốt trong distributed system,
* hỗ trợ retry an toàn,
* giảm duplicate payment từ phía client.

Cần lưu ý, Idempotency Key chỉ được áp dụng cho các operation mang tính transactional và có side effect như: create payment, confirm booking, finalize order. Các operation read-only như xem danh sách concert, xem seat map không yêu cầu idempotency mechanism.


#### Idempotency Flow

```text id="t5wz6q"
Client Sends Payment Request
          ↓
Check Idempotency Key
          ↓
If Exists → Return Previous Result
If Not Exists → Process Payment
          ↓
Store Payment Result
```

#### Request State Management

Mỗi Idempotency Key được lưu kèm trạng thái xử lý của request.

| Status     | Description             |
| ---------- | ----------------------- |
| Processing | Request đang được xử lý |
| Success    | Payment thành công      |
| Failed     | Payment thất bại        |

Flow xử lý:

```text id="m4z6q8"
Request đến
      ↓
Check Idempotency Key

If Status = Processing
    → Trả về Processing status cho request

If Status = Success
    → Return previous success response

If Status = Failed
    → Cho phép retry theo policy
```

Cơ chế này giúp:

* ngăn nhiều request đồng thời xử lý cùng một payment,
* tránh race condition,
* đảm bảo chỉ một transaction được thực thi.

#### Ngăn chặn Race Condition Prevention thông qua Redis Atomic Operations

Để ngăn chặn tuyệt đối trường hợp hai request trùng Idempotency-Key đến hệ thống cùng một thời điểm vượt qua được bước kiểm tra logic thông thường, hệ thống áp dụng Atomic Command của Redis:

* Khi request đến, Backend sử dụng lệnh ```SET key value NX PX timeout``` (Set if Not Exists) với trạng thái ban đầu là Processing.
* Nếu Redis trả về OK: Request hợp lệ và giành được quyền xử lý duy nhất (Distributed Lock).

* Nếu Redis trả về ```Nil``` (đã tồn tại key): Hệ thống lập tức chặn đứng request thứ hai để bảo vệ tài nguyên, đồng thời kiểm tra trạng thái hiện tại của Key trong Redis để phản hồi tương ứng:

    * Trạng thái `Success`: Trả về ngay kết quả giao dịch thành công đã lưu trong Cache.

    * Trạng thái `Failed`: Cho phép giải phóng Lock cũ, khởi tạo lại trạng thái Processing và tiến hành thực thi lại giao dịch (Retry) theo chính sách hệ thống.

    * Trạng thái `Processing`:

        * Phía Backend: Hệ thống áp dụng cơ chế Fail-Fast, lập tức từ chối thực thi logic thanh toán lần 2 để tránh Race Condition, trả về mã trạng thái HTTP 202 Accepted hoặc HTTP 409 Conflict kèm dữ liệu { "status": "Processing" }.

        * Phía Client (Frontend): Khi nhận được phản hồi Processing, Frontend sẽ hiển thị hiệu ứng Loading (Spinner), khóa nút "Thanh toán" để user không click tiếp, đồng thời kích hoạt cơ chế Polling (gọi lại API sau mỗi 2 giây với chính Key đó) cho đến khi nhận được trạng thái cuối cùng là `Success` hoặc `Failed`.

#### Key Generation & Lifecycle

Idempotency Key bắt buộc phải được sinh từ Client (hoặc ngay khi khởi tạo Session đặt vé) và giữ nguyên không đổi trong suốt vòng đời xử lý của Booking_ID đó, bất kể người dùng có bấm nút thanh toán lại nhiều lần hay Client thực hiện Retry do lỗi mạng.

* Định dạng: UUID phiên bản 4 (v4).
* Vị trí truyền tải: Gửi kèm trong Request Header dưới dạng:
```text id="0mnmhy"
Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000
```
* Ràng buộc: Một Booking_ID chỉ đi kèm với duy nhất một Idempotency-Key.

#### Request Consistency Validation & Storage Strategy

Key được lưu trong Redis vì:

* tốc độ truy cập cao,
* hỗ trợ TTL,
* phù hợp temporary request state.

TTL được đặt ở mức 24 giờ. Điều này nhằm:

* bao phủ toàn bộ vòng đời retry của payment request,
* hỗ trợ asynchronous reconciliation khi gateway phản hồi chậm,
* đồng thời tự động cleanup temporary idempotency state để tránh tăng memory usage không cần thiết.

#### Tại sao chọn lưu trong Redis thay vì Database?

Redis phù hợp hơn relational database vì:

* latency thấp,
* throughput cao,
* hỗ trợ TTL tự động,
* phù hợp lưu temporary request state,
* giảm database contention trong peak traffic.

Cấu trúc dữ liệu lưu trữ trong Redis cho một Idempotency Key bao gồm các trường thông tin sau:

```json
{
  "status": "Success / Processing / Failed",
  "request_fingerprint": "SHA256_Hash_Of_Payload (BookingID, Amount, Method)",
  "response_body": "{ 'transaction_id': '123', 'status': 'paid' }"
}
```

* `Consistency Validation`: Khi có request trùng Key gửi lên, hệ thống sẽ băm (Hash) Payload mới và so sánh với request_fingerprint cũ. Nếu không trùng khớp, hệ thống lập tức từ chối và trả về mã lỗi HTTP 400 Bad Request / Conflict để chống hành vi giả mạo hoặc tái sử dụng sai mục đích (Replay Attack).

* `Response Caching`: Khi trạng thái là Success, hệ thống lấy trực tiếp dữ liệu từ trường response_body đã lưu trong Redis để trả về ngay cho Client. Cơ chế này giúp Client nhận được kết quả tức thì mà không cần tiêu tốn bất kỳ tài nguyên tính toán nào của Backend hay Gateway đối tác.

## 4. Caching Strategy - Cache-Aside Pattern with Redis

### 4.1. Problem Statement

Các trang như danh sách concert, chi tiết sự kiện hay thông tin nghệ sĩ có thể nhận hàng nghìn request mỗi giây.

Nếu toàn bộ request truy cập trực tiếp database:

* database bottleneck sẽ xảy ra,
* latency tăng mạnh,
* throughput giảm đáng kể.

Do đó, hệ thống sử dụng: Redis kết hợp Cache-Aside pattern.

### 4.2. Tại sao chọn Cache-Aside?

Cache-Aside phù hợp vì:

* dễ triển khai,
* application chủ động kiểm soát cache lifecycle,
* phù hợp dữ liệu read-heavy.

So với Write-Through:

* giảm unnecessary cache write,
* linh hoạt hơn với dynamic data.

Redis được lựa chọn vì:

* in-memory access có latency rất thấp,
* throughput cao,
* hỗ trợ TTL tự động,
* phù hợp với workload read-heavy của TicketBox trong thời điểm mở bán vé.

### 4.3. Cache Flow

```text id="3x9vqk"
Client Request
      ↓
Check Redis Cache
      ↓
Cache Hit → Return Data
Cache Miss → Query Database
      ↓
Store Result to Cache
```

### 4.4. TTL & Cache Invalidation Strategy

TTL được thiết kế dựa trên:

* mức độ thay đổi dữ liệu,
* tần suất truy cập,
* mức độ ảnh hưởng nếu dữ liệu stale,
* đặc điểm workload của TicketBox.

Dữ liệu được quản lý dựa trên hai cơ chế: Hết hạn tự nhiên (TTL) và Chủ động xóa cache (Active Invalidation) nhằm đảm bảo tính chính xác tối đa:

* Đối với Dữ liệu tĩnh/ít thay đổi (Concert List, Artist Info): Áp dụng TTL cố định. Hệ thống chấp nhận Eventual Consistency.

* Đối với Dữ liệu động/Sống còn (Event Detail, Remaining Seats): hệ thống thiết lập TTL ngắn.


Bảng cấu hình TTL và chiến lược Invalidation chi tiết:

| Data Type          | TTL       | Invalidation Strategy |
| ------------------ | --------- | --------------------- |
| Concert List       | 5 phút    | Hết hạn tự nhiên theo TTL |
| Event Detail       | 1 phút    | Hết hạn theo TTL + Chủ động xóa khi Organizer cập nhật thông tin sự kiện |
| Artist Information | 30 phút   | Hết hạn tự nhiên theo TTL |
| Remaining Seats    | 10 giây   | Incremental Cache Update. TTL 10 giây đóng vai trò là hàng rào bảo vệ dự phòng (Fallback) |

---

*  `Concert List (5 phút) & Artist Information (30 phút)`: Là dữ liệu read-heavy, tần suất thay đổi trong runtime rất thấp. Thời gian TTL dài giúp tối ưu tỷ lệ Cache Hit Ratio, giảm tối đa áp lực truy vấn lên Database. Hệ thống chấp nhận mô hình Eventual Consistency ngắn hạn đối với nhóm dữ liệu này.

* `Event Detail — 1 phút`: Thông tin chi tiết sự kiện có mức độ biến động trung bình (trạng thái mở bán, banner, thông tin ưu đãi). TTL ngắn kết hợp cơ chế xóa cache chủ động khi có cập nhật từ admin giúp người dùng luôn tiếp cận với trạng thái sự kiện gần với thời gian thực nhất.

* `Remaining Seats (10 giây + Incremental Cache Update)`: Dữ liệu sơ đồ ghế là thành phần có tần suất cập nhật cao nhất của hệ thống, đặc biệt trong thời điểm mở bán vé. Nếu áp dụng cơ chế xóa cache sau mỗi giao dịch giữ ghế hoặc mua vé thành công, hệ thống có nguy cơ phát sinh hiện tượng Cache Breakdown Storm khi lượng lớn request đồng thời truy cập lại Database để tái tạo cache.

* Vì vậy, TicketBox áp dụng chiến lược Incremental Cache Update. Sau khi transaction giữ ghế hoặc mua vé được commit thành công trong Database, hệ thống cập nhật trực tiếp trạng thái ghế tương ứng trên Redis Hash thay vì xóa toàn bộ Cache Key. Ví dụ, khi ghế A15 được bán thành công, hệ thống thực hiện cập nhật trạng thái của riêng ghế A15 trong Redis mà không làm mất hiệu lực toàn bộ sơ đồ ghế.

* TTL 10 giây vẫn được duy trì như một cơ chế tự phục hồi (Self-Healing Mechanism). Trong trường hợp việc cập nhật Redis thất bại do lỗi mạng hoặc lỗi hệ thống, Cache sẽ tự động hết hạn sau tối đa 10 giây và được xây dựng lại từ Database trong lần truy cập tiếp theo, giúp đảm bảo tính nhất quán lâu dài giữa Cache và nguồn dữ liệu gốc.


### 4.5. Cache Consistency Trade-off

Hệ thống chấp nhận một mức độ eventual consistency nhỏ giữa Redis cache và database nhằm đổi lấy khả năng chịu tải cao hơn, latency thấp hơn, và throughput tốt hơn trong peak traffic.

Đối với dữ liệu Remaining Seats, hệ thống ưu tiên mô hình Database-First Consistency. Mọi thay đổi trạng thái ghế đều được ghi nhận thành công trong Database trước khi cập nhật Redis. Nếu việc cập nhật Cache thất bại, Database vẫn được xem là nguồn dữ liệu chính (Source of Truth). TTL ngắn kết hợp cơ chế tái tạo Cache khi xảy ra Cache Miss giúp hệ thống tự động khôi phục trạng thái chính xác theo thời gian.

Đối với các dữ liệu critical như payment status, finalized booking, hệ thống luôn đọc trực tiếp từ database thay vì cache để đảm bảo tính chính xác.

### 4.6. Mitigation Strategies for Cache Vulnerabilities

Để đảm bảo tính sẵn sàng cao của TicketBox trong thời điểm mở bán vé, hệ thống cấu hình các giải pháp phòng chống 3 kịch bản lỗi hệ thống do Cache gây ra:

#### A. Chống Sập Cache (Cache Breakdown Mitigation)

Nguy cơ: Một Key của sự kiện Hot (ví dụ: chi tiết Concert) bị hết hạn TTL đúng thời điểm Flash Sale, khiến hàng vạn request cùng lúc tràn xuống Database.

Giải pháp (Mutex Lock): Hệ thống áp dụng cơ chế Distributed Lock. Khi xảy ra Cache Miss, chỉ duy nhất request đầu tiên giành được Lock được phép xuống Database để truy vấn dữ liệu và cập nhật lại vào Cache. Tất cả các request đến sau không giành được Lock sẽ được cấu hình để chờ nhẹ và thử đọc lại từ Cache.

#### B. Chống Thủng Cache (Cache Penetration Mitigation)

Nguy cơ: Kẻ tấn công hoặc lỗi client liên tục gửi request truy vấn các Event ID không tồn tại nhằm kéo sập Database.

Giải pháp (Cache Null Values): Khi hệ thống truy vấn Database và nhận kết quả không tồn tại (Empty/Null), hệ thống vẫn tiến hành ghi nhận giá trị rỗng đó vào Redis với một TTL cực ngắn (ví dụ: 30 giây). Các request phá hoại tiếp theo trùng ID đó sẽ nhận ngay kết quả rỗng từ Cache, bảo vệ hoàn toàn Database phía sau.

#### C. Chống Tuyết Lở Cache (Cache Avalanche Mitigation)

Nguy cơ: Hàng loạt Key quan trọng (danh sách toàn bộ các concert, thông tin nghệ sĩ) được khởi tạo cùng lúc và vô tình có cùng thời gian hết hạn TTL, dẫn đến việc đồng loạt bị xóa khỏi Redis tại một thời điểm, làm Database quá tải đột ngột.

Giải pháp (Randomized TTL Jitter): Khi thiết lập cache, hệ thống sẽ cộng thêm một khoảng thời gian ngẫu nhiên (Jitter từ 10 - 30 giây) vào sau thời gian TTL gốc.

$$\text{Actual\_TTL} = \text{Base\_TTL} + \text{Random}(10\text{s}, 30\text{s})$$

Cơ chế này giúp phân tán thời gian hết hạn của các Key một cách đều đặn, tránh hiện tượng sập nguồn bộ nhớ đệm hàng loạt.

---

## 5. Seat Consistency & Concurrency Control

### 5.1. Problem Statement

Trong các trận mở bán vé cao điểm, hàng vạn người dùng cùng truy cập vào một sơ đồ ghế và thực hiện chọn cùng một vị trí ghế trong cùng một mili-giây. Nếu hệ thống không có cơ chế kiểm soát dữ liệu đồng thời, sẽ dẫn đến các hệ quả nghiêm trọng:

* Double Booking (Trùng ghế): Hai hoặc nhiều người dùng cùng thanh toán thành công cho một vị trí ghế vật lý duy nhất.

* Data Inconsistency: Trạng thái ghế thay đổi với tần suất rất cao. Nếu Cache và Database không được cập nhật đồng bộ sau mỗi giao dịch thành công, người dùng có thể nhìn thấy trạng thái ghế lỗi thời hoặc không chính xác trong một khoảng thời gian ngắn.

### 5.2. Chosen Solution: Temporary Seat Lock + Transactional Booking

Hệ thống kết hợp cơ chế Khóa phân tán tạm thời (Temporary Distributed Lock) trên tầng Cache nhằm tối ưu hiệu năng tối đa, sau đó áp dụng Database Transaction ở tầng lưu trữ để bảo vệ tính toàn vẹn dữ liệu gốc. Mặc dù Redis Distributed Lock là tuyến phòng thủ đầu tiên chống cạnh tranh đồng thời, Database vẫn đóng vai trò tuyến phòng thủ cuối cùng. Mọi thay đổi trạng thái ghế đều phải được xác nhận trong Database Transaction. Chỉ transaction đầu tiên cập nhật thành công trạng thái ghế từ AVAILABLE sang SOLD mới được phép Commit; các transaction đến sau sẽ bị từ chối.

### 5.3. Chiến lược Khóa phân tán thông qua Redis Lua Script

Hệ thống không sử dụng cơ chế khóa dữ liệu truyền thống của Relational Database (Pessimistic Locking) tại các giây đầu mở bán vì sẽ gây nghẽn kết nối và làm sập Database. Thay vào đó, một cơ chế Distributed Lock dựa trên Redis được triển khai:

* `Tính nguyên tử bằng Lua Script`: Để tránh Race Condition khi nhiều node ứng dụng cùng kiểm tra và chiếm giữ ghế, luồng Check-and-Set được đóng gói thành một mã Lua Script để thực thi nguyên tử trên một luồng duy nhất của Redis. Cụ thể hơn, Redis thực thi Lua Script theo mô hình Single-Threaded Execution. Trong thời gian một Lua Script đang chạy, Redis sẽ không xử lý bất kỳ lệnh nào khác. Điều này đảm bảo toàn bộ chuỗi thao tác kiểm tra và tạo khóa (Check-and-Set) được thực hiện như một đơn vị nguyên tử (Atomic Operation), loại bỏ khả năng Race Condition giữa nhiều Application Instance cùng lúc.

* Luồng giải phóng khóa: Khóa sẽ tự động bị xóa bỏ thông qua cơ chế TTL nếu quá 15 phút người dùng không thanh toán. Nếu giao dịch bị hủy chủ động hoặc cổng thanh toán báo lỗi, Backend sẽ chủ động xóa Key này để giải phóng ghế ngay lập tức cho người dùng khác.

### 5.4. Consistency Guarantee

Khi người dùng tiến hành thanh toán thành công, luồng xác nhận đơn hàng phải được bọc trong một Database Transaction với mức cô lập Read Committed để thực thi tuần tự các bước sau một cách nguyên tử:

* Xác minh khóa tạm thời trên Redis xem còn hiệu lực và đúng user_id sở hữu hay không.

* Thực hiện kiểm tra và cập nhật trạng thái ghế trong Database bằng một thao tác có điều kiện. Chỉ những ghế đang ở trạng thái AVAILABLE mới được phép chuyển sang SOLD. Nếu transaction không cập nhật được bản ghi nào, hệ thống kết luận ghế đã được người dùng khác mua trước đó và từ chối giao dịch.

* Chuyển trạng thái ghế sang SOLD, lưu thông tin hóa đơn đơn hàng và Commit Transaction. Sau khi Transaction thành công, hệ thống cập nhật trực tiếp trạng thái ghế tương ứng trong Redis Seat Cache (Incremental Cache Update) để đồng bộ với dữ liệu trong Database.

* Trong trường hợp Database Transaction đã Commit thành công nhưng việc cập nhật Redis thất bại do lỗi mạng hoặc lỗi hệ thống, Database vẫn được xem là nguồn dữ liệu chính (Source of Truth). TTL ngắn của Seat Cache kết hợp với cơ chế Cache Rebuild theo mô hình Cache-Aside sẽ giúp Redis tự động đồng bộ lại dữ liệu trong các lần truy cập tiếp theo.

---

## 6. Bot Protection & Anti-Scalping

Hệ thống sử dụng chiến lược phòng thủ chiều sâu để bảo vệ lượng vé khan hiếm khỏi các công cụ tự động của dân đầu cơ:

* `Xác thực hành vi ngầm định bằng Google reCAPTCHA v3`: Hệ thống tích hợp giải pháp Google reCAPTCHA v3 trực tiếp tại nút quyết định "Giữ ghế & Thanh toán". Đây là giải pháp tối ưu cho trải nghiệm người dùng vì nó hoạt động hoàn toàn ngầm định mà không bắt người dùng thật phải giải các câu đố mã hóa trừ khi hệ thống phát hiện nghi vấn.

    * Cơ chế hoạt động tầng Client (Frontend): Khi người dùng nhấn nút đặt vé, thư viện reCAPTCHA cài ở Frontend sẽ tự động phân tích các hành vi tự nhiên (tốc độ di chuột, cách cuộn trang, thời gian điền thông tin) và sinh ra một chuỗi mã mã hóa gọi là recaptcha_token, đính kèm vào payload gửi lên Backend.

    * Cơ chế xác thực tầng Server (Backend): Backend nhận recaptcha_token và gửi một request ngầm sang API của Google để xác thực. Google sẽ trả về một chỉ số điểm số nằm trong khoảng từ $0.0$ (chắc chắn là Bot) đến $1.0$ (chắc chắn là người dùng thật).

    * Kịch bản xử lý dựa trên Score:
    
        * $\text{Score} \ge 0.5$: Request được xác nhận là người dùng hợp lệ, hệ thống tiếp tục đẩy luồng xử lý sang bước đặt khóa giữ ghế tạm thời.
        
        * $\text{Score} < 0.5$ (Phát hiện biểu hiện bất thường như click quá nhanh, dùng công cụ giả lập): Hệ thống lập tức kích hoạt cơ chế phòng thủ Fail-Fast, từ chối xử lý request và trả về mã lỗi HTTP 400 Bad Request kèm thông báo chặn Bot, bảo vệ tài nguyên hệ thống khỏi nguy cơ bị cào quét vé tự động.

* `Thiết lập hạn mức tài khoản`: Giới hạn nghiêm ngặt số lượng vé tối đa được mua trên một tài khoản. Giới hạn tần suất gửi request đặt vé: Áp dụng thuật toán Token Bucket (đã thiết kế ở mục 1) theo cặp User_ID + Event_ID. Nếu một tài khoản gửi request giữ ghế quá 2 lần/giây, hệ thống lập tức khóa tài khoản đó vào danh sách nghi vấn spam.

---

## 7. Offline Ticket Check-in Mechanism

### 7.1. Problem Statement

Tại các địa điểm tổ chức concert lớn (sân vận động, nhà thi đấu), việc hàng chục nghìn khán giả tập trung cùng một thời điểm thường gây ra hiện tượng nghẽn mạng di động (3G/4G/5G) cục bộ hoặc mất kết nối hoàn toàn.

Nếu hệ thống soát vé bắt buộc phải gọi API trực tuyến để xác thực từng chiếc vé, thiết bị soát vé của nhân sự tại cổng sẽ bị treo, gây ùn tắc nghiêm trọng tại cửa kiểm soát. Tuy nhiên, nếu cho phép soát vé ngoại tuyến hoàn toàn mà không có cơ chế bảo vệ, hệ thống sẽ phải đối mặt với các rủi ro bảo mật lớn:

* Tấn công lặp lại (Replay Attack / Double Check-in): Một mã vé QR được chụp lại hoặc chia sẻ cho nhiều người để lọt qua các cửa kiểm soát khác nhau trong cùng một thời điểm ngoại tuyến.

* Vé giả mạo: Kẻ xấu tự sinh mã QR chứa thông tin cấu trúc giống vé thật nhưng không do hệ thống TicketBox phát hành.

* Xung đột dữ liệu khi đồng bộ: Khi thiết bị soát vé có mạng trở lại, việc đẩy dữ liệu lên hệ thống trung tâm bị trùng lặp hoặc ghi đè sai lệch trạng thái.

### 7.2. Giải pháp kiến trúc: Mã hóa phi tập trung & Cơ sở dữ liệu cục bộ

Để giải quyết bài toán trên, hệ thống TicketBox áp dụng mô hình phối hợp giữa Ký số mật mã học (Asymmetric Cryptography) và Cơ sở dữ liệu nhúng (Embedded Local DB) trên Mobile App soát vé.

#### A. Thiết kế cấu trúc e-Ticket QR Code (Chống giả mạo không cần mạng)

Mã QR gửi về email/app của khán giả không phải là một chuỗi ID thuần túy, mà là một Token e-Ticket bảo mật được ký số bởi Private Key của hệ thống TicketBox. Cấu trúc dữ liệu bên trong mã QR bao gồm:

```json
{
  "ticket_id": "TK-98765-AMSH",
  "event_id": "CONCERT-2026-ATS",
  "zone_code": "SVIP-ALIVE",
  "seat_number": "A-12",
  "customer_id": "USR-10293",
  "signature": "MEQCID3V...[Chữ ký số mật mã vĩnh viễn]"
}
```

`Cơ chế xác thực Offline`: Mobile App của nhân viên soát vé sẽ được nạp sẵn Public Key của hệ thống từ trước ngày diễn ra sự kiện. Khi quét mã QR trong điều kiện không có mạng, App sử dụng thuật toán mã hóa để tự giải mã và kiểm tra tính toàn vẹn của chuỗi signature. Nếu chữ ký số hợp lệ, App khẳng định 100% vé này do TicketBox phát hành mà không cần gọi bất kỳ API nào về Server trung tâm.

#### B. Cơ chế lưu trữ và chặn trùng thiết bị (Local State Tracking)

`Nạp dữ liệu trước sự kiện`: Đêm trước ngày diễn ra sự kiện, toàn bộ danh sách Ticket_ID hợp lệ của concert (bao gồm cả danh sách khách mời VIP nhập từ CSV) sẽ được đồng bộ xuống cơ sở dữ liệu nhúng SQLite/Room DB được mã hóa nằm ngay trên điện thoại của nhân sự soát vé.

`Chặn trùng cục bộ`: Khi quét một vé thành công, App lập tức cập nhật trạng thái vé đó trong SQLite thành CHECKED_IN kèm theo trường checkin_timestamp (thời gian quét thực tế trên thiết bị). Nếu chiếc vé đó tiếp tục được đưa vào quét lại ở chính cổng này, App sẽ đối chiếu SQLite và báo lỗi "Vé đã được quét vào cổng lúc [Thời gian]" ngay lập tức.

### 7.3. Cơ chế giải quyết xung đột khi đồng bộ dữ liệu

Thách thức lớn nhất của hệ thống phân tán là làm sao chặn được trường hợp một vé bị chụp lại, sau đó hai người cầm bản sao này đến quét đồng thời ở Cổng A và Cổng B trong lúc hệ thống không có kết nối Internet về Server trung tâm.

Hệ thống TicketBox áp dụng kiến trúc Offline-First cho thiết bị di động của Staff để đảm bảo tốc độ soát vé qua cửa đạt mức mili-giây, ngăn chặn hoàn toàn tình trạng ùn tắc cục bộ. Mọi lượt quét vé từ Camera của Mobile App đều được tương tác trực tiếp xuống Encrypted SQLite cục bộ trên thiết bị trước khi tính toán luồng đẩy lên API Gateway.

Hệ thống phân định rõ ràng 2 kịch bản xử lý dựa trên hạ tầng mạng thực tế tại sân vận động:

#### Kịch bản A: Hạ tầng mạng chập chờn

Môi trường thực tế tại sân vận động thường có sóng mạng di động chập chờn (3G/4G/5G lúc có lúc mất hoặc phản hồi rất chậm).

* Chặn trùng lập tức trên thiết bị: Mobile App liên tục duy trì một phân khu dữ liệu vé (First-to-Scan Cache) ngay trên máy. Khi quét mã QR, app ghi nhận ngay trạng thái vào SQLite. Nếu mã vé đó tiếp tục được đưa vào máy này lần 2, app đối chiếu SQLite và báo lỗi trùng ngay tại chỗ.

* Cơ chế đồng bộ ngầm tự động (Background Sync): Mobile App kích hoạt một luồng chạy ngầm để liên tục kiểm tra kết nối mạng (Network Health Check ngắn hạn cứ 30 giây/lần). Ngay khi mạng có kết nối ổn định trở lại, App tự động cào các bản ghi check-in chưa đồng bộ từ SQLite, đóng gói thành từng Batch nhỏ (khoảng 50 vé) và thực hiện gọi API đồng bộ bất đồng bộ lên API Gateway của Cloud.

  * Giả sử Cổng A quét vé TK-999 lúc 18:00:05 và đồng bộ thành công lên dịch vụ điều phối lúc 18:00:10.

  * Khi vé TK-999 tiếp tục được quét tại Cổng B vào lúc 18:01:15, ứng dụng tại Cổng B gửi yêu cầu xác thực lên dịch vụ điều phối.

  * Hệ thống phát hiện vé đã được check-in trước đó và trả về trạng thái từ chối.

  * Mobile App tại Cổng B hiển thị cảnh báo: "Vé đã được sử dụng trước đó" để nhân viên xử lý theo quy trình vận hành của sự kiện.


#### Kịch bản B: Mất mạng hoàn toàn 100%

Trong kịch bản tồi tệ nhất khi mạng Wi-Fi nội bộ lẫn mạng di động sập hoàn toàn, hệ thống bắt buộc phải áp dụng định lý CAP (Ưu tiên tính sẵn sàng để giảm ùn tắc, chấp nhận tính nhất quán chậm - Eventual Consistency).

* Chấp nhận cho qua cửa tạm thời: Vì Cổng A và Cổng B hoàn toàn cô lập, cả hai thiết bị đều kiểm tra chữ ký số thấy hợp lệ, kiểm tra SQLite cục bộ thấy chưa từng quét tại cổng mình, nên đều hiển thị màu xanh cho cả 2 người vào sân. Điều này giúp tránh tình trạng ùn tắc, cự cãi gây bạo động tại cửa kiểm soát.

* Xử lý bất đồng bộ sau khi có mạng lại: Khi kết nối được khôi phục (sau đó 15-30 phút hoặc khi sự kiện bắt đầu), dữ liệu từ tất cả các máy quét được gom và đẩy qua API Gateway để đi vào hệ thống trung tâm.

#### Quy tắc "First-to-Scan Wins": 

Backend Consumer xử lý dữ liệu đồng bộ và đối chiếu dựa trên checkin_timestamp được ghi nhận tại thời điểm quét trên thiết bị. Các thiết bị soát vé phải được đồng bộ thời gian với NTP trước sự kiện và hệ thống cho phép sai lệch tối đa ±5 giây để giảm ảnh hưởng của Clock Drift.

* Lượt quét có timestamp sớm hơn (18:00:05 tại Cổng A) được công nhận là Hợp lệ, trạng thái vé trên DB chính chuyển thành USED.

* Lượt quét có timestamp muộn hơn (18:01:15 tại Cổng B) bị đánh dấu là Gian lận (Double Check-in Violation).

* Ghi nhận và xử lý gian lận sau đồng bộ: Sau khi kết nối được khôi phục và dữ liệu từ các thiết bị được hợp nhất tại hệ thống trung tâm, các trường hợp Double Check-in sẽ được tự động đánh dấu là vi phạm.

* Hệ thống lưu lại đầy đủ thông tin liên quan gồm Ticket_ID, thời gian quét, thiết bị quét và vị trí cổng kiểm soát để phục vụ công tác điều tra hoặc đối soát sau sự kiện.

* Các trường hợp bị đánh dấu sẽ được chuyển cho Ban tổ chức xử lý theo quy trình nghiệp vụ của sự kiện, bao gồm xác minh người sở hữu vé hợp lệ, xử lý khiếu nại hoặc áp dụng các biện pháp hạn chế đối với tài khoản vi phạm nếu cần thiết.

### 7.4. Tham số cấu hình an toàn cho luồng Offline

| Thành phần      | Tham số kỹ thuật      | Giá trị khuyến nghị | Mục đích bảo vệ                                                                                                                                                                  |
| --------------- | --------------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mobile App DB   | SQL Encryption Key    | AES-256             | Mã hóa database cục bộ trên thiết bị nhằm tránh lộ danh sách vé nếu nhân viên làm mất điện thoại hoặc thiết bị bị truy cập trái phép.                                            |
| Mobile App      | Sync Batch Size       | 50 tickets / batch  | Chia nhỏ dữ liệu đồng bộ khi mạng yếu nhằm giảm nguy cơ packet loss hoặc sync failure.                                                                                           |
| Mobile App      | Network Health Check  | 30 giây / lần       | Tự động kiểm tra kết nối tới server để kích hoạt hoặc hủy kích hoạt chế độ offline. |
| Mobile App | Time Synchronization | NTP trước sự kiện | Đồng bộ thời gian giữa các thiết bị soát vé, hỗ trợ cơ chế First-to-Scan Wins và giảm sai lệch timestamp khi xử lý Double Check-in.
