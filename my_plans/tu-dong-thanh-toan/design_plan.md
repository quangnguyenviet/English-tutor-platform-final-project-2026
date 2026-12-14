# Kế hoạch thiết kế — Tích hợp thanh toán tự động PayOS

> Giai đoạn 2 của [workflow.md](../workflow.md). Tài liệu được bổ sung từng bước; chỉ tạo `plan.md` sau khi tài liệu này được duyệt.

## 1. Phạm vi và nguyên tắc triển khai

### 1.1. Phạm vi phiên bản đầu

- Gia sư đăng nhập xem các khoản phí nhận lớp của mình.
- Gia sư tạo yêu cầu thanh toán bằng QR PayOS cho khoản phí chưa thanh toán.
- Backend tiếp nhận và xác thực webhook/thông báo trạng thái từ PayOS.
- Backend chỉ chuyển khoản phí sang đã thanh toán khi đồng thời thỏa mãn:
  1. thông báo PayOS hợp lệ;
  2. giao dịch ở trạng thái thanh toán thành công;
  3. giao dịch liên kết được đúng khoản phí;
  4. số tiền giao dịch đáp ứng số tiền phải thanh toán;
  5. khoản phí chưa được đóng bởi giao dịch hợp lệ khác.
- Lưu toàn bộ giao dịch và lịch sử trạng thái để truy vết, đối soát và xử lý bất thường.
- Admin/kế toán xem danh sách giao dịch mồ côi hoặc bất thường và chỉ gắn thủ công khi gia sư liên hệ, có đủ căn cứ đối chiếu.
- Khi giao dịch thất bại, bị huỷ hoặc hết hạn, gia sư được tạo QR mới. Khi gia sư bấm thanh toán, hệ thống khóa khoản phí và tìm giao dịch `PENDING` mới nhất của cùng khoản phí: nếu còn hạn thì trả lại đúng QR hiện có; nếu hết hạn thì chuyển giao dịch cũ sang `EXPIRED`, ghi event rồi tạo đúng một QR mới. Không tạo song song nhiều giao dịch `PENDING` còn hiệu lực cho cùng khoản phí và không tạo QR cho khoản phí đã thanh toán.
- Khi thanh toán thành công chỉ cập nhật khoản phí đã đóng; không tự động mở khoá hoặc kích hoạt nghiệp vụ khác.

### 1.2. Không nằm trong phiên bản đầu

- Hoàn tiền tự động; chỉ lưu nhận diện giao dịch hoàn tiền và chuyển xử lý admin theo quy trình trung tâm.
- Tính phí giao dịch, chia sẻ doanh thu hoặc đối soát ngân hàng tự động.
- Hỗ trợ cổng hoặc phương thức thanh toán ngoài PayOS QR.
- Tự động tìm kiếm và tự động gắn giao dịch mồ côi.

## 2. Thiết kế dữ liệu

### 2.1. `payments` — khoản nghĩa vụ thanh toán

Giữ nguyên bảng, bổ sung/điều chỉnh tối thiểu:

- `status`: thay bằng máy trạng thái khoản phí mới (mục 3.2); dữ liệu phát triển hiện tại có thể xoá khi migrate làm mới, không cần ánh xạ tương thích trạng thái cũ.
- `payment_method`: ghi nhận `PAYOS_QR` cho luồng mới.
- `paid_at`: thời điểm hệ thống xác nhận thanh toán thành công.
- `paid_transaction_id`: mã giao dịch nội bộ/PayOS đã được dùng để đóng khoản phí; tạo ràng buộc duy nhất khi khác `NULL`.
- `updated_at`: tiếp tục là thời điểm thay đổi gần nhất.
- Xoá các cột minh chứng cũ: `proof_url`, `uploaded_by`, `uploaded_at`, `reviewed_by`, `reviewed_at`, `received_amount`, `reject_reason`. Luồng mới không dùng minh chứng làm điều kiện xác nhận.

### 2.2. `payment_transactions` — giao dịch PayOS

