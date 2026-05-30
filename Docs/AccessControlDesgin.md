# Thiết kế kiểm soát truy cập

Role-Based Access Control (RBAC) cho hệ thống TicketBox

## 1. Overview

Hệ thống TicketBox áp dụng mô hình **Role-Based Access Control (RBAC)** để quản lý phân quyền và kiểm soát truy cập tài nguyên hệ thống.

RBAC giúp đảm bảo:

* Người dùng chỉ được truy cập các chức năng phù hợp với vai trò
* Các thao tác nhạy cảm được bảo vệ
* Hệ thống tuân theo nguyên tắc **Least Privilege**
* Logic phân quyền được quản lý tập trung và dễ bảo trì

Mô hình phân quyền được tổ chức theo cấu trúc:

```text id="rb1"
User → Role → Permissions
```

Thay vì gán quyền trực tiếp cho từng người dùng, quyền sẽ được gom vào các role và user sẽ được gán role tương ứng.

---

# 2. System Role

Hệ thống định nghĩa các role chính sau:

| Role      | Mô tả                      |
| --------- | -------------------------- |
| Guest     | Người dùng chưa đăng nhập  |
| Customer  | Khán giả mua vé, thực hiện thanh toán và tham gia sự kiện. |
| Organizer | Ban tổ chức/Đơn vị chủ quản sự kiện |
| Staff     | Nhân viên soát vé tại cổng sự kiện, sử dụng Mobile App để check-in. |
| Admin     | Quản trị viên hệ thống của TicketBox, có toàn quyền điều hành. |

---

# 3. Permission Design

## 3.1 Guest Permissions

| Permission        | Mô tả                   |
| ----------------- | ----------------------- |
| event:view        | Xem danh sách sự kiện đang hoặc sắp mở bán |
| event:detail:view | Xem thông tin chi tiết sự kiện và sơ đồ ghế |
| category:view     | Xem danh mục sự kiện    |
| organizer:view    | Xem trang thông tin của Ban tổ chức |
| auth:register     | Đăng ký tài khoản       |
| auth:login        | Đăng nhập               |
| ticket:price:view | Xem bảng giá của các hạng vé |


## 3.2 Customer Permissions

| Permission        | Mô tả                 |
| ----------------- | --------------------- |
| ticket:reserve    | Giữ ghế/giữ chỗ tạm thời trong phiên đặt vé |
| ticket:buy        | Mua vé                |
| ticket:view_own   | Xem vé của bản thân   |
| ticket:cancel_own | Hủy vé của bản thân   |
| payment:create    | Thanh toán            |
| review:create     | Đánh giá sự kiện      |

## 3.3 Organizer Permissions

| Permission            | Mô tả                          |
| --------------------- | ------------------------------ |
| event:create          | Tạo sự kiện                    |
| event:config_layout   | Cấu hình sơ đồ phân vùng ghế (Sơ đồ SVG) và các hạng ticket (VIP, GA,..) |
| event:update_own      | Chỉnh sửa thông tin sự kiện do mình sở hữu (khi chưa mở bán) |
| document:upload       | Upload file CSV danh sách khách mời hoặc PDF hồ sơ nghệ sĩ | 
| event:delete_own      | Hủy/Xóa sự kiện do mình sở hữu |
| ticket:view_sales_own | Truy cập Dashboard xem doanh thu, tốc độ bán vé của sự kiện thuộc sở hữu |
| attendee:view_own     | Xem và xuất danh sách thông tin khán giả đã mua vé của sự kiện |
| checkin:manage        | Tạo và cấp tài khoản cho nhân viên soát vé (Staff) của sự kiện đó |

---

## 3.4 Staff Permissions

| Permission           | Mô tả                   |
| -------------------- | ----------------------- |
| attendee:scan_ticket | Sử dụng camera để quét và giải mã QR Code trên vé |
| attendee:checkin     | Đánh dấu trạng thái "Đã check-in" của vé lên hệ thống tại chỗ |
| staff:sync_data      | Đồng bộ dữ liệu soát vé offline cục bộ lên Cloud Server khi có mạng |

## 3.5 Admin Permissions

