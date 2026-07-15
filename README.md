# TicketBox

TicketBox là hệ thống bán vé và soát vé sự kiện gồm ba ứng dụng:

- **Backend API:** NestJS, Prisma, PostgreSQL, Redis và RabbitMQ.
- **Web:** Next.js cho Customer, Organizer và Admin.
- **Staff Mobile App:** Expo/React Native, hỗ trợ quét QR và đồng bộ offline.

README này là runbook để một thành viên mới có thể clone repository, khởi tạo dữ liệu và chạy toàn bộ hệ thống mà không cần hỏi thêm.

## 1. Yêu cầu hệ thống

### Bắt buộc

- [Git](https://git-scm.com/)
- [Node.js 20 LTS](https://nodejs.org/) và npm 10 trở lên
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) có Docker Compose v2
- Tối thiểu 8 GB RAM trống và khoảng 5 GB dung lượng ổ đĩa

### Chỉ cần khi chạy app nhân viên

- Điện thoại Android cài Expo Go, hoặc Android Studio có Android Emulator
- Điện thoại và máy tính cùng mạng Wi-Fi nếu chạy trên thiết bị thật

Kiểm tra công cụ:

```powershell
git --version
node --version
npm.cmd --version
docker --version
docker compose version
```

> Trên PowerShell, README dùng `npm.cmd` và `npx.cmd` để tránh lỗi Execution Policy chặn `npm.ps1`. Trên Command Prompt, macOS hoặc Linux có thể dùng `npm` và `npx` như bình thường.

## 2. Cấu trúc repository

```text
Ticket_box/
├── backend/              # NestJS API, Prisma schema, migration và seed
├── frontend/             # Next.js web cho Customer, Organizer và Admin
├── staff-mobile-app/     # Expo/React Native app cho nhân viên soát vé
├── Docs/                 # Blueprint, đặc tả và tài liệu minh chứng
├── test-assets/          # SVG/PDF/CSV mẫu phục vụ kiểm thử
├── docker-compose.yml    # PostgreSQL, Redis, RabbitMQ và API container
└── .env.example          # Biến môi trường mẫu cho backend/Compose
```

## 3. Cổng dịch vụ

| Dịch vụ | URL/cổng trên máy host | Ghi chú |
| --- | --- | --- |
| Backend API | `http://localhost:3000/api/v1` | NestJS |
| Swagger | `http://localhost:3000/api/docs` | Chỉ bật khi `NODE_ENV` khác `production` |
| Frontend | `http://localhost:3001` | Next.js |
| PostgreSQL | `localhost:5433` | Container dùng cổng nội bộ `5432` |
| Redis | `localhost:6379` | Có mật khẩu trong `.env` |
| RabbitMQ AMQP | `localhost:5672` | Backend kết nối tại đây khi chạy local |
| RabbitMQ Management | `http://localhost:15672` | Tài khoản `guest` / `guest` |
| Expo Metro | `http://localhost:8081` | Xuất hiện sau khi chạy app mobile |

Đảm bảo các cổng trên chưa bị ứng dụng khác chiếm trước khi khởi động.

## 4. Quick Start trên Windows

### Bước 1: Clone repository

```powershell
git clone https://github.com/ItsCuz/Ticket_box.git
Set-Location Ticket_box
```

### Bước 2: Tạo file môi trường

```powershell
Copy-Item .env.example .env
Copy-Item frontend/.env.example frontend/.env.local
Copy-Item staff-mobile-app/.env.example staff-mobile-app/.env
```

Các giá trị mặc định đã đủ để chạy PostgreSQL, Redis, RabbitMQ, API và web ở local. Không commit các file `.env`.

Các tích hợp sau là tùy chọn và chỉ cần điền khi kiểm thử chức năng tương ứng:

- `GEMINI_API_KEY`: tạo Artist Bio bằng Gemini.
- `AWS_*`: upload trực tiếp lên S3/CloudFront. Nếu không có AWS, hệ thống vẫn có endpoint upload local.
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`: Google OAuth.
- `VNPAY_*`, `MOMO_*`: tích hợp cổng thanh toán thật/sandbox.

Không đưa API key hoặc secret thật lên Git.

### Bước 3: Cài thư viện

Mở PowerShell tại thư mục gốc repository:

```powershell
Set-Location backend
npm.cmd ci
Set-Location ../frontend
npm.cmd ci
Set-Location ../staff-mobile-app
npm.cmd ci --legacy-peer-deps
Set-Location ..
```

### Bước 4: Khởi động hạ tầng

Đảm bảo Docker Desktop đang chạy, sau đó:

```powershell
docker compose up -d postgres redis rabbitmq
docker compose ps
```

Chờ ba dịch vụ có trạng thái `healthy` trước khi chạy migration.

### Bước 5: Chạy migration và seed dữ liệu demo

Prisma CLI chạy từ thư mục `backend`. PostgreSQL trong Compose được publish ra host ở cổng `5433`:

```powershell
Set-Location backend
$env:DATABASE_URL = "postgresql://postgres:postgres@localhost:5433/ticketbox?schema=public"
npx.cmd prisma migrate deploy
npx.cmd prisma db seed
Set-Location ..
```

> `npx prisma db seed` xóa dữ liệu hiện có và tạo lại bộ dữ liệu demo đầy đủ. Không chạy lệnh này trên database cần giữ dữ liệu.

Seed tạo Admin, Organizer, Customer, 5 Staff, dữ liệu concert, hạng vé, ghế, order, payment, ticket, QR và thiết bị check-in mẫu.

### Bước 6: Khởi động backend API

```powershell
docker compose up -d --build api-gateway
docker compose logs -f api-gateway
```

Khi log xuất hiện `TicketBox API Gateway running`, nhấn `Ctrl+C` để thoát chế độ xem log. Container vẫn tiếp tục chạy.

Kiểm tra API:

```powershell
Invoke-RestMethod http://localhost:3000/api/v1
```

Kết quả mong đợi là `Hello World!`. Mở Swagger tại [http://localhost:3000/api/docs](http://localhost:3000/api/docs).

### Bước 7: Khởi động frontend

Mở một PowerShell mới:

```powershell
Set-Location Ticket_box/frontend
npm.cmd run dev
```

Mở [http://localhost:3001](http://localhost:3001). Trang đăng nhập dùng chung nằm tại [http://localhost:3001/login](http://localhost:3001/login); hệ thống điều hướng theo role sau khi đăng nhập.

### Bước 8: Khởi động Staff Mobile App

Giá trị mặc định trong `staff-mobile-app/.env.example` dùng cho Android Emulator:

```env
EXPO_PUBLIC_API_URL=http://10.0.2.2:3000/api/v1
```

Nếu dùng điện thoại thật, lấy IPv4 của máy tính bằng `ipconfig`, rồi sửa `staff-mobile-app/.env`:

```env
EXPO_PUBLIC_API_URL=http://192.168.x.x:3000/api/v1
```

Backend đã lắng nghe trên `0.0.0.0`, nhưng Windows Firewall phải cho phép Node.js/Docker nhận kết nối mạng riêng.

Chạy app:

```powershell
Set-Location Ticket_box/staff-mobile-app
npm.cmd start
```

- Nhấn `a` để mở Android Emulator.
- Hoặc quét QR bằng Expo Go trên điện thoại cùng mạng Wi-Fi.

## 5. Quick Start trên macOS/Linux

Thực hiện cùng thứ tự như phần Windows, thay lệnh sao chép và biến môi trường bằng:

```bash
git clone https://github.com/ItsCuz/Ticket_box.git
cd Ticket_box

cp .env.example .env
cp frontend/.env.example frontend/.env.local
cp staff-mobile-app/.env.example staff-mobile-app/.env

(cd backend && npm ci)
(cd frontend && npm ci)
(cd staff-mobile-app && npm ci --legacy-peer-deps)

docker compose up -d postgres redis rabbitmq

cd backend
export DATABASE_URL='postgresql://postgres:postgres@localhost:5433/ticketbox?schema=public'
npx prisma migrate deploy
npx prisma db seed
cd ..

docker compose up -d --build api-gateway
```

Sau đó chạy `npm run dev` trong `frontend` và `npm start` trong `staff-mobile-app` ở hai terminal riêng.

## 6. Chạy backend trực tiếp trên máy

Chỉ chọn cách này khi cần hot reload backend. Không chạy đồng thời API container vì cả hai cùng dùng cổng `3000`.

```powershell
docker compose stop api-gateway
Copy-Item .env backend/.env -Force
Set-Location backend
npm.cmd run start:dev
```

File `.env.example` đã dùng `localhost:5433`, Redis `localhost:6379` với mật khẩu `redis_secret_password`, và RabbitMQ `localhost:5672`, phù hợp với hạ tầng Compose.

## 7. Tài khoản và dữ liệu kiểm thử

Mật khẩu chung sau khi chạy `npx prisma db seed`: `Admin@123`

| Role | Email | Trang/chức năng chính |
| --- | --- | --- |
| Admin | `admin@ticketbox.com` | Duyệt sự kiện, quản lý user, dashboard |
| Organizer | `organizer@ticketbox.com` | Tạo concert, layout, hạng vé, guest CSV, Artist Bio, báo cáo |
| Customer | `customer@ticketbox.com` | Xem sự kiện, chọn ghế, đặt và thanh toán vé |
| Staff | `staff1@ticketbox.com` đến `staff5@ticketbox.com` | Quét QR và đồng bộ check-in offline |

Thiết bị check-in mẫu:

- Device code: `atus-device`
- Staff mặc định: `staff1@ticketbox.com`
- Concert và QR hợp lệ được in ra terminal khi seed hoàn tất.

## 8. Kiểm tra nhanh sau khi cài đặt

1. `docker compose ps` hiển thị PostgreSQL, Redis, RabbitMQ và API đang chạy.
2. `http://localhost:3000/api/v1` trả về `Hello World!`.
3. `http://localhost:3000/api/docs` mở được Swagger.
4. `http://localhost:3001` mở được web và đăng nhập được bằng tài khoản seed.
5. Organizer thấy dashboard Organizer; Admin thấy dashboard Admin; Customer thấy giao diện mua vé.
6. Staff Mobile đăng nhập được và preload danh sách vé của concert được gán.

## 9. Build và test

```powershell
# Backend
Set-Location backend
npm.cmd run build
npm.cmd test -- --runInBand

# Frontend
Set-Location ../frontend
npm.cmd run build
npm.cmd run lint

# Mobile
Set-Location ../staff-mobile-app
npm.cmd run ts:check
```

Chạy riêng một test backend:

```powershell
Set-Location backend
npm.cmd test -- concert.service.spec.ts --runInBand
```

## 10. Lệnh vận hành thường dùng

```powershell
# Xem trạng thái
docker compose ps

# Xem log backend
docker compose logs -f api-gateway

# Khởi động lại backend
docker compose restart api-gateway

# Dừng toàn bộ container nhưng giữ dữ liệu
docker compose down

# Build lại API sau khi đổi code backend
docker compose up -d --build api-gateway
```

Reset toàn bộ database và volume, chỉ dùng khi chấp nhận mất dữ liệu local:

```powershell
docker compose down -v
docker compose up -d postgres redis rabbitmq
Set-Location backend
$env:DATABASE_URL = "postgresql://postgres:postgres@localhost:5433/ticketbox?schema=public"
npx.cmd prisma migrate deploy
npx.cmd prisma db seed
Set-Location ..
docker compose up -d --build api-gateway
```

## 11. Troubleshooting

### Docker báo không kết nối được daemon

Thông báo thường gặp: `failed to connect to the docker API`.

- Mở Docker Desktop và chờ trạng thái Engine running.
- Chạy lại `docker compose ps`.

### Prisma báo `P1001: Can't reach database server at localhost:5432`

Compose publish PostgreSQL ở **host port `5433`**, không phải `5432`.

```powershell
Set-Location backend
$env:DATABASE_URL = "postgresql://postgres:postgres@localhost:5433/ticketbox?schema=public"
npx.cmd prisma migrate deploy
```

Trong mạng Docker, API container vẫn kết nối tới `postgres:5432`; đây là hai địa chỉ khác nhau.

### Prisma báo không tìm thấy schema

Chạy Prisma từ thư mục `backend`:

```powershell
Set-Location backend
npx.cmd prisma migrate deploy --schema=prisma/schema.prisma
```

Không dùng `docker compose exec api-gateway npx prisma ...`: production image hiện không đóng gói Prisma CLI và thư mục schema.

### Redis lặp lại lỗi `NOAUTH Authentication required`

Đảm bảo `.env` có:

```env
REDIS_PASSWORD=redis_secret_password
```

Sau đó build lại API:

```powershell
docker compose up -d --build api-gateway
```

### `EADDRINUSE` ở cổng 3000 hoặc 3001

Tìm và dừng process cũ trên Windows:

```powershell
Get-NetTCPConnection -LocalPort 3000,3001 -ErrorAction SilentlyContinue |
  Select-Object LocalPort, OwningProcess
Stop-Process -Id <PID> -Force
```

Hoặc dừng container API bằng `docker compose stop api-gateway` nếu muốn chạy backend local.

### Frontend báo `Network Error`

Kiểm tra theo thứ tự:

1. `http://localhost:3000/api/v1` có phản hồi.
2. `frontend/.env.local` có `NEXT_PUBLIC_API_URL=http://localhost:3000/api/v1`.
3. Khởi động lại `npm.cmd run dev` sau khi sửa env.
4. Không gọi `/auth/login`; endpoint đầy đủ là `/api/v1/auth/login`.

### Đăng nhập thành công nhưng vào sai dashboard

- Dùng trang đăng nhập chung `/login`.
- Xóa local storage/cookie cũ hoặc mở cửa sổ ẩn danh.
- Seed lại nếu role trong database không đúng.
- Không dùng trang login riêng cũ của Organizer.

### Mobile không kết nối được API

- Android Emulator dùng `10.0.2.2`, không dùng `localhost`.
- Điện thoại thật dùng IPv4 LAN của máy tính.
- Hai thiết bị phải cùng Wi-Fi và Windows Firewall phải cho phép cổng `3000`.
- Sau khi sửa `.env`, dừng Expo rồi chạy lại `npm.cmd start -- --clear`.

### Cài dependency mobile báo `ERESOLVE`

Expo 54 dùng React 19 trong khi phiên bản icon hiện tại còn khai báo peer dependency React 18. Cài đúng lockfile bằng:

```powershell
Set-Location staff-mobile-app
npm.cmd ci --legacy-peer-deps
```

### Swagger trả 404

Swagger chỉ được tạo khi `NODE_ENV` khác `production`. Đặt `NODE_ENV=development` trong `.env`, rồi build lại API container.

### Upload SVG/PDF/ảnh thất bại

- Đăng nhập trước vì endpoint upload yêu cầu JWT.
- Với local, dùng endpoint `/api/v1/upload/local`; file được lưu dưới `uploads/`.
- Với S3, điền đủ `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_S3_BUCKET_NAME` và tùy chọn `AWS_CLOUDFRONT_DOMAIN`.
- Không dùng credential AWS đã lộ; phải thu hồi và tạo key mới.

### Gemini không tạo được Artist Bio hoặc bị ngắt

Điền `GEMINI_API_KEY` trong `.env`. Có thể tăng giới hạn:

```env
GEMINI_MODEL=gemini-2.5-flash
GEMINI_MAX_INPUT_CHARS=24000
GEMINI_MAX_OUTPUT_TOKENS=4096
```

Sau khi đổi env, chạy `docker compose up -d --build api-gateway`.

## 12. Quy tắc an toàn cấu hình

- Chỉ commit các file `*.env.example`, không commit `.env` hoặc `.env.local`.
- Không dùng secret mẫu trong production.
- Thu hồi ngay AWS/Gemini/payment key nếu key từng được gửi trong chat, ảnh hoặc commit.
- Không chạy `prisma db seed` hoặc `docker compose down -v` trên môi trường cần giữ dữ liệu.