Mỗi lần tạo QR hoặc nhận được thông báo PayOS được lưu thành một bản ghi giao dịch có khả năng cập nhật idempotent:

- Định danh nội bộ và `payment_id` nullable (nullable để chứa giao dịch mồ côi).
- `provider` = `PAYOS` và mã đơn hàng/mã giao dịch PayOS duy nhất.
- Số tiền yêu cầu, số tiền thực nhận, mã tài khoản/nội dung chuyển khoản và dữ liệu định danh người trả tiền nếu PayOS cung cấp.
- `status`: `PENDING`, `PAID`, `FAILED`, `CANCELLED`, `EXPIRED`, `ORPHAN`, `ANOMALY`, `REFUNDED`.
- Thời điểm tạo, nhận thông báo, thanh toán, huỷ/hết hạn và cập nhật cuối.
- Payload QR đã tạo: `qr_code`, `checkout_url`, `expires_at` (bổ sung migration `V35`) để hệ thống trả lại đúng mã đang chờ khi gia sư mở lại thao tác thanh toán.
- Payload webhook thô đã chuẩn hoá để audit/debug, không dùng làm nguồn tin cậy duy nhất khi đọc nghiệp vụ.
- Cờ/ghi chú bất thường và thông tin admin gắn thủ công (nếu có).

Ràng buộc/index:

- Unique theo `(provider, provider_order_code)` để webhook lặp không tạo bản ghi mới.
- Index theo `status`, `payment_id`, `created_at`, `paid_at`.
- Không đặt unique trên `payment_id` vì một khoản phí có thể có nhiều lần thử thanh toán; chỉ một giao dịch hợp lệ được phép đóng khoản phí ở tầng transaction/khóa DB.

### 2.3. `payment_transaction_events` — lịch sử trạng thái

Lưu bất biến từng lần nhận hoặc xử lý sự kiện:

- `transaction_id`, trạng thái trước/sau, loại sự kiện (`QR_CREATED`, `WEBHOOK_RECEIVED`, `STATUS_CHANGED`, `MANUAL_LINKED`, `ANOMALY_DETECTED`, ...).
- Mã sự kiện/idempotency key từ PayOS nếu có.
- Payload đã chuẩn hoá, thời điểm nhận, actor hệ thống hoặc admin.

Unique theo `(transaction_id, provider_event_id)` khi PayOS cung cấp mã sự kiện; nếu không thì dùng khóa idempotency do backend tạo từ loại sự kiện + mã giao dịch + trạng thái + thời điểm hợp lý.

### 2.4. Bản đồ đọc/ghi DB bắt buộc theo thao tác

| Thao tác | Bảng đọc | Bảng ghi | Khóa/nguyên tử |
|---|---|---|---|
| Hiển thị khoản phí gia sư | `payments`, dữ liệu lớp hiện có | — | Kiểm tra quyền sở hữu gia sư |
| Bấm thanh toán / lấy QR | `payments`, `payment_transactions` | `payment_transactions`, `payment_transaction_events` khi hết hạn hoặc tạo mới | Khóa `payments`; `PENDING` còn hạn thì trả lại QR hiện có, không tạo transaction; `PENDING` hết hạn chuyển `EXPIRED` trước khi tạo mới |
| Nhận webhook PayOS | `payment_transactions`, `payments` | `payment_transactions`, `payment_transaction_events`, `payments` | Unique provider order; transaction DB; khóa dòng `payments` trước khi đóng khoản phí |
| Tạo QR mới sau hết hạn | `payments`, giao dịch PENDING gần nhất | `payment_transactions`, `payment_transaction_events` | Chỉ tạo sau khi PENDING cũ đã `EXPIRED`; chống tạo đồng thời |
| Danh sách giao dịch mồ côi | `payment_transactions` | — | Chỉ hiển thị giao dịch đã thanh toán nhưng chưa liên kết |
| Admin gắn giao dịch mồ côi | `payment_transactions`, `payments` | `payment_transactions`, `payment_transaction_events`, `payments`, `audit_logs` | Khóa cả giao dịch và khoản phí; kiểm tra lại số tiền/trạng thái trước khi commit |
| Xem lịch sử | `payment_transactions`, `payment_transaction_events` | — | Phân trang theo thời gian, không sửa event cũ |

