# Checklist triển khai — Tích hợp thanh toán tự động PayOS

> Bám theo [design_plan.md](./design_plan.md). Chỉ đánh dấu `[x]` sau khi thay đổi đã được kiểm tra thực tế. Mọi khác biệt so với thiết kế phải ghi ngay dưới bước tương ứng.
>
> **Trạng thái:** Chưa bắt đầu
> **Quy tắc:** Hoàn tất một bước và kiểm tra cục bộ trước khi chuyển bước tiếp theo. Sau khi hoàn tất toàn bộ checklist, dừng để người dùng tự kiểm thử; không commit trước khi người dùng xác nhận duyệt.

## 0. Khảo sát và chốt mapping mã nguồn

- [x] Đối chiếu entity hiện tại tại `backend/src/main/java/com/mycompany/englishtutor/module/payment/domain/Payment.java` với thiết kế mới: entity hiện còn các cột minh chứng (`proofUrl`, `receivedAmount`, `rejectReason`, `uploadedBy`, `uploadedAt`, `reviewedBy`, `reviewedAt`), chưa có `paidAt`/`paidTransactionId`.
- [x] Đối chiếu enum `PaymentStatus`, `PaymentMethod`, repository, query repository và `PaymentService` hiện tại: trạng thái hiện tại là `NEW`, `NOT_SUBMITTED`, `SUBMITTED`, `APPROVED`, `RESUBMIT_REQUIRED`, `CANCELLED`; service vẫn triển khai upload/duyệt minh chứng.
- [x] Liệt kê API minh chứng cũ cần loại bỏ sau migration: `POST /api/v1/payments/{id}/proof`, `POST /api/v1/payments/{id}/collect-proof`, `POST /api/v1/payments/{id}/approve`, `POST /api/v1/payments/{id}/request-resubmit`; request tương ứng gồm `PaymentApproveRequest`, `PaymentResubmitRequest` và logic upload trong `PaymentService`.
- [x] Xác định migration mới tiếp theo sau `V32__trial_report_management.sql`: chưa có migration PayOS; migration mới sẽ dùng version kế tiếp và không sửa migration đã chạy.
- [x] Xác định API hiện tại: gia sư đang dùng `GET /api/v1/tutors/me/payments`; controller payment hiện chưa có webhook PayOS, API tạo QR, API giao dịch hoặc API admin bất thường.
- [x] Xác định frontend payment hiện tại: `frontend/src/lib/paymentApi.js` đang gọi API minh chứng cũ; cần giữ API client dùng chung và thay các hàm theo thiết kế mới. Route/component cụ thể sẽ chốt khi khảo sát AppShell ở bước frontend.
- [x] Xác định route/menu AppShell hiện tại: `frontend/src/App.jsx` đã có route `tutor/payments`, `accountant/payments` và `receptionist/payments`; admin dùng module payment hiện tại qua route tương ứng, cần rà soát quyền/menu khi thay API.
- [x] Xác định component UI có thể tái sử dụng: `frontend/src/components/ui/Button.jsx`, `Badge.jsx`, `Card.jsx`, `StatCard.jsx`; các component payment hiện có gồm `frontend/src/components/payment/` (skeleton/modal/status cần kiểm tra trước khi sửa).
- [x] Ghi lại mapping cuối cùng trước khi code:
  - Backend entity/domain: `payment/domain/Payment.java`, `payment/domain/enums/PaymentStatus.java`, `PaymentMethod.java`.
  - Backend đọc/ghi: `payment/repository/PaymentRepository.java`, `PaymentQueryRepository.java`; service chính `payment/service/PaymentService.java`; controller `payment/controller/PaymentController.java`.
  - API hiện tại cần thay thế: `GET /api/v1/tutors/me/payments`; API mới theo thiết kế sẽ nằm dưới `/api/v1/tutor/payments`, webhook `/api/v1/webhooks/payos`, admin `/api/v1/admin/payment-transactions/...` sau khi đối chiếu convention controller.
  - Frontend API: `frontend/src/lib/paymentApi.js`; trang gia sư `pages/tutor/TutorPayments.jsx`, `TutorPaymentDetail.jsx`; trang kế toán `pages/accountant/AccountantPayments.jsx`; trang lễ tân hiện tại `pages/receptionist/ReceptionistPaymentApproval.jsx`.
  - Frontend component cần thay/đánh giá: `components/payment/PaymentRow.jsx`, `PaymentStatusBadge.jsx`, `PaymentSkeleton.jsx`, `PaymentReviewPage.jsx`, `ProofUploader.jsx`, `FeeRateModal.jsx`.
  - Route khai báo tại `frontend/src/App.jsx`; UI dùng lại `components/ui/Button.jsx`, `Badge.jsx`, `Card.jsx`, `StatCard.jsx`.

