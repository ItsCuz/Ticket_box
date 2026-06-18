# Spectification: Authentication & Role-Based Access Control (RBAC)

## 1. Mô tả 

- **Mục tiêu**: Tính năng này chịu trách nhiệm xác thực danh tính người dùng bằng cơ chế JWT và kiểm soát quyền truy cập tài nguyên theo mô hình Role-Based Access Control đã thiết kế. Hệ thống bảo vệ các API endpoint, trang quản trị (Admin/Organizer Dashboard) và các chức năng trên Mobile App dành cho nhân sự soát vé, tuân thủ nguyên tắc Least Privilege.

- **Actors**

    * Guest: Người dùng chưa đăng nhập, chỉ được xem danh sách/chi tiết concert công khai.

    * Customer: Khán giả đã đăng nhập, có quyền mua vé, xem e-ticket cá nhân.

    * Organizer: Ban tổ chức, có quyền quản lý concert và cấu hình vé thuộc sở hữu của họ.

    * Staff: Nhân sự soát vé, sử dụng Mobile App để quét QR code và đồng bộ dữ liệu.

    * Admin: Quản trị viên hệ thống TicketBox, có toàn quyền điều hành hệ thống.

- **Tiền điều kiện (Pre-conditions)**: 

    - Hệ thống Database (PostgreSQL) đã seed sẵn các danh mục permissions và roles.

    - Người dùng đã được kích hoạt tài khoản trong bảng users với trường status = 'ACTIVE'.

## 2. Luồng chính

### 2.1. Luồng Xác thực và Cấp phát Token (Authentication Flow)

#### A: Dành cho Khán giả (Customer) và Ban tổ chức (Organizer)

1. Người dùng gửi request đăng nhập kèm email và password qua HTTPS.

2. Hệ thống kiểm tra tài khoản trong database:

    - Tìm user theo email.

    - Verify hash mật khẩu (bcrypt/Argon2).

    - Kiểm tra trạng thái tài khoản (status == 'ACTIVE').

3. Hệ thống thực hiện lệnh JOIN qua bảng role_permissions và permissions để gom toàn bộ các chuỗi mã quyền (code) hợp lệ gắn liền với vai trò (users.role) đó.

4. Hệ thống sinh cặp Token:

    - Access Token: JWT chứa user_id, email, danh sách vai trò (roles), và danh sách permissions trong phần Payload. Hạn dùng 15 phút.

    - Refresh Token: Chuỗi ngẫu nhiên lưu vào PostgreSQL/Redis kèm user_id và thời gian hết hạn (Hạn dùng 7 ngày).

5. Hệ thống trả về cặp token cho Client.

#### B: Dành cho Nhân sự soát vé (Staff) – Xác thực liên kết thiết bị

1. Staff gửi request đăng nhập gồm email, password và mã định danh thiết bị phần cứng Device-ID (UUID của máy quét) qua Header của Mobile App.

2. Hệ thống xác thực email và password_hash trong bảng users. Nếu chính xác, lấy ra thông tin concert_id mà nhân viên này được gán (hoặc cấu hình thông qua phân công công việc).

4. Hệ thống truy vấn trực tiếp bảng checkin_devices: Kiểm tra xem thiết bị có device_code gửi lên có đang được gán cho chính concert_id đó hay không.

5. Kết quả: 
    - Nếu thiết bị hợp lệ (checkin_devices.concert_id == staff.concert_id), hệ thống cấp phát cặp Access/Refresh Token xuống Mobile App.

    - Nếu thiết bị này chưa được đăng ký cho concert (hoặc thuộc về concert khác), hệ thống lập tức từ chối và trả về mã lỗi HTTP 403 Forbidden.

#### C: Dành cho Quản trị viên (Admin) – Xác thực hai yếu tố (MFA)

1. Admin gửi request đăng nhập bước 1 gồm email và password.

2. Hệ thống kiểm tra thông tin đăng nhập. Nếu chính xác, hệ thống chưa cấp phát Token ngay mà lưu thông tin phiên tạm thời vào cache và trả về mã trạng thái HTTP 202 Accepted kèm body { "status": "MFA_REQUIRED", "mfa_ticket": "temp_secret_ticket" }.

3. Admin nhập mã OTP 6 số từ ứng dụng xác thực (Google Authenticator) và gửi lên endpoint /api/v1/auth/mfa kèm mfa_ticket.