> Chi tiết tên cột, kiểu dữ liệu, migration version và mapping JPA được chốt khi viết bước migration và code.

## 3. Migration và máy trạng thái

### 3.1. Migration Flyway

Tạo migration mới, không sửa migration đã chạy:

- Xoá các bản ghi `payments` phát triển hiện tại theo quyết định nghiệp vụ; cách xoá cụ thể phải bảo đảm không vi phạm khóa ngoại của lớp và audit.
- Xoá các cột minh chứng khỏi `payments` (mục 2.1).
- Điều chỉnh `payments.status` về các trạng thái mới: `UNPAID`, `PENDING`, `PAID`, `FAILED`, `CANCELLED`, `EXPIRED`; thêm `paid_at`, `paid_transaction_id`.
- Điều chỉnh `payment_method` chỉ còn `PAYOS_QR` cho luồng mới.
- Tạo `payment_transactions` và `payment_transaction_events` theo mục 2, thêm khóa ngoại/index/unique constraint.
- Cập nhật ERD và seed dữ liệu mẫu nếu các file này có dữ liệu payment.

### 3.2. Máy trạng thái khoản phí

- `UNPAID -> PENDING` khi tạo thành công QR PayOS.
- `PENDING -> PAID` chỉ khi webhook hợp lệ, giao dịch thành công, liên kết đúng khoản phí và đủ tiền (5 điều kiện mục 1.1).
- `PENDING -> FAILED` khi PayOS báo thất bại.
- `PENDING -> CANCELLED` khi PayOS báo huỷ hoặc có thao tác huỷ hợp lệ.
- `PENDING -> EXPIRED` khi PayOS hết hạn hoặc khi gia sư bấm thanh toán nhưng hệ thống phát hiện `expiresAt` đã qua; event hết hạn phải được lưu trước khi tạo giao dịch mới.
- `UNPAID`, `FAILED`, `CANCELLED`, `EXPIRED -> PENDING` khi tạo QR mới; việc bấm lại khi `PENDING` còn hạn chỉ trả lại giao dịch hiện có, không tạo chuyển trạng thái mới.
- `PAID` là trạng thái kết thúc; không cho tạo QR mới hoặc ghi đè bằng giao dịch khác.
- Giao dịch PayOS thành công nhưng không liên kết được khoản phí không làm thay đổi `payments`; chỉ đặt giao dịch `ORPHAN`/`ANOMALY` để admin xử lý.

### 3.3. Máy trạng thái giao dịch

- `PENDING -> PAID`, `FAILED`, `CANCELLED`, `EXPIRED` theo thông báo PayOS.
- `PAID -> ORPHAN` nếu giao dịch thành công nhưng không tìm thấy khoản phí phù hợp.
- `PAID -> ANOMALY` nếu sai số tiền, trùng khoản đã đóng hoặc vi phạm điều kiện xác nhận.
- `PAID -> REFUNDED` chỉ khi nhận diện được hoàn tiền; không tự động đóng/mở khoản phí khác.
- Không cho chuyển ngược trạng thái và không xoá event lịch sử.

## 4. Ghi chú tương thích mã nguồn hiện tại

- Module hiện tại có bảng/entity `payments` và máy trạng thái cũ gồm `NEW`, `NOT_SUBMITTED`, `SUBMITTED`, `APPROVED`, `RESUBMIT_REQUIRED`, `CANCELLED`; thay bằng máy trạng thái ở mục 3.
- Dữ liệu phát triển hiện tại có thể xoá; không cần ánh xạ tương thích trạng thái minh chứng cũ.
- Các API nộp minh chứng, thu hộ minh chứng, duyệt minh chứng và yêu cầu nộp lại bị loại bỏ khỏi controller, service, DTO, test và tài liệu API; không giữ chế độ tương thích chỉ đọc sau khi bật PayOS.