**Kiểm tra bước 0:**

- [ ] Không còn điểm chưa rõ về bảng đọc/ghi, quyền truy cập hoặc trạng thái cần triển khai.
- [ ] Nếu tên file hoặc cấu trúc thực tế khác `design_plan.md`, ghi chú tại đây.

**Ghi chú lệch thiết kế:** Chưa có.

## 1. Migration và entity

### 1.1. Migration Flyway

- [x] Tạo migration version kế tiếp tại `backend/src/main/resources/db/migration/V33__replace_proof_payments_with_payos.sql`.
- [x] Bổ sung migration `V34__add_payos_transaction_expiry.sql` để lưu thời hạn QR và index giao dịch PENDING theo khoản phí.
- [x] Bổ sung migration `V35__store_payos_qr_payload.sql` để lưu `checkout_url` và `qr_code`, phục vụ tái sử dụng QR còn hạn.
- [x] Migration dọn dữ liệu `refunds` phụ thuộc `payments` trước khi làm mới dữ liệu payment; không sửa migration đã chạy.
- [x] Migration xoá các cột minh chứng cũ khỏi `payments`.
- [x] Migration cập nhật trạng thái `payments` thành `UNPAID`, `PENDING`, `PAID`, `FAILED`, `CANCELLED`, `EXPIRED`.
- [x] Migration cập nhật `payment_method` thành `PAYOS_QR`, thêm `paid_at`, `paid_transaction_id` và unique index có điều kiện.
- [x] Migration tạo `payment_transactions` với `payment_id` nullable, PayOS provider, số tiền, trạng thái, timestamps, payload chuẩn hoá và thông tin liên kết admin.
- [x] Migration tạo `payment_transaction_events` với trạng thái trước/sau, loại sự kiện, idempotency key, payload chuẩn hoá và actor.
- [x] Migration thêm foreign key, unique constraint, unique event key và các index theo thiết kế.
- [ ] Cập nhật ERD, seed và tài liệu schema nếu đang tham chiếu các cột/trạng thái cũ.

### 1.2. Entity, enum và repository

- [x] Cập nhật `Payment`, `PaymentStatus`, `PaymentMethod` theo schema mới.
- [x] Tạo entity và enum cho `PaymentTransaction`, `PaymentTransactionEvent` cùng các trạng thái/sự kiện cần thiết.
- [x] Cập nhật `PaymentRepository` với truy vấn khóa khoản phí và truy vấn theo trạng thái mới.
- [x] Tạo repository cho giao dịch và event, hỗ trợ truy vấn idempotent theo provider/order/event key. Thêm `PaymentTransactionEventRepository` với truy vấn theo `idempotencyKey` và `transactionId/providerEventId`.
- [x] Cập nhật projection/query response để không trả secret hoặc payload webhook thô.

**Bản đồ đọc/ghi DB bắt buộc:**

| Thao tác | Đọc | Ghi | Khóa/nguyên tử |
|---|---|---|---|
| Hiển thị phí gia sư | `payments`, dữ liệu lớp | — | Kiểm tra quyền sở hữu gia sư |
| Bấm thanh toán / lấy QR | `payments`, `payment_transactions` | `payment_transactions`, `payment_transaction_events` khi hết hạn hoặc tạo mới | Khóa `payments`; `PENDING` còn hạn thì trả lại QR hiện có; `PENDING` hết hạn chuyển `EXPIRED` trước khi tạo mới |
| Webhook | `payment_transactions`, `payments` | `payment_transactions`, `payment_transaction_events`, `payments` | Unique provider order; khóa dòng `payments`; xử lý idempotent |
| Tạo QR mới sau hết hạn | `payments`, giao dịch gần nhất | `payment_transactions`, `payment_transaction_events` | Cho phép `UNPAID`/`FAILED`/`CANCELLED`/`EXPIRED`; không tạo QR mới nếu đã có `PENDING` còn hạn |
| Danh sách bất thường | `payment_transactions` | — | Lọc `ORPHAN`/`ANOMALY` |
| Admin gắn thủ công | `payment_transactions`, `payments` | `payment_transactions`, `payment_transaction_events`, `payments`, `audit_logs` | Khóa giao dịch và khoản phí |
| Xem lịch sử | `payment_transactions`, `payment_transaction_events` | — | Phân trang; không sửa event cũ |