4. Hệ thống kiểm tra tính hợp lệ của mã OTP. Nếu khớp, hệ thống mới chính thức tạo và trả về cặp Access Token và Refresh Token có quyền hạn tối cao.

### 2.2. Luồng Kiểm tra Phân quyền API (Authorization Middleware Flow)

1. Client gửi request kèm Access Token trong Header Authorization: Bearer <JWT_TOKEN>.

2. Authentication Middleware:

    - Giải mã và kiểm tra chữ ký (Signature) của JWT bằng Secret Key từ API Gateway/Backend.

    - Kiểm tra Blacklist: Truy vấn nhanh sang Redis Cache để xác nhận chữ ký (Signature) của Token này không nằm trong danh sách đen đã bị đăng xuất (BLACKLISTED).

    - Kiểm tra thời gian hết hạn (exp). Nếu hợp lệ, giải nén thông tin user_id, roles, permissions vào Context của Request.

3. RBAC Authorization Middleware:

    - Đối chiếu danh sách permissions trong Context với Permission bắt buộc của API Endpoint đó (Ví dụ: Endpoint POST /api/v1/concerts yêu cầu quyền concert:create).

4. Ownership / Business Validation Layer:

    - Đối với các tài nguyên sở hữu (Ví dụ: Organizer sửa concert), hệ thống truy vấn database để kiểm tra concert.organizer_id == current_user.id.

5. Nếu tất cả các bước hợp lệ, hệ thống cho phép truy cập vào tầng Business Logic.

## 3. Các kịch bản lỗi & Xử lý ngoại lệ (Edge Cases & Exception Flows)

### 3.1. Kịch bản lỗi Xác thực

- Sai thông tin đăng nhập: User nhập sai Email hoặc Password.

    - Hành vi hệ thống: Trả về mã lỗi HTTP 401 Unauthorized. Thân báo lỗi (Response body) trả về thông báo chung INVALID_CREDENTIALS (Không phân biệt sai email hay sai password để bảo mật chống rò rỉ thông tin).

- Tài khoản bị khóa: Trường status của user trong DB là BANNED hoặc INACTIVE.

    - Hành vi hệ thống: Trả về HTTP 403 Forbidden kèm mã lỗi USER_ACCOUNT_LOCKED.

- Access Token hết hạn (Expired Token): Client gửi JWT đã quá hạn.

    - Hành vi hệ thống: Trả về HTTP 401 Unauthorized kèm mã lỗi TOKEN_EXPIRED. Client cần chủ động gọi API /api/v1/auth/refresh bằng Refresh Token để lấy Access Token mới.

- Sai thiết bị soát vé (Device Mismatch): Thiết bị cầm tay có device_code chưa được Ban tổ chức gán quyền cho Concert mà Staff đang làm việc.

    - Hành vi hệ thống: Trả về HTTP 403 Forbidden kèm mã lỗi DEVICE_NOT_REGISTERED_FOR_CONCERT. Đồng thời bắn một thông báo lỗi sang RabbitMQ để ghi nhận nhật ký an ninh hệ thống.

- **Phát hiện tấn công dò quét mật khẩu:**
    - *Quy tắc phát hiện*: Trong vòng 1 phút, nếu một `ip_address` gửi request đăng nhập thất bại liên tiếp quá 5 lần (truy vấn từ bảng `audit_logs` với `action_code: USER_LOGIN_FAILED` và `status: FAILED`).
    - *Hành vi hệ thống*: 
        - API Gateway tự động kích hoạt cơ chế phòng thủ, đưa IP này vào danh sách chặn tạm thời (Temporary IP Blacklist) trong vòng 15 phút qua Redis Cache.
        - Mọi request tiếp theo từ IP này sẽ bị chặn ngay tại API Gateway với mã phản hồi `HTTP 429 Too Many Requests` mà không cần chuyển tiếp request xuống database để xác thực lại mật khẩu, bảo vệ tài nguyên hệ thống.