## 5. Quyết định đã chốt

- Giữ mô hình tách hai bảng: `payment_transactions` chứa trạng thái hiện tại của từng giao dịch, `payment_transaction_events` chứa lịch sử bất biến để truy vết và đối soát — tránh mất lịch sử khi giao dịch được cập nhật nhiều lần và bảo đảm xử lý webhook lặp theo idempotency (người dùng, 14/06/2026).
- Xoá hoàn toàn các cột minh chứng cũ khỏi `payments`; không giữ tương thích dữ liệu lịch sử vì dữ liệu phát triển có thể xoá (người dùng).
- Loại bỏ hoàn toàn API minh chứng cũ sau migration; không giữ ở chế độ tương thích chỉ đọc (người dùng).
- PayOS không được giả định có sandbox/live là hai môi trường kỹ thuật tách biệt. Local/dev và staging dùng một tài khoản PayOS thử nghiệm riêng (nếu được cấp), production dùng tài khoản PayOS riêng; không dùng chung credentials giữa các môi trường. Việc kiểm thử phải dùng khoản tiền và dữ liệu kiểm thử được nhóm chấp thuận, không gọi là sandbox.
- Secret PayOS chỉ được đọc ở backend qua biến môi trường hoặc cơ chế secret của môi trường triển khai; thiếu secret bắt buộc làm backend từ chối khởi động hoặc vô hiệu hoá rõ ràng tính năng thanh toán, không tự động dùng giá trị mặc định.
- Webhook production bắt buộc dùng HTTPS, trỏ tới đúng backend production và được xác thực bằng cơ chế chữ ký/checksum theo tài liệu PayOS; không xem IP whitelist là cơ chế xác thực duy nhất. Webhook không hợp lệ phải bị từ chối và ghi log an toàn, không ghi secret hoặc toàn bộ payload nhạy cảm.
- Việc chuyển từ tài khoản kiểm thử sang tài khoản production là thao tác triển khai có kiểm soát: kiểm tra credentials, URL webhook, số tiền, mã giao dịch, idempotency và khả năng đối soát trước khi bật; không tự động chuyển tài khoản dựa trên biến phía frontend. Sau khi chuyển phải kiểm thử một giao dịch giá trị nhỏ và xác nhận webhook, trạng thái giao dịch cùng đối soát.

## 6. Thiết kế backend và hợp đồng API

### 6.1. API cho gia sư

- `GET /api/tutor/payments`: trả danh sách khoản phí thuộc gia sư đang đăng nhập, có phân trang và lọc theo trạng thái.
- `POST /api/tutor/payments/{paymentId}/payos-qr`: mở hoặc tạo QR PayOS cho khoản phí đủ điều kiện; backend tự xác định gia sư từ phiên đăng nhập, không nhận `tutorId` từ client. Nếu có `PENDING` còn hạn thì trả lại QR hiện có; nếu hết hạn thì đánh dấu `EXPIRED` và tạo QR mới.
- `GET /api/tutor/payments/{paymentId}/transactions`: xem các lần tạo QR và trạng thái giao dịch của chính khoản phí đó.
- Response tạo QR chỉ trả dữ liệu cần hiển thị như mã giao dịch, số tiền, thời hạn, chuỗi QR hoặc URL QR; không trả secret PayOS, access token hay payload webhook thô.

### 6.2. API webhook và admin/kế toán