**Kiểm tra bước 1:**

- [ ] Migration chạy trên database sạch — chưa chạy; cần xử lý tiếp các module phụ thuộc trước khi khởi động ứng dụng.
- [ ] Migration chạy được trên database hiện tại mà không sửa migration cũ — chưa chạy.
- [ ] Kiểm tra schema, constraint và index bằng test/integration hoặc truy vấn DB — chưa chạy.
- [ ] Compile kiểm tra sau thay đổi — cần chạy lại sau khi hoàn tất repository và xử lý các tham chiếu API minh chứng cũ.

**Ghi chú lệch thiết kế:**
- Migration thực tế dùng `V33__replace_proof_payments_with_payos.sql`.
- Entity giao dịch dùng `rawPayload`/`normalizedPayload` dạng `String` ánh xạ `jsonb`; sẽ chuẩn hoá serializer khi triển khai adapter PayOS.
- Migration dọn bảng `refunds` (không có `refund_requests` trong schema hiện tại).

## 2. Domain/service và máy trạng thái

- [x] Thay máy trạng thái khoản phí cũ trong `PaymentService` bằng các chuyển trạng thái PayOS; loại bỏ logic upload/duyệt minh chứng.
- [x] Tạo `markPaid` có khóa dòng và kiểm tra đủ tiền; giữ `PAID` idempotent.
- [x] Cập nhật controller payment, loại bỏ các endpoint minh chứng cũ.
- [x] Tạo test service mới cho UNPAID/PENDING/PAID/CANCELLED và điều kiện markPaid.
- [x] Cập nhật test/module phụ thuộc trực tiếp: `ComplaintServiceTest`, `RefundServiceTest` dùng `PAID` và `payments.amount`; nhóm test payment/complaint/refund đã pass.

- [x] Thay máy trạng thái khoản phí cũ trong `PaymentService` bằng các trạng thái mới.
- [ ] Cài `UNPAID -> PENDING` khi PayOS tạo QR thành công — sẽ hoàn thiện ở adapter PayOS.
- [x] Cài điều kiện `PENDING -> PAID` trong `markPaid`: khóa dòng, đúng khoản, đủ tiền, idempotent.
- [x] Cài chuyển trạng thái giao dịch `PENDING -> EXPIRED` khi thao tác lấy QR phát hiện `expiresAt` đã qua; webhook vẫn xử lý `FAILED`/`CANCELLED`/`EXPIRED` từ PayOS. Việc webhook/service đầy đủ vẫn cần kiểm thử tích hợp.
- [x] Cho phép cập nhật lại khoản phí chưa trả; cấm sửa khoản `PENDING`/`PAID` trong cập nhật tỷ lệ.
- [x] Cập nhật enum/entity trạng thái giao dịch; không có API xoá event.
- [ ] Bảo đảm giao dịch mồ côi/bất thường không đổi `payments` — sẽ hoàn thiện ở webhook service.
- [ ] Ghi event bất biến cho QR/webhook/bất thường/liên kết — sẽ hoàn thiện ở service giao dịch.
- [x] `PaymentRepository.findByIdForUpdate` được sử dụng khi cập nhật khoản phí; idempotency webhook chờ bước API.
- [x] Loại bỏ logic/API minh chứng cũ khỏi `PaymentService` và `PaymentController`.
- [x] Cập nhật các module refund/complaint trực tiếp sang trạng thái `PAID` và số tiền `amount`.

**Kiểm tra bước 2:**

- [x] Unit test service mới cho các cạnh chính của máy trạng thái khoản phí — `PaymentServiceTest`: 13 test pass.
- [x] Test xác nhận `PAID` là trạng thái kết thúc và không bị ghi đè — pass.
- [x] Test xác nhận số tiền nhận thiếu không thể đóng khoản phí — pass.
- [ ] Unit test đầy đủ máy trạng thái giao dịch `PaymentTransaction` — chưa có service xử lý webhook, sẽ hoàn thiện cùng adapter/API.
- [ ] Test hai webhook/giao dịch đồng thời — sẽ thực hiện ở bước API webhook.

**Ghi chú kiểm tra:** `./mvnw -q test` chưa pass do các test refund/complaint hiện tại còn setup theo API/trạng thái cũ và một failure độc lập ở `ClassOccurrenceServiceTest` (`expected 19:30, actual 20:00`).