- **Phát hiện hành vi dò tìm API ẩn (Intrusion Detection):**
    - *Quy tắc phát hiện*: Nếu một tài khoản `Customer` gửi request liên tục và nhận về mã lỗi `INSUFFICIENT_PERMISSIONS` quá 3 lần trong vòng 10 giây (dấu hiệu sử dụng các công cụ như Postman/CURL để dò tìm các API quản trị của Admin/Organizer).
    - *Hành vi hệ thống*: Hệ thống tự động đẩy một cảnh báo an ninh ở mức độ cao (High Severity Alert) sang RabbitMQ. Đồng thời, tạm thời khóa quyền truy cập API của tài khoản đó trong 30 phút và yêu cầu người dùng phải thực hiện xác thực lại danh tính (Re-authentication) trong lần truy cập sau.

### 3.2. Kịch bản lỗi Phân quyền

- Sai vai trò / Thiếu Permission: Nhân sự soát vé (Staff) cố tình gọi API lấy báo cáo doanh thu tổng của hệ thống (GET /api/v1/admin/reports).

    - Hành vi hệ thống: Trả về HTTP 403 Forbidden kèm mã lỗi INSUFFICIENT_PERMISSIONS. Hành vi này phải được ghi log lại vào hệ thống Audit Log để phát hiện bất thường.

- Vi phạm quyền sở hữu (Ownership Violation): Organizer_A cố tình gọi API chỉnh sửa thông tin concert thuộc sở hữu của Organizer_B (PUT /api/v1/concerts/{id_of_organizer_b}).

    - Hành vi hệ thống: Trả về HTTP 403 Forbidden hoặc HTTP 404 Not Found kèm mã lỗi RESOURCE_ACCESS_DENIED để ngăn chặn rò rỉ ID sự kiện.

## 4. Các ràng buộc kỹ thuật & Thiết kế chi tiết (Technical Constraints)

### 4.1. Cấu trúc Payload của Access Token (JWT)

Bắt buộc phải chứa danh sách phân quyền để Middleware không cần phải truy vấn Database ở mỗi request (stateless architecture), giúp tối ưu hiệu năng dưới tải cao:

```json 
{
  "sub": "usr_01jk8z1234567890abcdefgh",
  "email": "nguyenquocky@hcmus.edu.vn",
  "roles": ["Organizer"],
  "permissions": [
    "concert:create",
    "concert:update",
    "ticket_type:configure"
  ],
  "iss": "ticketbox_auth_service",
  "iat": 1717364760,
  "exp": 1717365660
}
```

### 4.2. Bảo mật Token

- HTTPS Only: Toàn bộ các API liên quan đến Auth bắt buộc phải chạy qua giao thức TLS/HTTPS.

- Refresh Token Rotation: Mỗi khi sử dụng Refresh Token để lấy cặp Token mới, Refresh Token cũ phải bị hủy ngay lập tức (revoked) trong database và thay bằng một token mới để chống tấn công Replay Attack. Nếu một hệ thống phát hiện Refresh Token cũ đã từng bị hủy nay lại cố tình gửi lại, hệ thống lập tức kích hoạt cơ chế phòng thủ, xóa toàn bộ session đang hoạt động của user đó.

- Cơ chế Token Blacklist qua Redis (Xử lý Đăng xuất): Khi người dùng bấm nút đăng xuất (POST /auth/logout), hệ thống sẽ đọc thời gian còn lại của Access Token (exp), lấy chuỗi chữ ký (Signature) của JWT đó làm Key và lưu vào Redis với trạng thái BLACKLISTED, đặt TTL bằng chính thời gian tồn tại còn lại của token. Điều này vô hiệu hóa hoàn toàn Access Token ngay lập tức dù nó chưa hết hạn tự nhiên.

### 4.3. Cơ chế ghi nhận log an ninh và nghiệp vụ nhạy cảm (Audit Logging)

Hệ thống TicketBox bắt buộc phải ghi nhận lại các hành vi xác thực lỗi, vi phạm phân quyền, cũng như các thao tác nghiệp vụ thành công nhưng có tính chất nhạy cảm vào bảng `audit_logs` trong cơ sở dữ liệu tập trung. 

Để đảm bảo hiệu năng dưới tải cao (80.000 truy cập cùng lúc), toàn bộ các hành động ghi log này phải được xử lý **Bất đồng bộ (Asynchronous)**: Tầng Auth/API Gateway sẽ đóng gói dữ liệu và đẩy vào Message Queue (`RabbitMQ` với exchange `ticketbox.audit.exchange`) trong vòng < 2ms, sau đó một Background Worker sẽ tiêu thụ (Consume) message và ghi vào PostgreSQL sau trong bảng audit_logs.

