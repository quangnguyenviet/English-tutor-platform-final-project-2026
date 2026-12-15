# Kịch bản biểu đồ tuần tự — UC-T-03: Thanh toán phí nhận lớp qua QR PayOS

Mô tả chi tiết các bước xử lý phía sau của [UC-T-03: Thanh toán phí nhận lớp qua QR PayOS](../Usecase/UC-T-03_Thanh-toan-phi-nhan-lop-qua-QR-PayOS.md), theo cùng quy ước với `docs/sequence1,2,3/SEQUENCE_SCENARIOS.md`. Chỉ mô tả luồng chính.

**Quy ước:**

- Quyền sở hữu khoản phí (payer là Gia sư) được kiểm tra qua chuỗi `payments.class_id → classes.tutor_id`.
- `PayosGateway` là cổng gọi ra API thật của PayOS (triển khai `PayosHttpGateway`); mọi yêu cầu tạo thanh toán đều kèm chữ ký HMAC-SHA256 ký bằng checksum key cấu hình riêng cho trung tâm.
- Webhook PayOS gọi vào hệ thống là lời gọi một chiều, không đồng bộ với thao tác của Gia sư trên trình duyệt — vì vậy được mô tả ở một kịch bản (SD) riêng, kèm một kịch bản thứ ba cho vòng lặp Frontend tự làm mới trạng thái.
- Mỗi khoản phí tại một thời điểm chỉ có tối đa một giao dịch `PENDING` hiệu lực; ràng buộc này do `PaymentTransactionService` tự đảm bảo (hết hạn giao dịch cũ trước khi tạo giao dịch mới), không có ràng buộc riêng ở tầng Database.

## Gia sư mở mã QR thanh toán (SD1)

1. Gia sư mở màn hình **Phí nhận lớp**, chọn một khoản phí **Chưa thanh toán** rồi bấm **Mở mã QR thanh toán**.
2. Frontend mở hộp thoại **Thanh toán bằng QR PayOS** và ngay lập tức gửi yêu cầu tạo QR tới `PaymentController` (`POST /tutor/payments/{id}/payos-qr`).
3. `PaymentController` gọi phương thức `createQr()` của `PaymentTransactionService`.
4. `PaymentTransactionService` khóa dòng khoản phí (`SELECT ... FOR UPDATE`) và kiểm tra khoản phí thuộc đúng lớp của gia sư đang đăng nhập.
5. Database trả thông tin khoản phí và gia sư phụ trách lớp.
6. `PaymentTransactionService` kiểm tra trạng thái khoản phí (từ chối nếu đã `PAID` hoặc `CANCELLED`/chưa có số tiền), sau đó tìm giao dịch `PENDING` gần nhất của khoản phí này.
7. Database trả giao dịch `PENDING` đang có (nếu có).
8. **Nếu** giao dịch `PENDING` đó còn hạn và đúng số tiền hiện tại của khoản phí: `PaymentTransactionService` trả lại luôn thông tin mã QR đã lưu của giao dịch này, **bỏ qua bước 9–15** (nhánh A1 của use case).
9. **Ngược lại**, nếu có giao dịch `PENDING` cũ nhưng đã hết hạn hoặc sai số tiền: `PaymentTransactionService` chuyển giao dịch đó sang `EXPIRED` và ghi sự kiện lịch sử `STATUS_CHANGED` vào Database (nhánh A2).
10. `PaymentTransactionService` sinh mã đơn hàng (`orderCode`) mới và gọi `PayosGateway.createPayment()`.
11. `PayosGateway` ký chữ ký HMAC-SHA256 cho yêu cầu rồi gọi API `POST /v2/payment-requests` của PayOS.
12. PayOS trả về mã QR, đường dẫn thanh toán (`checkoutUrl`), thời điểm hết hạn và thông tin tài khoản ngân hàng nhận tiền.
13. `PayosGateway` trả kết quả cho `PaymentTransactionService`.
14. `PaymentTransactionService` lưu giao dịch mới với trạng thái `PENDING` vào Database.
15. Database xác nhận đã lưu giao dịch; `PaymentTransactionService` ghi tiếp sự kiện lịch sử `QR_CREATED`.
16. `PaymentTransactionService` trả thông tin mã QR (mã giao dịch, mã QR, số tiền, hạn, thông tin chuyển khoản tay) cho `PaymentController`.
17. `PaymentController` trả kết quả về Frontend.
18. Frontend hiển thị mã QR, nút mở trang thanh toán PayOS và khối chuyển khoản tay; bắt đầu vòng lặp làm mới trạng thái mỗi 15 giây (SD3).