| Permission        | Mô tả                     |
| ----------------- | ------------------------- |
| user:manage       | Quản lý, khóa/mở khóa tài khoản người dùng toàn hệ thống |
| event:manage_all  | Kiểm soát, hạ gỡ các sự kiện vi phạm chính sách |
| category:manage   | Thêm, sửa, xóa các danh mục sự kiện hệ thống |
| report:view       | Xem báo cáo tài chính, tổng doanh thu và dòng tiền của toàn bộ nền tảng |
| organizer:approve | Xem hồ sơ và phê duyệt/từ chối cấp quyền cho tài khoản Organizer |

---

# 4. RBAC Hierarchy

Hệ thống sử dụng mô hình hierarchical RBAC như sau:

```text id="rb2_new"
                Admin
               /     \
       Organizer     Staff
            |
        Customer
            |
          Guest
```

Quan hệ kế thừa:

* `Customer` mặc định kế thừa toàn bộ quyền xem của `Guest`.
* `Organizer` là tài khoản doanh nghiệp. Để tối ưu hóa trải nghiệm, hệ thống cho phép `Organizer` kế thừa các quyền cơ bản của `Customer` (như review, xem event), nhưng các quyền quản lý sự kiện của họ hoàn toàn biệt lập.
* `Staff` là một nhánh độc lập: Không có quyền cấu hình hệ thống của `Organizer`, không có quyền mua vé của `Customer`. Quyền duy nhất của họ tập trung vào vận hành (Check-in).
* `Admin` nằm ở đỉnh, có quyền tối cao điều phối tất cả các nhánh.

Thiết kế này giúp:

* tránh cấp thừa permission
* dễ quản lý authorization
* phản ánh đúng nghiệp vụ thực tế

---

# 5. Authorization Middleware

Backend sử dụng authorization middleware theo mô hình **permission-based RBAC** để bảo vệ các API và kiểm tra quyền truy cập tài nguyên.

```
[Client Request] ──> [Authentication (Verify JWT)] ──> [Authorization Middleware (Check Permission)] ──> [Controller/Action]
```

Ví dụ:

```js
authorize("event:create")
```

Authorization middleware sẽ kiểm tra:

* User đã được xác thực (authenticated) hay chưa
* Permission hiện tại của user
* Permission yêu cầu của API

Ví dụ:

* API tạo sự kiện yêu cầu permission `event:create`
* Chỉ các user sở hữu permission này mới được phép truy cập

Nếu user không có permission phù hợp, hệ thống sẽ trả về:

```http
403 Forbidden
```

Authorization middleware hoạt động sau bước authentication và trước business logic.

Hệ thống lựa chọn mô hình permission-based thay vì role-based trực tiếp vì các lý do sau:

* Permission là đơn vị kiểm soát truy cập thực tế
* Role chỉ đóng vai trò gom nhóm permission
* Dễ mở rộng hệ thống khi thêm role mới
* Giảm hardcode role trong source code
* Dễ bảo trì và tái sử dụng authorization logic
* Phù hợp với kiến trúc RBAC hiện đại

Ví dụ:

* Khi thêm role `SUPER_ORGANIZER`, hệ thống chỉ cần gán thêm permission phù hợp mà không cần sửa middleware hoặc API authorization logic.

---

# 6. Resource Ownership Validation

RBAC thuần chưa đủ để bảo vệ tài nguyên theo quyền sở hữu. Nó chỉ có thể chặn người dùng theo hàng ngang chức năng, không thể chặn theo hàng dọc dữ liệu (Data-level security).

Ví dụ: 

* Organizer A và Organizer B đều có quyền event:update_own, nếu không có lớp này, Organizer A có thể đoán ID và sửa Event của Organizer B.

* Hành vi đúng phải là: Organizer A không được chỉnh sửa event của Organizer B

Do đó hệ thống kết hợp:

```text
RBAC + Ownership Validation
```

Quy trình kiểm tra 2 lớp bảo vệ Backend:

```
1. Authentication (Ai đây?) 
   ↳ 2. Authorization (Có quyền sửa Event nói chung không? - RBAC)
        ↳ 3. Ownership Validation (Event này có phải do chính User này tạo ra không?)
             ↳ 4. Thực thi Business Logic
```