#### A. Luồng dữ liệu xử lý log (Data Pipeline)

- Publisher: Khi xảy ra sự kiện cần ghi log, Module Auth/API Gateway đóng gói thông tin thành một payload JSON và đẩy (Publish) vào Message Broker thông qua Exchange ticketbox.audit.exchange bằng phương thức bất đồng bộ (Non-blocking I/O, thời gian xử lý < 2ms).

- Message Broker (RabbitMQ): Exchange nhận tin nhắn và điều hướng vào hàng đợi ticketbox.audit.auth-queue dựa trên các định tuyến có tiền tố auth.log.*. Tin nhắn được cấu hình ở chế độ Persistent để tránh mất mát dữ liệu khi hệ thống Broker gặp sự cố.

- Consumer: Một dịch vụ nền chạy ngầm (Audit Log Worker) độc lập với luồng API chính sẽ liên tục tiêu thụ (Consume) tin nhắn từ hàng đợi, giải mã và thực hiện lệnh chèn hàng loạt (Batch Insert) vào bảng audit_logs của PostgreSQL. Worker sử dụng cơ chế Manual Ack (chỉ xác nhận xóa tin nhắn khỏi hàng đợi sau khi DB đã lưu thành công).

#### B. Quy tắc cấu hình dữ liệu cho từng nhóm kịch bản

Mỗi bản ghi log (gửi qua Queue và lưu vào DB) bắt buộc phải bao gồm các thông tin hạ tầng để truy vết: id, user_id, action_code, status, ip_address (IPv4/IPv6), user_agent (thiết bị/bot), payload (JSONB), và created_at.

Quy tắc cấu hình dữ liệu cho từng nhóm kịch bản được quy định cụ thể như sau:

- Nhóm kịch bản lỗi hệ thống và vi phạm bảo mật (status = 'FAILED')
    
    - **Khi đăng nhập thất bại:**
        - `action_code`: `USER_LOGIN_FAILED`
        - `user_id`: `NULL` (vì chưa xác thực thành công).
        - `payload`: `{"email_attempted": "user_email@example.com", "reason": "INVALID_CREDENTIALS"}`.
        - *Mục đích*: Hỗ trợ hệ thống nhận diện và kích hoạt Rate Limiting ngăn chặn các cuộc tấn công Brute-Force hoặc Credential Stuffing dựa trên tần suất IP.

    - **Khi bị chặn do thiếu quyền truy cập API:**
        - `action_code`: `UNAUTHORIZED_ACCESS_ATTEMPT`
        - `user_id`: ID của user thực hiện hành động.
        - `payload`: `{"endpoint": "POST /api/v1/concerts", "required_permission": "concert:create"}`.
        - *Mục đích*: Phát hiện các tài khoản thông thường (Customer) cố tình dùng công cụ (như Postman/CURL) để dò tìm và gọi các API ẩn của hệ thống.

    * **Khi vi phạm quyền sở hữu dữ liệu (Data-Level Security):**
        - `action_code`: `DATA_OWNERSHIP_VIOLATION`
        - `user_id`: ID của Organizer cố tình vi phạm.
        - `payload`: `{"resource_type": "concerts", "resource_id": "concert_xyz_of_other_organizer", "endpoint": "PUT /api/v1/concerts/concert_xyz"}`.
        - *Mục đích*: Phát hiện lỗi logic bypass mã ID tài nguyên (IDOR) hoặc hành vi cố ý phá hoại dữ liệu giữa các đơn vị tổ chức.

- Nhóm kịch bản thao tác nghiệp vụ nhạy cảm thành công (status = 'SUCCESS')

    * **Khi thay đổi phân quyền / phê duyệt tài khoản:**
        - `action_code`: `USER_ROLE_UPDATED` / `ORGANIZER_APPROVED`
        - `user_id`: ID của Admin thực hiện hành động.
        - `payload`: `{"target_user_id": "usr_111", "old_role": "Customer", "new_role": "Organizer", "approved_at": "2026-06-02T15:00:00Z"}`.
        - *Mục đích*: Truy vết trách nhiệm nội bộ khi có sự cố nâng quyền trái phép.

    * **Khi thay đổi trạng thái hoặc xóa sự kiện/concert:**
        - `action_code`: `CONCERT_DELETED` / `CONCERT_STATUS_CHANGED`
        - `user_id`: ID của Organizer hoặc Admin thực hiện.
        - `payload`: `{"concert_id": "con_789", "old_status": "PUBLISHED", "new_status": "CANCELLED", "reason": "Weather conditions"}`.
        - *Mục đích*: Làm căn cứ đối soát lý do hủy sự kiện khi luồng tự động hoàn tiền vé kích hoạt.
    
    * **Khi phê duyệt hoàn tiền vé (Refund):**
        - `action_code`: `TICKET_REFUNDED`
        - `user_id`: ID của Admin hoặc hệ thống tự động gọi lệnh.
        - `payload`: `{"order_id": "ord_999", "ticket_id": "tk_456", "refund_amount": 1500000, "payment_provider": "VNPAY"}`.
        - *Mục đích*: Phục vụ đối soát tài chính trực tiếp với bên thứ ba (Cổng thanh toán) và giải quyết khiếu nại của khách hàng.

