# Đặc tả: Concert & Layout

## Mô tả

Module Concert & Layout xử lý việc tạo, cấu hình và hiển thị concert cùng sơ đồ chỗ ngồi/slot bán vé.

Chức năng chính của module:

- Organizer tạo concert mới.
- Organizer cấu hình thông tin concert: tên, nghệ sĩ, địa điểm, thời gian diễn, thời gian mở bán.
- Organizer cấu hình các hạng vé như SVIP, VIP, GA, CAT1, CAT2.
- Organizer tạo layout chỗ ngồi/slot bán vé cho từng hạng vé.
- Hệ thống cung cấp dữ liệu layout để frontend render sơ đồ SVG tương tác.
- Audience xem concert, xem hạng vé và chọn seat/slot trước khi tạo order.
- Admin có thể kiểm duyệt, hạ gỡ hoặc hủy concert nếu cần.

Trong thiết kế này, mọi hạng vé đều có thể chọn chỗ/slot. Với các khu vực không có ghế vật lý như GA, hệ thống vẫn tạo slot ảo, ví dụ `GA-0001`, `GA-0002`, để mỗi vé sau khi mua vẫn gắn với một `seat_id` cụ thể.

Các trạng thái concert:

| Trạng thái | Ý nghĩa |
| --- | --- |
| `DRAFT` | Concert đang được cấu hình, chưa public |
| `PUBLISHED` | Concert đã public và có thể mở bán theo sales window |
| `CANCELLED` | Concert bị hủy, không cho tạo order mới |
| `FINISHED` | Concert đã kết thúc |

Các trạng thái seat/slot:

| Trạng thái | Ý nghĩa |
| --- | --- |
| `AVAILABLE` | Có thể chọn |
| `RESERVED` | Đang được giữ bởi một order pending |
| `SOLD` | Đã bán thành công |
| `BLOCKED` | Bị Organizer/Admin khóa, không bán |

## Luồng chính

### Luồng 1: Organizer tạo concert

1. Organizer đăng nhập vào trang admin.
2. Organizer nhập thông tin concert:
   - Tên concert.
   - Nghệ sĩ.
   - Mô tả.
   - Địa điểm.
   - Thời gian bắt đầu/kết thúc.
   - Thời gian mở bán/kết thúc bán.
3. Backend xác thực JWT và kiểm tra quyền `event:create`.
4. Backend tạo bản ghi trong bảng `concerts`.
5. Concert mới có trạng thái mặc định là `DRAFT`.

### Luồng 2: Organizer cấu hình hạng vé

1. Organizer chọn concert đang ở trạng thái `DRAFT`.
2. Organizer tạo các hạng vé, ví dụ: SVIP, VIP, GA, CAT1, CAT2.
3. Với mỗi hạng vé, Organizer nhập:
   - Mã hạng vé.
   - Tên hiển thị.
   - Giá vé.
   - Tổng số lượng.
   - Giới hạn số vé tối đa mỗi user được mua.
4. Backend kiểm tra `ticket_types.code` không trùng trong cùng một concert.
5. Backend lưu dữ liệu vào bảng `ticket_types`.

Ví dụ:

```text
Concert: Anh Trai Say Hi

ticket_types
- SVIP, price = 3500000, total_quantity = 200, max_per_user = 2
- VIP, price = 1800000, total_quantity = 500, max_per_user = 2
- GA, price = 900000, total_quantity = 2000, max_per_user = 4
```

### Luồng 3: Organizer cấu hình layout seat/slot

1. Organizer upload hoặc tạo sơ đồ SVG.
2. Organizer tạo danh sách seat/slot tương ứng với từng hạng vé.
3. Mỗi seat/slot có:
   - `seat_code`: mã hiển thị cho user, ví dụ `A-01`, `VIP-B12`, `GA-0001`.
   - `svg_ref`: id/path để frontend map seat vào SVG.
   - `ticket_type_id`: hạng vé mà seat/slot thuộc về.
4. Backend kiểm tra `seat_code` không trùng trong cùng hạng vé.
5. Backend kiểm tra `svg_ref` không trùng trong cùng concert.
6. Backend tạo dữ liệu trong bảng `seats`, trạng thái mặc định là `AVAILABLE`.

### Luồng 4: Publish concert

1. Organizer bấm publish concert.
2. Backend kiểm tra concert đủ điều kiện public:
   - Có đầy đủ thông tin cơ bản.
   - Có ít nhất một hạng vé.
   - Mỗi hạng vé có giá, số lượng và giới hạn mua hợp lệ.
   - Layout/seat đã được cấu hình.
   - Thời gian mở bán hợp lệ.
3. Nếu hợp lệ, backend chuyển `concerts.status` từ `DRAFT` sang `PUBLISHED`.
4. Backend ghi audit log.
5. Backend invalidate hoặc warm cache danh sách concert public.

### Luồng 5: Audience xem concert và layout

1. Audience mở trang danh sách concert.
2. Frontend gọi API lấy danh sách concert `PUBLISHED`.
3. Audience chọn một concert.
4. Frontend gọi API lấy chi tiết concert và layout.
5. Backend ưu tiên đọc layout từ Redis cache.
6. Nếu cache miss, backend query PostgreSQL để lấy:
   - Concert detail.
   - Ticket types.
   - Danh sách seat/slot và trạng thái hiện tại.