Ví dụ backend validation:

```js
if (event.organizerId !== currentUser.id)
    return 403
```

Ownership validation đảm bảo:

* User chỉ được thao tác trên tài nguyên thuộc quyền sở hữu của mình
* Tránh truy cập trái phép dù user có cùng role

Flow kiểm tra thường bao gồm:

```text
1. Authentication
2. Authorization (RBAC)
3. Ownership Validation
4. Business Logic
```

---

# 7. JWT Authentication Integration

Hệ thống sử dụng JWT (JSON Web Token) để thực hiện authentication theo mô hình stateless.

JWT được sử dụng để:

* xác thực người dùng
* duy trì phiên đăng nhập
* truyền thông tin user giữa client và backend
* hỗ trợ authorization theo mô hình RBAC

## 7.1. JWT Payload

Ví dụ JWT payload:

```json
{
  "sub": "123",
  "role": "ORGANIZER",
  "permissions": [
    "event:create",
    "event:update_own"
  ],
  "iat": 1717000000,
  "exp": 1717000900
}
```

Trong đó:

| Field       | Ý nghĩa                  |
| ----------- | ------------------------ |
| sub         | User ID                  |
| role        | Role hiện tại            |
| permissions | Danh sách permission     |
| iat         | Thời điểm token được tạo |
| exp         | Thời gian hết hạn token  |

JWT payload được backend sử dụng để:

* xác thực user
* thực hiện authorization
* kiểm tra thời gian hiệu lực của token


## 7.2. Access Token và Refresh Token

Hệ thống sử dụng cơ chế:

* short-lived access token
* long-lived refresh token

nhằm:

* tăng bảo mật
* giảm nguy cơ token bị đánh cắp
* hỗ trợ đăng nhập liên tục mà không yêu cầu login lại thường xuyên

---

### Access Token

Access token được sử dụng để:

* truy cập API
* xác thực request
* thực hiện authorization

Cấu hình:

| Thuộc tính | Giá trị                     |
| ---------- | --------------------------- |
| TTL        | 15 phút                     |
| Storage    | Memory hoặc HttpOnly Cookie |
| Mục đích   | Truy cập API                |

Ví dụ request:

```http id="jwt2"
Authorization: Bearer <access_token>
```

---

### Refresh Token

Refresh token được sử dụng để:

* cấp mới access token khi access token hết hạn
* duy trì phiên đăng nhập dài hạn

Cấu hình:

| Thuộc tính | Giá trị                |
| ---------- | ---------------------- |
| TTL        | 7 ngày                 |
| Storage    | HttpOnly Secure Cookie |
| SameSite   | Strict                 |
| Rotation   | Có                     |
| Revocable  | Có                     |

Refresh token không được sử dụng trực tiếp để truy cập API.

Refresh token được lưu dưới dạng:

* `HttpOnly`: JavaScript không thể truy cập cookie
* `Secure`: chỉ gửi qua HTTPS
* `SameSite=Strict`: giảm nguy cơ CSRF attack

Thiết kế này giúp tăng cường bảo mật cho authentication session.

## 7.3. Token Rotation Strategy

Hệ thống áp dụng cơ chế refresh token rotation:

```text id="jwt3"
Refresh Token A
      ↓
Generate Access Token mới
Generate Refresh Token B
      ↓
Invalidate Refresh Token A
```

Lợi ích:

* giảm nguy cơ replay attack
* tăng khả năng phát hiện token bị đánh cắp
* tăng bảo mật session

Nếu refresh token cũ bị sử dụng lại:

* hệ thống có thể revoke toàn bộ session của user

## 7.4. Authentication Flow

Quy trình xử lý:

```text id="jwt4"
1. User login
2. Backend generate access token + refresh token
3. Client sử dụng access token để gọi API
4. Access token hết hạn
5. Client gửi refresh token tới /auth/refresh
6. Backend validate refresh token
7. Backend cấp access token mới
8. Backend rotate refresh token
```

## 7.5. Authorization Flow

Sau khi access token hợp lệ:

```text id="jwt5"
Client Request
      ↓
Authentication Middleware
      ↓
Decode JWT Payload
      ↓
Attach User Context
      ↓
RBAC Authorization Middleware
      ↓
Ownership Validation
      ↓
Business Logic
```

## 7.6. Authentication Middleware

Authentication middleware thực hiện:

* validate JWT signature
* kiểm tra expiration time
* decode JWT payload
* gắn user context vào request

Ví dụ:

```json
{
  "sub": "123",
  "role": "ORGANIZER",
  "permissions": [
    "event:create",
    "event:update_own"
  ],
  "iat": 1717000000,
  "exp": 1717000900
}
```

Nếu JWT:

* không hợp lệ
* hết hạn
* bị sửa đổi

hệ thống sẽ trả về:

```http id="jwt7"
401 Unauthorized
```

## 7.7. Security Considerations

Hệ thống áp dụng các biện pháp bảo mật sau:

* Access token có TTL ngắn
* Refresh token được lưu bằng HttpOnly Secure Cookie
* Refresh token rotation
* HTTPS-only transmission
* JWT signature validation
* Token revocation support
* Logout invalidate refresh token

## 7.8. Lý do lựa chọn JWT Authentication

JWT được lựa chọn vì:

* phù hợp với kiến trúc stateless
* dễ mở rộng cho distributed systems
* hỗ trợ microservices và API-first architecture
* giảm phụ thuộc vào server-side session storage
* phù hợp với SPA frontend và mobile applications

# 8. Frontend Access Control

Ngoài việc kiểm soát truy cập tại backend, hệ thống cũng áp dụng cơ chế frontend access control nhằm tối ưu trải nghiệm người dùng.

Frontend sử dụng thông tin role và permission hiện tại để:

* ẩn/hiện menu điều hướng
* ẩn/hiện button thao tác
* điều hướng người dùng tới đúng chức năng được phép sử dụng
* giảm các thao tác không hợp lệ từ phía client

Ví dụ:

* Customer không thấy menu quản lý sự kiện
* Staff không thấy chức năng quản lý người dùng
* Organizer mới thấy nút “Create Event”

Frontend access control được triển khai tại:

* Web Admin
* Mobile App

---

## 8.1. UI Permission Examples

| Role      | Visible Features           |
| --------- | -------------------------- |
| Guest     | Browse events              |
| Customer  | Buy ticket, view tickets   |
| Organizer | Event management dashboard |
| Staff     | Check-in dashboard         |
| Admin     | User management, reports   |

---

## 8.2. Security Considerations

Frontend access control chỉ mang tính:

* hỗ trợ UX
* giảm thao tác không hợp lệ
* cải thiện usability

Hệ thống không phụ thuộc vào frontend để đảm bảo bảo mật.

Toàn bộ authorization validation bắt buộc phải được thực hiện tại backend thông qua:

* JWT authentication
* RBAC authorization middleware
* ownership validation

Ngay cả khi user tự chỉnh sửa frontend hoặc gọi API trực tiếp:

* backend vẫn sẽ kiểm tra đầy đủ permission trước khi xử lý request

Thiết kế này giúp đảm bảo:

* tính bảo mật
* tính nhất quán của authorization policy
* defense in depth architecture

---

# 9. Authentication Strategy by Role

Hệ thống áp dụng các phương thức đăng nhập khác nhau tùy theo vai trò người dùng nhằm cân bằng giữa:

* trải nghiệm người dùng
* tính bảo mật
* khả năng quản trị hệ thống

```
┌──────────────┐     ┌───────────────────────────────────────┐
│ Customer     │ ──> │ Email/Password + Social Login (Google)│
├──────────────┤     ├───────────────────────────────────────┤
│ Organizer    │ ──> │ Email/Password + Admin Manual Approve │
├──────────────┤     ├───────────────────────────────────────┤
│ Staff        │ ──> │ Email/Password + Device ID Binding    │
├──────────────┤     ├───────────────────────────────────────┤
│ Admin        │ ──> │ Email/Password + MFA (Google Auth)    │
└──────────────┘     └───────────────────────────────────────┘
```

## 9.1. Customer

Customer hỗ trợ:

* Email/Password authentication
* Social login (Google OAuth)

Mục tiêu:

* giảm friction khi đăng ký
* tăng conversion rate
* cải thiện user experience

---

## 9.2. Organizer

Organizer sử dụng:

* Email/Password authentication

Ngoài ra:

* tài khoản organizer cần được admin phê duyệt trước khi có quyền tạo sự kiện

Mục tiêu:

* đảm bảo tính xác thực của đơn vị tổ chức
* giảm spam event và abuse hệ thống

---

## 9.3. Staff

Staff sử dụng:

* Email/Password authentication

Tài khoản staff:

* được organizer hoặc admin tạo
* có permission giới hạn phục vụ check-in và vận hành sự kiện
* ràng buộc với Device ID (Địa chỉ định danh thiết bị phần cứng). Nhân viên soát vé chỉ có thể đăng nhập trên thiết bị di động đã đăng ký trước với Ban tổ chức để tránh lộ tài khoản ra ngoài.

---

## 9.4. Admin

Admin sử dụng:

* Email/Password authentication
* Multi-Factor Authentication (MFA)

Admin account yêu cầu mức bảo mật cao hơn do:

* có quyền quản trị toàn hệ thống
* có thể truy cập dữ liệu nhạy cảm
* có khả năng thay đổi permission và role

---

## 9.5. Security Policies

Hệ thống áp dụng các chính sách bảo mật sau:

* Password hashing bằng bcrypt/Argon2
* Rate limiting cho login API
* JWT-based stateless authentication
* Refresh token rotation
* Session revocation support
* HTTPS-only communication
* HttpOnly Secure Cookie cho refresh token

---

## 9.6. Account Protection

Để giảm nguy cơ brute-force attack và credential stuffing:

* giới hạn số lần login thất bại
* temporary account lockout
* audit logging cho authentication events
* revoke refresh token khi logout

---

# 10. Authorization Architecture

Hệ thống áp dụng mô hình authorization nhiều lớp nhằm đảm bảo:

* tính bảo mật
* tính nhất quán của access control
* khả năng mở rộng trong tương lai

Authorization flow:

```text id="s7l4k9"
Frontend UI Access Control
           ↓
Client Request
           ↓
Authentication Middleware
           ↓
RBAC Authorization Middleware
           ↓
Ownership / Business Validation
           ↓
Business Logic
```

Trong đó:

| Layer                           | Vai trò                                             |
| ------------------------------- | --------------------------------------------------- |
| Frontend UI Access Control      | Ẩn/hiện UI theo role và permission nhằm tối ưu UX   |
| Authentication Middleware       | Xác thực user bằng JWT                              |
| RBAC Authorization Middleware   | Kiểm tra permission truy cập API                    |
| Ownership / Business Validation | Kiểm tra quyền sở hữu tài nguyên và business policy |
| Business Logic                  | Xử lý nghiệp vụ chính                               |

Lưu ý:

* Frontend access control chỉ phục vụ UX và không được xem là lớp bảo mật chính
* Toàn bộ authorization validation bắt buộc phải được thực hiện tại backend

---

# 11. Nguyên tắc bảo mật

## 11.1 Least Privilege

Mỗi role chỉ được cấp số permission tối thiểu cần thiết.

Ví dụ:

* Staff không được refund ticket
* Customer không được quản lý sự kiện

---

## 11.2 Separation of Duties

Các trách nhiệm quan trọng được tách biệt giữa các role nhằm giảm rủi ro bảo mật.

Ví dụ:

* Organizer không được tự duyệt tài khoản organizer
* Staff không được thao tác tài chính

---

## 11.3 Audit Logging

Hệ thống ghi log các hành động quan trọng như:

* Xóa sự kiện
* Refund vé
* Thay đổi role
* Duyệt organizer

Audit log giúp:

* Phát hiện hành vi bất thường
* Hỗ trợ debug
* Tăng khả năng truy vết

---

# 12. Lợi ích của RBAC trong TicketBox

Mô hình RBAC mang lại nhiều lợi ích:

* Tăng cường bảo mật hệ thống
* Dễ quản lý permission
* Dễ mở rộng
* Kiến trúc backend rõ ràng
* Giảm nguy cơ truy cập trái phép
* Dễ bảo trì và phát triển lâu dài
