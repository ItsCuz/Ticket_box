# TicketBox - Project Proposal

## Vấn đề

Các kênh bán vé thủ công hoặc bán vé qua form/chuyển khoản như Google Form, Zalo OA, fanpage hoặc danh sách đăng ký nội bộ không còn phù hợp với các concert có nhu cầu mua vé rất cao.

Các vấn đề chính:

- Không đảm bảo công bằng khi nhiều người cùng mua vé trong một thời điểm.
- Dễ xảy ra tình trạng bán trùng vé hoặc giữ vé thủ công sai lệch.
- Khó kiểm soát scalper bot, người dùng tạo nhiều request hoặc mua vượt giới hạn.
- Thanh toán qua chuyển khoản thủ công dễ sai nội dung, khó đối soát và chậm xác nhận.
- Ban tổ chức khó theo dõi số vé còn lại, tốc độ bán vé và doanh thu theo thời gian thực.
- Nhân sự soát vé gặp khó khăn nếu phải kiểm tra vé thủ công hoặc phụ thuộc hoàn toàn vào mạng tại sân vận động.
- Việc xử lý khách mời VIP, email xác nhận, QR e-ticket và hồ sơ nghệ sĩ dễ bị rời rạc giữa nhiều công cụ.

TicketBox được đề xuất để giải quyết các vấn đề này bằng một hệ thống bán vé tập trung, có kiểm soát tải, thanh toán, QR e-ticket, quản trị concert và soát vé offline.

## Mục tiêu

Hệ thống TicketBox cần đạt các mục tiêu sau:

- Cho phép khán giả xem concert, xem sơ đồ chỗ ngồi/slot và mua vé trực tuyến.
- Hỗ trợ mọi hạng vé có thể chọn chỗ/slot riêng cho từng vé, kể cả GA thông qua slot ảo.
- Đảm bảo không bán trùng cùng một seat/slot cho nhiều người.
- Kiểm soát giới hạn số vé tối đa mỗi user được mua theo từng hạng vé.
- Hỗ trợ traffic cao, định hướng chịu được khoảng 80.000 người truy cập trong 5 phút đầu mở bán.
- Tích hợp cổng thanh toán giả lập hoặc production-like như MoMo/VNPAY.
- Chống tạo order/thanh toán trùng bằng idempotency key.
- Cho phép ban tổ chức tạo concert, cấu hình hạng vé, layout, thời gian mở bán và xem dashboard.
- Hỗ trợ gửi email/app notification khi mua vé thành công hoặc khi có thay đổi quan trọng.
- Hỗ trợ mobile app cho staff quét QR check-in online và offline.
- Hỗ trợ import danh sách khách mời VIP bằng CSV.
- Hỗ trợ upload PDF hồ sơ nghệ sĩ và dùng AI để sinh artist bio ngắn gọn.

## Người dùng và nhu cầu

| Nhóm người dùng | Nhu cầu chính |
| --- | --- |
| Guest | Xem danh sách concert, xem chi tiết concert, xem giá vé và layout public |
| Audience | Chọn chỗ/slot, tạo order, thanh toán, nhận QR e-ticket, xem vé của mình |
| Organizer | Tạo concert, cấu hình hạng vé/layout, upload CSV/PDF, xem doanh thu và tình hình bán vé |
| Staff | Dùng mobile app để quét QR, check-in online/offline và đồng bộ log khi có mạng |
| Admin | Quản lý user, duyệt organizer, hạ gỡ concert vi phạm, xem báo cáo toàn hệ thống |

Điều quan trọng nhất với từng nhóm:

- Audience cần mua vé nhanh, công bằng, không bị trừ tiền hai lần và nhận vé rõ ràng.
- Organizer cần cấu hình sự kiện linh hoạt, theo dõi doanh thu và vận hành soát vé ổn định.
- Staff cần quét vé nhanh tại cổng, kể cả khi mạng yếu hoặc mất mạng.
- Admin cần kiểm soát rủi ro hệ thống, tài khoản và sự kiện vi phạm.

## Phạm vi

### Thuộc phạm vi đồ án

- Web app cho Audience và Organizer/Admin.
- Mobile app hoặc mô phỏng mobile flow cho Staff check-in.
- Backend API xử lý auth, concert, layout, order, payment webhook, notification, check-in, CSV import và AI bio.
- PostgreSQL làm primary database.
- Redis dùng cho cache, rate limiting, idempotency và seat/slot temporary lock.
- Background worker cho email, reminder, CSV import, AI processing, order expiration và payment reconcile.
- QR e-ticket cho từng vé.
- Offline check-in bằng local database trên thiết bị staff.
- Seed data cho các concert mẫu theo yêu cầu đề bài.
- README hướng dẫn chạy project và video demo.

### Không thuộc phạm vi đồ án

- Tích hợp payment gateway production thật với tiền thật.
- Hạ tầng cloud production, autoscaling thật hoặc Kubernetes production.
- Hệ thống chống bot nâng cao như phân tích hành vi bằng machine learning riêng.
- Marketplace chuyển nhượng vé giữa người dùng.
- Tích hợp đầy đủ SMS/Zalo OA nếu không đủ thời gian; chỉ thiết kế theo hướng mở rộng provider.
- Edge server tại sân vận động là phương án mở rộng, không bắt buộc nếu nhóm không triển khai.

## Rủi ro và ràng buộc

| Rủi ro/Ràng buộc | Tác động | Hướng xử lý |
| --- | --- | --- |
| Nhiều user cùng mua seat/slot cuối | Có thể oversell | Dùng transaction, row lock, Redis temporary lock và constraint DB |
| User bấm tạo order nhiều lần | Tạo order trùng | Bắt buộc `Idempotency-Key` khi tạo order |
| Payment timeout hoặc webhook về trễ | Có thể sai trạng thái order hoặc trừ tiền hai lần | Dùng payment idempotency, circuit breaker, retry có backoff và async reconcile |
| Traffic tăng đột biến khi mở bán | Backend/DB quá tải | Token Bucket rate limiting, Redis cache, queue worker, cache-aside |
| Bot/scalper spam request giữ vé | Người dùng thật mất cơ hội mua | Rate limit theo IP/user/event, CAPTCHA hoặc step-up challenge, giới hạn vé mỗi tài khoản |
| Staff mất mạng khi check-in | Ùn tắc tại cổng | Mobile app preload danh sách vé hợp lệ, local DB và sync log offline |
| Một QR bị quét ở nhiều cổng | Có thể double check-in | Local duplicate check, server conflict resolution và partial unique index |
| CSV khách mời lỗi/trùng | Import fail toàn bộ batch | Streaming/batch import, validate từng dòng, ghi error log |
| AI/PDF processing lỗi | Không sinh được artist bio | Xử lý async, lưu trạng thái processing và cho phép retry |

## Tiêu chí thành công

- User có thể mua vé end-to-end: xem concert, chọn seat/slot, tạo order, thanh toán, nhận QR ticket.
- Hệ thống không bán trùng seat/slot trong các test đồng thời.
- User không thể mua vượt giới hạn vé mỗi hạng.
- Payment webhook gửi lại nhiều lần không phát hành vé trùng.
- Order pending hết hạn tự động giải phóng seat/slot.
- Staff có thể check-in QR online và mô phỏng offline sync.
- Organizer có thể tạo concert, cấu hình hạng vé/layout và xem dữ liệu bán vé.
- CSV import có xử lý dòng lỗi/trùng mà không làm sập toàn bộ batch.
- AI Artist Bio có flow upload PDF, extract text, gọi AI và lưu kết quả.
- README và video demo thể hiện được các luồng chính.