#### C. Xử lý kịch bản lỗi ngoại lệ của hàng đợi 

- Trường hợp RabbitMQ bị sập hoặc quá tải (Publisher Timeout): Để tránh làm gián đoạn luồng Đăng nhập/Xác thực chính của khách hàng, Module Auth sẽ áp dụng cơ chế Fail-silent (Graceful Degradation). Hệ thống tạm thời ghi đè dữ liệu log ra tệp tin cục bộ tại server (Local Log File dạng .json hoặc .log thông qua thư viện Serilog/NLog). Một công cụ quét log độc lập (như Filebeat) sẽ chịu trách nhiệm đẩy ngược dữ liệu này về database khi RabbitMQ phục hồi.

- Trường hợp PostgreSQL bị sập khiến Worker không thể ghi log (Consumer Failure): Worker tuyệt đối không gửi lệnh Ack về hàng đợi. Message sẽ được tự động giữ lại (Re-queue) hoặc đẩy sang một DLX (Dead Letter Exchange) sau 3 lần thử lại thất bại để đảm bảo không bị mất dấu vết (Zero Data Loss) và chờ quản trị viên xử lý thủ công.

### 4.4. Chiến lược lưu trữ Token phía Client 

#### A. Đối với Web Application (Khán giả & Ban tổ chức)

- Access Token (Hạn dùng ngắn: 15 phút):

    - Vị trí lưu trữ: Lưu hoàn toàn trong Memory (Biến cục bộ / Application State) của ứng dụng Single Page Application (React/Vue/Angular).

    - Ràng buộc: KHÔNG được lưu Access Token vào localStorage hoặc sessionStorage để triệt tiêu hoàn toàn nguy cơ bị hacker đánh cắp token qua các cuộc tấn công XSS (Cross-Site Scripting) khi ứng dụng dính mã độc chèn ép script.

    - Hành vi khi Refresh trang: Khi người dùng F5 hoặc reload trình duyệt, Access Token trong Memory sẽ bị xóa. Frontend phải tự động gọi luồng Silent Refresh để lấy Access Token mới mà không bắt người dùng đăng nhập lại.

- Refresh Token (Hạn dùng dài: 7 ngày):

    - Vị trí lưu trữ: Lưu trong HttpOnly Cookie do Backend thiết lập từ API Gateway.

    - Cấu hình thuộc tính bắt buộc của Cookie:

        - HttpOnly: Bắt buộc. Ngăn chặn triệt để các mã lệnh JavaScript (như document.cookie) tiếp cận và đọc chuỗi Refresh Token, bảo vệ trước tấn công XSS.

        - Secure: Bắt buộc. Chỉ cho phép trình duyệt gửi Cookie này lên Server thông qua giao thức mã hóa HTTPS.

        - SameSite=Strict: Bắt buộc. Trình duyệt sẽ chỉ gửi Cookie này khi request xuất phát từ chính domain của TicketBox (ví dụ: ticketbox.vn). Nếu user bấm vào một link lạ từ Facebook/Email dẫn tới TicketBox, Cookie này cũng không được tự động gửi kèm. Cơ chế này chống lại hoàn toàn cuộc tấn công CSRF (Cross-Site Request Forgery).

        - Path=/api/v1/auth/refresh: Chỉ gửi cookie này khi Client gọi đúng endpoint refresh token, tránh việc các API thông thường phải gánh thêm dung lượng của cookie này.