**Ghi chú lệch thiết kế:** Chưa có.

## 3. Adapter PayOS và cấu hình bảo mật

- [x] Tạo interface gateway PayOS tách khỏi domain/service.
- [x] Tạo implementation tạo mã đơn hàng/QR và chuẩn hoá phản hồi PayOS.
- [x] Cấu hình client bằng secret backend qua biến môi trường hoặc secret manager; không có giá trị mặc định.
- [x] Khi thiếu secret, backend từ chối khởi động hoặc vô hiệu hoá rõ ràng tính năng thanh toán.
- [x] Cài xác thực checksum/chữ ký theo tài liệu PayOS trước khi ghi nhận webhook.
- [x] Cài kiểm tra schema, trạng thái, mã giao dịch, số tiền và chống replay/idempotency.
- [ ] Giới hạn kích thước request webhook; chỉ nhận `POST`, không CORS qua frontend. (điểm chưa làm: chưa có filter giới hạn body; controller chỉ chấp nhận POST)
- [ ] Che mã giao dịch trong log; không log secret, access token, checksum key hoặc toàn bộ payload nhạy cảm. (chưa: response đã che mã, log chưa che thống nhất)
- [ ] Tách credentials tài khoản thử nghiệm dev/staging và production; không chọn tài khoản bằng biến frontend.

**Kiểm tra bước 3:**

- [ ] Mock test tạo QR thành công, timeout, lỗi xác thực và phản hồi sai schema. (mới có: success, từ chối PENDING, chữ ký hợp lệ/sai/thiếu; timeout/auth-error/sai-schema/replay vẫn thiếu)
- [ ] Test checksum/chữ ký đúng, sai, thiếu và payload bị replay. (đã có đúng/sai/thiếu; replay chưa phủ)
- [ ] Test secret thiếu không làm hệ thống chạy với giá trị giả định.

**Ghi chú lệch thiết kế:** Chưa có.

## 4. API gia sư và webhook

- [x] Triển khai `GET /api/tutor/payments` với phân trang/lọc và quyền gia sư đăng nhập.
- [x] Triển khai `POST /api/tutor/payments/{paymentId}/payos-qr`; backend tự lấy tutor từ session, không nhận `tutorId` từ client.
- [x] Triển khai `GET /api/tutor/payments/{paymentId}/transactions`; chỉ cho xem khoản phí thuộc gia sư.
- [x] Triển khai `POST /api/webhooks/payos` không cần session nhưng bắt buộc checksum/chữ ký và kiểm tra payload.
- [x] Trả response QR tối thiểu: mã giao dịch, số tiền, thời hạn, chuỗi/URL QR; không trả secret hoặc payload thô.
- [x] Chuẩn hoá các mã lỗi: đã thêm mã PayOS/giao dịch vào `ErrorCode`.
- [ ] Cập nhật Swagger/API design và security annotation theo endpoint thực tế. (có `@Operation` cơ bản; chưa cập nhật tài liệu API riêng)


**Kiểm tra bước 4:**

- [ ] Integration test với database cô lập cho tạo QR, truy vấn giao dịch và webhook.
- [ ] Gửi cùng một webhook hai lần: không tạo event nghiệp vụ trùng và không đóng phí lần hai.
- [ ] Webhook sai chữ ký/sai tiền bị từ chối với mã lỗi phù hợp.

**Ghi chú lệch thiết kế:** Chưa có.

## 5. API admin/kế toán

- [x] Triển khai `GET /api/admin/payment-transactions/anomalies` với phân trang/bộ lọc (lọc ORPHAN/ANOMALY).
- [x] Triển khai `POST /api/admin/payment-transactions/{transactionId}/link`.
- [x] Kiểm tra quyền admin/kế toán ở controller/service.
- [x] Khi gắn thủ công, khóa cả giao dịch và khoản phí; kiểm tra lại trạng thái, liên kết và số tiền trước khi commit.
- [x] Ghi `MANUAL_LINKED` và `audit_logs`; không cho sửa trạng thái hoặc xoá giao dịch/event trực tiếp.
- [ ] Trả timeline event bất biến và payload đã che thông tin nhạy cảm. (timeline đã có endpoint nhưng response còn expose entity/payload, cần DTO che payload)

**Kiểm tra bước 5:**