- `POST /api/webhooks/payos`: endpoint nhận thông báo PayOS; không yêu cầu phiên đăng nhập người dùng nhưng bắt buộc xác thực checksum/chữ ký theo tài liệu PayOS, kiểm tra schema, mã giao dịch, số tiền và trạng thái trước khi xử lý.
- Webhook phải xử lý lặp an toàn: cùng một thông báo không tạo event hoặc cập nhật nghiệp vụ trùng lần; phản hồi HTTP phù hợp để PayOS không retry vô hạn đối với payload không hợp lệ.
- `GET /api/admin/payment-transactions/anomalies`: admin/kế toán xem giao dịch `ORPHAN` và `ANOMALY`, có phân trang và bộ lọc.
- `POST /api/admin/payment-transactions/{transactionId}/link`: admin/kế toán yêu cầu gắn giao dịch vào khoản phí sau khi backend khóa giao dịch và khoản phí, kiểm tra lại toàn bộ điều kiện, rồi ghi audit log.
- Endpoint admin bắt buộc kiểm tra quyền; không cho phép sửa trực tiếp trạng thái hoặc xoá giao dịch/event.

### 6.3. Mã lỗi tối thiểu

- `PAYMENT_NOT_FOUND`, `PAYMENT_FORBIDDEN`: không tồn tại hoặc không thuộc gia sư đang đăng nhập.
- `PAYMENT_ALREADY_PAID`: khoản phí đã đóng; endpoint QR không trả lỗi `PAYMENT_PENDING` chỉ vì đang có giao dịch chờ, mà tái sử dụng giao dịch còn hạn hoặc hết hạn rồi tạo mới.
- `PAYOS_CREATE_FAILED`: PayOS không tạo được QR.
- `INVALID_WEBHOOK`, `WEBHOOK_AMOUNT_MISMATCH`, `TRANSACTION_ALREADY_PROCESSED`: webhook không hợp lệ, sai tiền hoặc đã được xử lý.
- `TRANSACTION_NOT_LINKABLE`, `INSUFFICIENT_PERMISSION`: giao dịch không đủ điều kiện gắn hoặc người dùng không có quyền.

### 6.4. Bảo mật và quan sát

- Không tin dữ liệu định danh khoản phí, gia sư hoặc số tiền do frontend gửi; backend đọc lại dữ liệu từ DB và tính toán số tiền phải trả.
- Xác minh checksum/chữ ký trước khi ghi nhận webhook là sự kiện nghiệp vụ; giới hạn kích thước request và chống replay bằng idempotency/event key.
- Log request theo mã tương quan và mã giao dịch đã che một phần; không log checksum key, access token hoặc toàn bộ payload nhạy cảm.
- Không cho phép CORS từ webhook; endpoint webhook không được exposed qua route frontend và chỉ chấp nhận phương thức `POST`.

## 7. Thiết kế frontend

### 7.1. Màn hình gia sư

- Route nằm trong AppShell khu vực gia sư; ngôn ngữ giao diện tiếng Việt 100%, dùng token và component chuẩn trong `frontend/AGENTS.md` (Button, Badge, StatCard, `lucide-react`), hỗ trợ đủ Light/Dark Mode.
- Trang **Khoản phí**:
  - Hàng stat card trên cùng: số khoản phí chưa thanh toán, đang chờ (PENDING), đã đóng (PAID).
  - Danh sách khoản phí theo phân trang; mỗi dòng gồm tên lớp/học viên, số tiền, trạng thái (badge tone chuẩn: blue = UNPAID, amber = PENDING, emerald = PAID, rose = FAILED/CANCELLED/EXPIRED), thời hạn.
  - Nút **Thanh toán** hoạt động trên `UNPAID`, `FAILED`, `CANCELLED`, `EXPIRED` và `PENDING`; khi đang `PENDING`, hệ thống mở lại mã QR hiện có nếu còn hạn, chỉ đánh dấu `EXPIRED` và tạo mã mới nếu mã đã hết hạn.
- Modal/thẻ **QR PayOS** khi tạo thành công: hiển thị mã giao dịch, số tiền, thời hạn, ảnh/URL QR (link mở PayOS) và trạng thái "chờ thanh toán". Trạng thái PENDING được cập nhật theo thời gian bằng API tra trạng thái hoặc reload khi quay lại trang; không tự động coi là đã trả nếu chưa có dữ liệu backend.
- Khi gọi API tạo QR thất bại: thông báo lỗi tiếng Việt theo mã lỗi mục 6.3; giữ nút có thể thử lại với `FAILED`/`CANCELLED`/`EXPIRED`.