7. Backend trả về layout data kèm `svg_url` và `svg_ref`.
8. Frontend render sơ đồ SVG tương tác.
9. Audience chọn các seat/slot còn `AVAILABLE`.

### Luồng 6: Block/Unblock seat

1. Organizer/Admin chọn một seat/slot trong layout admin.
2. Nếu seat đang `AVAILABLE`, có thể chuyển sang `BLOCKED`.
3. Nếu seat đang `BLOCKED`, có thể chuyển về `AVAILABLE`.
4. Không được block/unblock seat đang `RESERVED` hoặc `SOLD` nếu không có flow xử lý nghiệp vụ riêng.
5. Backend invalidate cache layout sau khi trạng thái seat thay đổi.

## Kịch bản lỗi

### Concert thiếu dữ liệu bắt buộc

Nếu Organizer publish concert khi thiếu thông tin như tên, địa điểm, thời gian hoặc hạng vé, backend trả về:

```http
422 Unprocessable Entity
```

Mã lỗi đề xuất:

```text
PUBLISH_VALIDATION_FAILED
```

### Thời gian mở bán không hợp lệ

Nếu `sales_starts_at >= sales_ends_at` hoặc `sales_ends_at > starts_at`, backend trả về:

```text
INVALID_SALES_WINDOW
```

### Trùng mã hạng vé

Nếu Organizer tạo hai hạng vé cùng `code` trong một concert, backend trả về:

```text
TICKET_TYPE_CODE_DUPLICATED
```

### Trùng mã seat hoặc SVG reference

Nếu `seat_code` bị trùng trong cùng hạng vé hoặc `svg_ref` bị trùng trong cùng concert, backend trả về:

```text
SEAT_CODE_DUPLICATED
SVG_REF_DUPLICATED
```

### Sửa layout sau khi đã có order

Nếu Organizer cố xóa hoặc sửa seat đã `RESERVED` hoặc `SOLD`, backend phải từ chối để tránh làm sai dữ liệu order/ticket.

Mã lỗi đề xuất:

```text
SEAT_ALREADY_RESERVED_OR_SOLD
```

### Audience xem concert chưa public

Nếu Guest/Audience truy cập concert đang `DRAFT` hoặc đã bị `CANCELLED`, backend trả về:

```http
404 Not Found
```

Hoặc trả `403 Forbidden` nếu muốn cho biết tài nguyên tồn tại nhưng không có quyền xem.

### Cache layout bị cũ

Nếu frontend nhận layout có seat `AVAILABLE` nhưng lúc tạo order seat đã bị người khác giữ, module Order sẽ trả `SEAT_NOT_AVAILABLE`.

Frontend cần reload layout để lấy trạng thái mới nhất.

## Ràng buộc

- Chỉ Organizer hoặc Admin được tạo/cập nhật concert.
- Organizer chỉ được sửa concert có `organizer_id` của mình.
- Guest/Audience chỉ xem được concert `PUBLISHED`.
- Không cho tạo order với concert `DRAFT`, `CANCELLED` hoặc `FINISHED`.
- Một concert có thể có nhiều hạng vé.
- Mỗi hạng vé thuộc đúng một concert.
- Mỗi seat/slot thuộc đúng một hạng vé.
- Mỗi seat/slot phải có `seat_code` duy nhất trong hạng vé.
- Mỗi `svg_ref` nên duy nhất trong một concert để frontend map chính xác vào SVG.
- Dù là hạng vé GA, hệ thống vẫn phải tạo slot để mỗi vé có một `seat_id`.
- Không được xóa seat/slot đã `RESERVED` hoặc `SOLD`.
- Sau khi concert đã `PUBLISHED`, các thay đổi ảnh hưởng đến order hiện tại phải bị hạn chế.
- Layout public cần cache ngắn hạn vì đây là endpoint có traffic cao.
- Cache layout phải được invalidate khi seat/slot đổi trạng thái.

## Tiêu chí chấp nhận

- Organizer tạo được concert ở trạng thái `DRAFT`.
- Organizer cấu hình được nhiều hạng vé cho một concert.
- Organizer tạo được layout gồm nhiều seat/slot cho từng hạng vé.
- Hệ thống hỗ trợ slot ảo cho khu vực GA hoặc các khu vực không có ghế vật lý.
- Concert chỉ được publish khi đủ thông tin, có hạng vé và có layout hợp lệ.
- Guest/Audience xem được danh sách concert `PUBLISHED`.
- Guest/Audience xem được chi tiết concert và layout chọn chỗ.
- Frontend nhận được `svg_ref` để map seat/slot vào SVG.
- Seat/slot `AVAILABLE` có thể được chọn để tạo order.
- Seat/slot `RESERVED`, `SOLD`, `BLOCKED` không được hiển thị là có thể chọn.
- Organizer không sửa được concert của Organizer khác.
- Organizer không xóa được seat/slot đã bán hoặc đang được giữ.
- Layout cache được cập nhật hoặc invalidate sau khi trạng thái seat/slot thay đổi.