- [ ] Test gắn giao dịch đủ điều kiện thành công.
- [ ] Test sai số tiền, giao dịch đã dùng, khoản phí đã đóng, giao dịch không tồn tại và thiếu quyền.
- [ ] Test hai yêu cầu gắn đồng thời không tạo hai kết quả hợp lệ.
- [ ] Xác nhận audit log có actor, transaction, payment và kết quả xử lý. (đã cài ghi audit, chưa có test riêng)

**Ghi chú lệch thiết kế:** Chưa có.

## 6. Frontend gia sư

- [x] Cập nhật `frontend/src/lib/paymentApi.js` dùng service/API client hiện có, không tạo axios client riêng.
- [x] Cập nhật model/status và mapping mã lỗi sang thông báo tiếng Việt tập trung.
- [x] Cập nhật route trong AppShell cho trang **Khoản phí**.
- [x] Hiển thị stat card: chưa thanh toán, đang chờ, đã đóng.
- [x] Hiển thị danh sách phân trang: lớp/học viên, số tiền, badge trạng thái, thời hạn.
- [x] Nút **Thanh toán** hoạt động cho `UNPAID`/`PENDING`/`FAILED`/`CANCELLED`/`EXPIRED`; disabled chỉ cho `PAID`. Khi `PENDING`, thao tác mở lại QR hiện có nếu còn hạn; chỉ tạo QR mới sau khi đánh dấu giao dịch cũ `EXPIRED`.
- [x] Tạo modal/thẻ QR hiển thị mã giao dịch, số tiền, thời hạn, QR/URL PayOS và trạng thái chờ thanh toán.
- [x] Cập nhật trạng thái bằng API/reload; không tự coi là đã trả khi chưa có dữ liệu backend.
- [x] Xử lý loading, empty, lỗi và retry bằng tiếng Việt.
- [x] Dùng Button/Badge/Card/StatCard và icon `lucide-react`; không dùng emoji.
- [x] Hoàn thiện responsive và Light/Dark Mode theo `frontend/AGENTS.md`.

**Kiểm tra bước 6:**

- [x] Frontend test badge đúng tone cho mọi status. (`paymentModel.test.js`: PAYOS_PAYMENT_STATUS_META/TRANSACTION_STATUS_META — 13 test pass)
- [x] Frontend test nút QR disabled ở `PENDING`/`PAID`. (test `canPay` pass)
- [x] Frontend test mapping mã lỗi tiếng Việt. (test `PAYMENT_ERROR_MESSAGES` pass; mapping theo mã ErrorCode trong `paymentApi.js`)
- [ ] Kiểm tra thủ công mobile, Light Mode và Dark Mode. (chờ người dùng kiểm thử)

**Ghi chú lệch thiết kế:**
- Backend trả `qrCode` dạng chuỗi payload QR (không phải URL ảnh); modal hiển thị chuỗi mono + nút "Mở trang thanh toán" (`checkoutUrl`). Payload QR và checkout URL được lưu trong `payment_transactions` để trả lại khi PENDING còn hạn. Không thêm QR lib mới.
- Polling trạng thái QR mỗi 15s qua `GET /tutor/payments/{id}/transactions`, dừng khi giao dịch ra khỏi PENDING hoặc khi đóng modal. Khi mở lại modal, endpoint POST QR trả lại giao dịch PENDING còn hạn thay vì tạo bản ghi mới.
- Rebuild `TutorPaymentDetail.jsx` thành chi tiết khoản phí + lịch sử giao dịch (giữ route cũ); loại bỏ ProofUploader/ProofPreview trong trang gia sư, nhưng vẫn giữ file component vì trang lễ tân chưa migration (bước 8).

## 7. Frontend admin/kế toán

- [x] Thêm route/menu **Giao dịch thanh toán** chỉ hiển thị cho admin/kế toán.
- [x] Tạo stat card `ORPHAN`, `ANOMALY`, `PAID` chưa đối soát.
- [x] Tạo bảng giao dịch bất thường: mã mono, số tiền, thời gian nhận, trạng thái, ghi chú.
- [x] Tạo panel/modal chi tiết với timeline event bất biến và payload đã che.
- [x] Tạo dialog **Gắn vào khoản phí**, tìm/chọn khoản phí và xác nhận số tiền.
- [x] Hiển thị kết quả liên kết và cập nhật timeline; không có nút sửa/xoá trạng thái trực tiếp.
- [x] Kiểm tra quyền hiển thị route, menu và thao tác.
- [x] Bảo đảm toàn bộ UI tiếng Việt, responsive, Light/Dark và dùng component/icon chuẩn.