#### B. Đối với Mobile Application (Nhân sự soát vé)
- Do môi trường Mobile hoạt động theo cơ chế Sandbox bảo mật hơn trình duyệt (không có lỗ hổng XSS theo kiểu chèn script của Web), chiến lược lưu trữ sẽ thay đổi để phù hợp với trải nghiệm người dùng và tính năng soát vé offline:

- Vị trí lưu trữ cả Access Token và Refresh Token: Lưu vào bộ nhớ mã hóa an toàn của hệ điều hành:

    - iOS: Lưu vào KeyChain.
    - Android: Lưu vào EncryptedSharedPreferences (hoặc Keystore).

- Ràng buộc: Dữ liệu token cục bộ phải được mã hóa bằng thuật toán AES-256. Token này sẽ duy trì phiên đăng nhập cho Staff ngay cả khi thiết bị mất kết nối mạng để phục vụ luồng check-in tại sân vận động.

## 5. Tiêu chí chấp nhận (Acceptance Criteria - AC)

### AC 1: Đăng nhập thành công và cấp quyền chính xác

- Given: Một người dùng có email staff01@ticketbox.vn có role là Staff, trạng thái tài khoản là ACTIVE.

- When: Người dùng thực hiện gửi request POST đăng nhập đúng thông tin mật khẩu.

- Then: Hệ thống trả về HTTP 200 OK, kèm cặp Access Token và Refresh Token hợp lệ. Giải mã Access Token thu được claim roles chứa "Staff" và claim permissions chứa "ticket:scan".

### AC 2: Chặn truy cập trái phép từ phía API Gateway theo nguyên tắc Least Privilege

- Given: Khán giả Customer_A có Access Token hợp lệ nhưng không sở hữu các quyền quản trị.

- When: Customer_A gửi request kèm token trong Header để thực hiện hành động tạo concert: POST /api/v1/concerts.

- Then: Tầng RBAC Authorization Middleware phải chặn request lại tại API Gateway, không cho đi vào tầng xử lý Business logic, và trả về mã phản hồi HTTP 403 Forbidden với body chứa code INSUFFICIENT_PERMISSIONS.

### AC 3: Kiểm tra quyền sở hữu đối với tài nguyên (Data-Level Security)

- Given: Organizer_A có quyền tổng thể là concert:update. Tuy nhiên, Concert_X trong database có trường organizer_id thuộc về Organizer_B.

- When: Organizer_A thực hiện gửi request PUT /api/v1/concerts/Concert_X để sửa giá vé.

- Then: Sau khi vượt qua bước kiểm tra permission tổng thể, tầng Ownership Validation phải phát hiện ra sự bất trùng khớp về sở hữu tài nguyên, chặn đứng hành động này và trả về HTTP 403 Forbidden (RESOURCE_ACCESS_DENIED).

### AC 4: Cơ Refresh Token Rotation

- Given: Customer_A đang sở hữu một Refresh_Token_A hợp lệ lưu trữ trong HttpOnly Cookie.

- When: Customer_A gọi API làm mới token /api/v1/auth/refresh.

- Then: Hệ thống cấp một Access_Token mới, sinh tiếp một Refresh_Token_B mới ghi đè vào Cookie, đồng thời đánh dấu hủy hoàn toàn hiệu lực của Refresh_Token_A trong DB. Nếu Refresh_Token_A cố tình bị gửi lại một lần nữa, hệ thống trả về mã lỗi HTTP 401 và xóa sạch toàn bộ session của tài khoản này.

### AC 5: Chặn Staff đăng nhập trên thiết bị chưa đăng ký cho Concert

- Given: Tài khoản nhân sự Staff_01 thuộc sự kiện Concert "Anh Trai Say Hi" (Concert_A). Thiết bị Device_X đã được gán cho Concert_A, còn thiết bị Device_Y thuộc về sự kiện khác.

- When: Staff_01 dùng máy quét Device_Y để thực hiện đăng nhập vào hệ thống.

- Then: Sau khi kiểm tra mật khẩu đúng, hệ thống đối chiếu bảng checkin_devices phát hiện Device_Y không thuộc quyền quản lý của Concert_A, chặn đứng luồng đăng nhập, không trả về token và phản hồi mã lỗi HTTP 403 Forbidden kèm code DEVICE_NOT_REGISTERED_FOR_CONCERT. Đồng thời hệ thống tự động đẩy tin nhắn cảnh báo vi phạm sang RabbitMQ.