### 7.2. Màn hình admin/kế toán

- Route admin mới: **Giao dịch thanh toán** (hoặc mục con của module kế toán hiện có), chỉ hiển thị với vai trò admin/kế toán.
- Trang **Trạng thái tổng quan**: stat card số giao dịch `ORPHAN`, `ANOMALY`, `PAID` chưa đối soát.
- Trang **Giao dịch bất thường**:
  - Bảng liệt kê giao dịch `ORPHAN`/`ANOMALY`: mã giao dịch (font mono), số tiền, thời gian nhận, trạng thái, ghi chú bất thường.
  - Nút **Xem chi tiết**: timeline sự kiện từ `payment_transaction_events` (bất biến), payload chuẩn hoá đã che thông tin nhạy cảm.
  - Nút **Gắn vào khoản phí** (chỉ admin/kế toán): chọn khoản phí từ danh sách tìm kiếm; xác nhận lại số tiền; backend kiểm tra điều kiện và ghi audit log; kết quả hiện badge mới và cập nhật timeline.
  - Không có nút sửa/xoá trực tiếp trạng thái giao dịch.
- Layout dùng chuẩn container AppShell, grid bất đối xứng (nội dung chính + panel chi tiết), bo góc `rounded-xl`/`rounded-2xl`, icon chỉ từ `lucide-react`.

### 7.3. Frontend API lib

- Thêm hàm gọi các endpoint mục 6 vào thư mục service hiện có của module payment; không tự tạo axios client riêng.
- Ánh xạ mã lỗi sang thông báo tiếng Việt tập trung một chỗ; không hardcode message trong component.

## 8. Kiểm thử

### 8.1. Unit/service (backend)

- Máy trạng thái khoản phí và giao dịch: mọi cạnh hợp lệ/bất hợp lệ của mục 3.
- Tạo QR: từ chối khi `PENDING` hoặc `PAID`; tạo event `QR_CREATED`; lỗi PayOS không đổi trạng thái khoản.
- Webhook: ký hợp lệ/chữ ký sai; payload sai tiền; webhook lặp (idempotent, không có event trùng); giao dịch mồ côi (không tìm được khoản); khoản đã đóng bởi giao dịch khác → `ANOMALY`.
- Admin gắn thủ công: đủ/sai số tiền, thiếu quyền, khóa đồng thời, audit log được ghi.

### 8.2. Frontend

- Test component trạng thái: render badge đúng tone theo status; nút tạo QR bị tắt ở `PENDING`/`PAID`.
- Test mapping mã lỗi sang thông báo tiếng Việt.
- Build `npm run build` pass; kiểm tra Light/Dark không có chữ đen trên nền tối.

### 8.3. E2E thủ công

1. Tạo khoản phí, gia sư tạo QR, thanh toán bằng tài khoản PayOS kiểm thử (giao dịch giá trị nhỏ theo mục 5).
2. Gửi webhook lặp 2 lần → chỉ 1 event nghiệp vụ.
3. Thanh toán sai tiền → `ANOMALY`, khoản phí không chuyển `PAID`.
4. Admin mở danh sách bất thường, xem timeline, gắn thủ công → khoản phí `PAID`, audit log đầy đủ.
5. Kiểm tra secret thiếu → backend không khởi động hoặc báo lỗi rõ; log không chứa secret.

## 9. Thứ tự triển khai

Mỗi bước phải hoàn thành kiểm tra cục bộ trước khi chuyển sang bước tiếp theo:

1. **Khảo sát mã nguồn và chốt mapping**: xác định entity/repository/service/controller payment hiện tại, route AppShell, component UI tái sử dụng và migration Flyway; ghi nhận mọi khác biệt so với thiết kế.
2. **Migration và entity**: tạo migration mới cho `payments`, `payment_transactions`, `payment_transaction_events`; cập nhật entity, enum, repository và index; chạy migration/test schema.
3. **Domain/service máy trạng thái**: cài đặt chuyển trạng thái, khóa DB và idempotency; viết unit test cho các cạnh hợp lệ/bất hợp lệ.
4. **Adapter PayOS**: tạo interface gateway và implementation gọi PayOS; cấu hình secret từ backend; test mock lỗi timeout, lỗi xác thực và phản hồi không hợp lệ.
5. **API gia sư + webhook**: triển khai tạo QR, tra cứu giao dịch, nhận webhook, xác thực checksum/chữ ký, chống replay và ghi event; chạy integration test với database cô lập.
6. **API admin/kế toán**: triển khai danh sách bất thường và gắn giao dịch thủ công; kiểm tra quyền, khóa đồng thời và audit log.
7. **Frontend gia sư**: triển khai route, danh sách khoản phí, modal QR, trạng thái loading/error/empty; kiểm tra responsive và hai theme.
8. **Frontend admin/kế toán**: triển khai bảng bất thường, chi tiết timeline, dialog gắn giao dịch và thông báo kết quả; kiểm tra quyền hiển thị.
9. **Tích hợp và kiểm thử tổng**: chạy backend test, frontend test/build, E2E thủ công, kiểm tra log/secret, Docker compose và rà soát tài liệu API.

## 10. Definition of Done

- Migration chạy được trên database sạch và database hiện tại theo đúng quy ước; không sửa migration đã chạy.
- Backend test bao phủ máy trạng thái, điều kiện đóng khoản phí, webhook hợp lệ/sai/lặp, giao dịch mồ côi/bất thường, phân quyền và khóa đồng thời.
- Frontend build thành công; giao diện tiếng Việt, responsive, hỗ trợ Light/Dark Mode, không dùng emoji và dùng component/icon chuẩn.
- Webhook production dùng HTTPS, secret không nằm trong Git/frontend/log, checksum/chữ ký được xác minh trước khi xử lý nghiệp vụ.
- Không có API minh chứng cũ hoặc đường chuyển trạng thái cũ còn hoạt động sau migration.
- E2E xác nhận được luồng tạo QR, thanh toán thành công, webhook lặp, sai số tiền, hết hạn/thất bại và gắn giao dịch bất thường.
- `docker compose up --build` chạy không crash; CI pass toàn bộ kiểm tra bắt buộc.
- Tài liệu API, ERD, biến môi trường, hướng dẫn vận hành và checklist chuyển tài khoản production được cập nhật.
- Sau khi hoàn thành plan, dừng để người dùng tự kiểm thử; chỉ commit sau khi người dùng xác nhận duyệt.

## 11. Câu hỏi cần phản hồi ở bước này

1. Cho phép tạo `plan.md` checklist triển khai thực tế dựa trên toàn bộ `design_plan.md` đã hoàn thiện không?

> Chỉ tạo `plan.md` sau khi người dùng xác nhận; sau đó mới bắt đầu code theo checklist.

## 12. Nhật ký phản hồi

- 14/06/2026: Người dùng chọn giữ nguyên mô hình tách `payment_transactions` và `payment_transaction_events`.
- Người dùng xác nhận loại bỏ hoàn toàn API minh chứng cũ và các cột minh chứng sau migration; không giữ chế độ tương thích chỉ đọc.
- Người dùng chốt không giả định PayOS có sandbox kỹ thuật riêng; dev/staging dùng tài khoản thử nghiệm riêng nếu được cấp, production dùng tài khoản riêng. Secret chỉ ở backend, webhook production dùng HTTPS và checksum/chữ ký PayOS, chuyển tài khoản theo checklist kiểm soát.
- Người dùng duyệt tiếp tục hoàn thiện thiết kế frontend, kiểm thử, thứ tự triển khai và DoD; chưa bắt đầu code.