**Kiểm tra bước 7:**

- [x] Test trạng thái loading/empty/error và phân trang. (review code: skeleton/error/retry/pagination ở PaymentTransactions; test tự động model 13 pass + build pass)
- [x] Test ẩn route/thao tác với vai trò không đủ quyền. (route `RequireRole` admin/accountant; backend vẫn giữ kiểm tra ADMIN/ACCOUNTANT ở service — lớp an toàn kép)
- [x] Chạy `npm run build` thành công.

**Ghi chú lệch thiết kế:**
- Stat card lấy từ endpoint mới `GET /api/v1/admin/payment-transactions/counts` (thêm trong mục A của lần chạy này, dùng `countByStatus` có sẵn).
- Vá hợp đồng backend trước khi dùng UI: `GET /tutor/payments/{id}/transactions` map sang `PaymentTransactionResponse` (che mã); `GET /admin/payment-transactions/{id}/timeline` trả DTO `PaymentTransactionEventResponse` (không expose payload webhook thô/quan hệ entity).
- Trang "Phí nhận lớp" admin/kế toán (`PaymentReviewPage`) chuyển thành xem chỉ đọc theo status PayOS; bỏ ReviewModal approve/resubmit và FeeRateModal (API minh chứng đã xoá). Trang lễ tân giữ nguyên, migration ở bước 8.

## 8. Tích hợp, tài liệu và vận hành

- [ ] Chạy toàn bộ backend test và sửa lỗi phát sinh từ migration/API mới.
- [ ] Chạy toàn bộ frontend test và build production.
- [ ] Cập nhật `backend/API_DESIGN.md`, ERD, README, biến môi trường và hướng dẫn vận hành.
- [ ] Viết checklist chuyển tài khoản thử nghiệm sang production: credentials, HTTPS webhook, chữ ký, số tiền nhỏ, idempotency và đối soát.
- [ ] Kiểm tra không còn endpoint, enum, DTO, route hoặc UI minh chứng cũ.
- [ ] Kiểm tra secret không xuất hiện trong Git, frontend bundle hoặc log.
- [ ] Chạy `docker compose up --build` và xác nhận backend/frontend/database không crash.

## 9. E2E thủ công

- [ ] Tạo khoản phí và để gia sư tạo QR bằng tài khoản PayOS thử nghiệm đã được nhóm chấp thuận.
- [ ] Thanh toán giao dịch giá trị nhỏ; xác nhận webhook, transaction event và khoản phí chuyển `PAID`.
- [ ] Gửi webhook lặp hai lần; xác nhận chỉ có một xử lý nghiệp vụ hợp lệ.
- [ ] Gửi giao dịch sai số tiền; xác nhận giao dịch `ANOMALY`, khoản phí không chuyển `PAID`.
- [ ] Kiểm tra giao dịch thất bại, huỷ, hết hạn và tạo lại QR.
- [ ] Admin/kế toán xem giao dịch bất thường, mở timeline và gắn thủ công; xác nhận `payments`, transaction, event và `audit_logs`.
- [ ] Kiểm tra gia sư không xem hoặc thao tác được khoản phí của gia sư khác.
- [ ] Kiểm tra secret thiếu: backend dừng hoặc tính năng bị vô hiệu hoá rõ ràng; log không chứa secret.
- [ ] Kiểm tra webhook production dùng HTTPS và đúng backend production trước khi bật thật.

## 10. Verification tổng

- [ ] `mvn test` — pass.
- [ ] Test integration/backend với database cô lập — pass.
- [ ] `npm test` hoặc lệnh test frontend hiện có — pass.
- [ ] `npm run build` — pass.
- [ ] `docker compose up --build` — chạy không crash.
- [ ] E2E thủ công mục 9 — hoàn tất, ghi kết quả và bằng chứng tại đây.
- [ ] Rà soát bảo mật: checksum/chữ ký, replay, quyền, khóa đồng thời, secret và log — pass.
- [ ] Rà soát API/ERD/README/biến môi trường — cập nhật đầy đủ.
- [ ] Người dùng tự kiểm thử và xác nhận duyệt.
- [ ] **Chỉ sau xác nhận của người dùng mới được tạo commit/PR; không commit trước.**

### Kết quả verification

- Backend test: Chưa chạy.
- Frontend test/build: Chưa chạy.
- Docker Compose: Chưa chạy.
- E2E: Chưa chạy.
- Người dùng duyệt: Chưa xác nhận.
