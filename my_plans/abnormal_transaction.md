# Plan: Đơn giao dịch bất thường

Trạng thái: chờ duyệt, chưa code.

## 1. Luồng

1. Lễ tân (và Admin, vì dùng chung trang) vào "Xử lý khiếu nại", bấm "Tạo đơn".
2. Hộp chọn 2 loại: **Đơn hủy lớp** (form hiện tại, giữ nguyên logic) hoặc **Đơn giao dịch bất thường**.
3. Kế toán vào "Giao dịch bất thường", up ảnh minh chứng rồi **Xác nhận**, hoặc **Từ chối**.
4. Xác nhận xong, đơn sinh một khoản chờ chuyển trong tab "Hoàn tiền".
5. Kế toán chuyển tiền, up minh chứng, xác nhận. Đơn hoàn tất.

| Trạng thái | Ý nghĩa | Chuyển tiếp |
| --- | --- | --- |
| `PENDING` | Chờ kế toán xác minh | `AWAITING_REFUND`, `REJECTED` |
| `AWAITING_REFUND` | Đã xác nhận, chờ hoàn tiền | `REFUNDED`, `NEEDS_INFO` |
| `NEEDS_INFO` | Kế toán trả lại ở tab Hoàn tiền (sai tài khoản) | `AWAITING_REFUND` sau khi lễ tân sửa |
| `REJECTED` | Không phải giao dịch bất thường | kết thúc |
| `REFUNDED` | Đã hoàn | kết thúc |

## 2. Form tạo đơn

- Ô nhập SĐT: tìm lớp theo SĐT phụ huynh hoặc gia sư, mọi trạng thái lớp (không giới hạn tháng đầu như đơn hủy lớp).
- Chọn lớp, chọn người yêu cầu (Phụ huynh / Gia sư), tự điền họ tên và SĐT.
- Số tiền (> 0), lý do (bắt buộc).
- Ngân hàng, số tài khoản, tên chủ tài khoản: có sẵn thì hiện để chọn, luôn cho nhập tay.
  - Gia sư: tài khoản trong hồ sơ (`tutors`).
  - Phụ huynh: tài khoản đã nhận hoàn tiền trước đây (`disbursements`), hoặc tài khoản đã dùng để trả học phí (`payment_transactions`) nếu đủ tên ngân hàng và số tài khoản.

## 3. Backend

- Migration `V20__abnormal_transactions.sql`:
  - Bảng `abnormal_transactions`: lớp, người yêu cầu (vai trò, họ tên, SĐT), số tiền, lý do, tài khoản nhận, trạng thái, ảnh xác minh, lý do từ chối, người tạo, người xác minh, thời điểm.
  - `disbursements`: thêm `abnormal_transaction_id`, cho `payment_id` được null với loại mới `ABNORMAL_REFUND`, có CHECK ràng buộc.
- API `/api/v1/abnormal-transactions`: tìm lớp theo SĐT, tạo, danh sách, đếm, chi tiết, sửa tài khoản nhận, xác nhận (kèm ảnh), từ chối (kèm lý do).
  - Lễ tân/Admin: tạo và sửa. Kế toán/Admin: xác nhận và từ chối. Người tạo không được tự duyệt.
- Hoàn tiền: sửa `RefundService` và câu truy vấn khoản chuyển để xử lý khoản không có khiếu nại và khoản phí (bỏ giới hạn "không vượt số đã thu" cho loại này).
- Thông báo: báo kế toán khi có đơn mới; báo người tạo khi xác nhận, từ chối, trả lại, đã hoàn.

## 4. Frontend

- Menu kế toán và tiêu đề trang: "Giao dịch thanh toán" thành "Giao dịch bất thường".
- Trang này bỏ danh sách PayOS, thay bằng danh sách đơn lễ tân gửi (lọc theo trạng thái, ngăn chi tiết, xác nhận/từ chối). Route `/admin/payment-transactions` dùng chung nên đổi theo.
- "Xử lý khiếu nại": thêm hộp chọn loại đơn; thêm 2 tab "Đơn hủy lớp" / "Giao dịch bất thường" để lễ tân theo dõi và sửa đơn bị trả lại.
- Tab "Hoàn tiền": hiển thị thêm khoản `ABNORMAL_REFUND`, đổi tiêu đề "Chuyển khoản theo đơn hủy lớp" cho đúng cả hai loại.
- Badge số đơn chờ xác minh trên menu kế toán.

## 5. Hệ quả của việc bỏ danh sách PayOS

Không còn chỗ trên giao diện để gắn thủ công giao dịch PayOS mồ côi / sai số tiền vào khoản phí. Dữ liệu và API backend giữ nguyên; component `PaymentTransactionDetailModal` không còn được dùng.

## 6. Thứ tự làm (mỗi bước kiểm tra trước khi sang bước sau)

1. Migration và entity.
2. API tạo, tìm lớp, danh sách; test.
3. API xác nhận, từ chối, nối sang hoàn tiền; test.
4. Form tạo đơn và hộp chọn loại đơn.
5. Trang kế toán và tab Hoàn tiền.
6. Chạy test backend, build frontend, rồi dừng để người dùng kiểm thử. Không commit trước khi được duyệt.