Use Case kết thúc nhánh này (chờ Gia sư chuyển khoản).

## PayOS báo kết quả giao dịch qua webhook (SD2)

19. Gia sư quét mã QR và chuyển khoản bằng ứng dụng ngân hàng (ngoài hệ thống).
20. PayOS gửi webhook `POST /api/v1/webhooks/payos` kèm payload JSON báo trạng thái giao dịch tới `PayosWebhookController`.
21. `PayosWebhookController` gọi `PayosGateway.verifyAndParseWebhook()` để kiểm tra chữ ký của payload và tách lấy mã đơn hàng, trạng thái, số tiền nhận được.
22. `PayosGateway` trả về đối tượng thông báo đã xác thực; nếu chữ ký sai hoặc payload thiếu trường bắt buộc thì báo lỗi ngay, không gọi bước 23.
23. `PayosWebhookController` gọi phương thức `handleWebhook()` của `PaymentTransactionService`.
24. `PaymentTransactionService` tìm giao dịch theo `providerOrderCode` trong webhook.
25. Database trả giao dịch tương ứng (nhánh E7: nếu không tìm thấy, `PaymentTransactionService` lưu luôn một giao dịch `ORPHAN` không gắn khoản phí và dừng xử lý).
26. `PaymentTransactionService` khóa dòng giao dịch và kiểm tra khóa chống xử lý trùng (idempotency key ghép từ mã đơn hàng + trạng thái webhook).
27. Database trả kết quả khóa đã tồn tại hay chưa; nếu đã tồn tại (webhook gửi lặp) hoặc giao dịch không còn `PENDING`, `PaymentTransactionService` chỉ ghi lại sự kiện `WEBHOOK_RECEIVED` rồi dừng, không xử lý lại.
28. `PaymentTransactionService` cập nhật số tiền nhận được vào giao dịch, đối chiếu với số tiền khoản phí đang cần thu.
29. **Nếu** số tiền nhận đủ và khoản phí còn hợp lệ: `PaymentTransactionService` gọi `markPaid()` của `PaymentService`.
30. `PaymentService` khóa dòng khoản phí, chuyển trạng thái sang `PAID`, lưu thời điểm thanh toán và mã giao dịch đã thanh toán.
31. Database lưu khoản phí đã cập nhật.
32. `PaymentTransactionService` chuyển trạng thái giao dịch sang `PAID` và ghi sự kiện lịch sử `STATUS_CHANGED` vào Database (nhánh E5/E6: nếu số tiền không đủ, khoản phí đã hủy, hoặc giao dịch không còn gắn khoản phí nào, giao dịch chuyển `ANOMALY` thay vì `PAID`, kèm ghi chú nguyên nhân, và khoản phí vẫn giữ **Chưa thanh toán**).
33. `PayosWebhookController` trả `200 OK` cho PayOS để xác nhận đã xử lý, PayOS ngừng gửi lại webhook này.

Use Case kết thúc nhánh này.

## Frontend tự làm mới trạng thái giao dịch (SD3)

34. Trong lúc hộp thoại QR đang mở, cứ mỗi 15 giây (hoặc khi Gia sư bấm **Làm mới**), Frontend gọi `GET /tutor/payments/{id}/transactions` tới `PaymentController`.
35. `PaymentController` gọi phương thức `findForPayment()` của `PaymentTransactionService`.
36. `PaymentTransactionService` kiểm tra khoản phí thuộc đúng gia sư rồi truy vấn danh sách giao dịch của khoản phí.
37. Database trả danh sách giao dịch, kèm trạng thái mới nhất của giao dịch đang theo dõi.
38. `PaymentTransactionService` trả kết quả cho `PaymentController`; `PaymentController` trả về Frontend.
39. Frontend đối chiếu trạng thái giao dịch đang theo dõi: nếu vẫn `PENDING` thì tiếp tục vòng lặp; nếu đã chuyển sang trạng thái khác (`PAID`, `CANCELLED`, `FAILED`, `EXPIRED`, `ANOMALY`...) thì dừng vòng lặp, hiển thị kết quả tương ứng và tải lại chi tiết khoản phí.

**Lặp lại** bước 34–39 cho đến khi giao dịch kết thúc hoặc Gia sư đóng hộp thoại.
