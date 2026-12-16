# UC-T-03: Thanh toán phí nhận lớp qua QR PayOS

## Use Case:
Gia sư xem và thanh toán khoản phí nhận lớp qua mã QR do PayOS sinh ra.

## Actor:
Gia sư (tác nhân chính), Cổng thanh toán PayOS (tác nhân hệ thống), Kế toán/Admin (tác nhân phụ, xử lý giao dịch bất thường).

## Description:
Mỗi lớp gia sư nhận dạy phát sinh một khoản phí nhận lớp cho trung tâm. Gia sư xem danh sách khoản phí của mình, mở mã QR PayOS và chuyển khoản. Khi PayOS báo giao dịch thành công và đủ số tiền, hệ thống tự động đóng khoản phí — gia sư không phải nộp ảnh minh chứng và trung tâm không phải duyệt thủ công.

Số tiền phí = Tỷ lệ phí (%) × Số buổi/tuần × 4 tuần × Học phí/buổi, làm tròn đến nghìn đồng. Khoản phí **chỉ được hệ thống tạo khi gia sư báo dạy thử thành công và lớp chuyển từ `TRIAL` sang `ACTIVE`** (tính theo số buổi/tuần thực tế đã chốt) — trong lúc lớp còn `TRIAL`, gia sư chưa có khoản phí nào để thanh toán, tránh thu tiền cho một lớp chưa chắc giữ được.

## Preconditions:

- Gia sư đã đăng nhập và tài khoản đang hoạt động.
- Gia sư có ít nhất một khoản phí nhận lớp ở trạng thái **Chưa thanh toán** (`UNPAID`).
- Khoản phí đã có số tiền cụ thể (lớp đã đủ thông tin học phí/buổi và số buổi/tuần).

## Postconditions:

- Thanh toán đủ số tiền: giao dịch PayOS chuyển `PAID`, khoản phí chuyển **Đã đóng** (`PAID`), lưu thời điểm thanh toán và giao dịch đã thanh toán.
- Chưa thanh toán xong: khoản phí vẫn ở **Chưa thanh toán** (`UNPAID`); mã QR còn hạn được dùng lại cho lần thử tiếp theo.
- Lịch sử sự kiện của từng giao dịch (tạo QR, nhận webhook, đổi trạng thái) được ghi lại đầy đủ, không xóa.

## Main Flow

1. Gia sư mở Cổng Gia sư và chọn mục **Phí nhận lớp**.
2. Hệ thống hiển thị thẻ thống kê và 2 tab **Chưa thanh toán** và **Đã đóng**, mỗi khoản phí gồm lớp, số tiền phải nộp và trạng thái.
3. Gia sư chọn một khoản phí để xem **Chi tiết khoản phí**: số tiền phải nộp, tỷ lệ phí, học phí mỗi buổi, trạng thái, ngày tạo, thông tin lớp (học viên, phụ huynh, hình thức dạy, lịch học) và bảng **Lịch sử giao dịch**.
4. Gia sư chọn **Mở mã QR thanh toán**; hệ thống mở hộp thoại **Thanh toán bằng QR PayOS** và tự gọi PayOS ngay khi mở.
5. Hệ thống tạo giao dịch mới với PayOS và hiển thị mã QR, mã giao dịch, số tiền, thời điểm hết hạn, số tài khoản/nội dung chuyển khoản (để chuyển tay khi không quét được) và nút mở trang thanh toán PayOS. Giao dịch này ở trạng thái `PENDING`; khoản phí vẫn giữ nguyên **Chưa thanh toán**.
6. Gia sư mở ứng dụng ngân hàng, quét mã QR và chuyển khoản đúng số tiền, đúng nội dung chuyển khoản.
7. PayOS gửi webhook báo kết quả giao dịch tới hệ thống. Hệ thống kiểm tra chữ ký, chống xử lý trùng (idempotency key) và đối chiếu số tiền nhận được với số tiền khoản phí.
8. Số tiền nhận đủ: hệ thống chuyển giao dịch sang `PAID`, chuyển khoản phí sang **Đã đóng** (`PAID`), lưu thời điểm và giao dịch đã thanh toán. Hộp thoại đang mở tự làm mới trạng thái mỗi 15 giây (hoặc Gia sư bấm **Làm mới**) nên thấy kết quả mà không cần tải lại trang.

Use Case kết thúc.

## Alternative Flow

### A1. Đang có mã QR còn hạn và đúng số tiền

- **Rẽ nhánh từ:** Bước 4 (Gia sư chọn **Mở mã QR thanh toán** khi đã có một giao dịch `PENDING` chưa hết hạn với đúng số tiền hiện tại của khoản phí).

1. Hệ thống trả lại đúng mã QR của giao dịch đang chờ, không tạo giao dịch PayOS mới (mỗi khoản phí chỉ có một giao dịch `PENDING` hiệu lực).

**Quay về:** Bước 6 của luồng chính (Gia sư quét mã QR đã có để chuyển khoản).

### A2. Mã QR cũ đã hết hạn hoặc số tiền khoản phí đã thay đổi

- **Rẽ nhánh từ:** Bước 4 (giao dịch `PENDING` cũ đã hết hạn, hoặc số tiền của giao dịch đang chờ không còn khớp số tiền hiện tại của khoản phí).

1. Hệ thống chuyển giao dịch cũ sang `EXPIRED`, ghi lại sự kiện lịch sử.
2. Hệ thống tạo giao dịch PayOS mới với số tiền hiện tại.

**Quay về:** Bước 5 của luồng chính (hiển thị mã QR mới).

## Exception

### E1. Khoản phí đã thanh toán

- **Rẽ nhánh từ:** Bước 4 (khi Gia sư chọn **Mở mã QR thanh toán** cho khoản phí đã ở trạng thái **Đã đóng**).

1. Nút **Mở mã QR thanh toán** đã bị khóa trên giao diện kèm chú thích **"Khoản phí này hiện không thể thanh toán."**; nếu vẫn gọi được, hệ thống từ chối và báo **"Khoản phí đã được thanh toán."**

**Quay về:** Bước 3 của luồng chính (Gia sư xem lại chi tiết khoản phí).

### E2. Khoản phí đã bị hủy

- **Rẽ nhánh từ:** Bước 4 (khoản phí đã bị hủy — ví dụ lớp dạy thử không thành công, hoặc khiếu nại dẫn tới hủy lớp).

1. Nút **Mở mã QR thanh toán** bị khóa kèm chú thích **"Khoản phí này hiện không thể thanh toán."**; nếu vẫn gọi được, hệ thống từ chối và báo khoản phí không ở trạng thái cho phép thao tác này.
2. Gia sư liên hệ Nhân viên hỗ trợ/Admin nếu cần làm rõ tình trạng lớp.

**Quay về:** Bước 3 của luồng chính.

### E3. Cổng PayOS chưa được cấu hình hoặc lỗi kết nối

- **Rẽ nhánh từ:** Bước 5 (khi hệ thống gọi PayOS để tạo giao dịch).

1. Hệ thống không thể tạo mã QR, thông báo **"Thanh toán PayOS hiện chưa được cấu hình"** (chưa cấu hình) hoặc **"Không thể tạo mã QR PayOS, vui lòng thử lại"** (lỗi kết nối tới PayOS).
2. Gia sư chọn **Thử lại** trong hộp thoại sau ít phút.

**Quay về:** Bước 4 của luồng chính.

### E4. Gia sư mở khoản phí không thuộc lớp của mình

- **Rẽ nhánh từ:** Bước 3 hoặc bước 4 (Gia sư cố truy cập khoản phí của lớp khác hoặc khoản phí do phụ huynh đóng).

1. Hệ thống từ chối truy cập và không hiển thị thông tin khoản phí.

Use Case kết thúc.

### E5. PayOS báo giao dịch bị hủy, thất bại hoặc hết hạn

- **Rẽ nhánh từ:** Bước 7 (webhook báo kết quả không phải thành công).

1. Hệ thống chuyển giao dịch sang `CANCELLED`, `FAILED` hoặc `EXPIRED` tương ứng; khoản phí vẫn giữ **Chưa thanh toán**.
2. Gia sư mở lại mã QR để thanh toán lần mới (theo luồng chính từ bước 4, giao dịch cũ không còn `PENDING` nên hệ thống tạo giao dịch mới).

**Quay về:** Bước 4 của luồng chính.

### E6. Số tiền nhận được nhỏ hơn số tiền phải nộp

- **Rẽ nhánh từ:** Bước 8 (hệ thống đối chiếu số tiền webhook với số tiền khoản phí).

1. Hệ thống chuyển giao dịch sang `ANOMALY` (cùng nhóm nguyên nhân: số tiền nhận không đủ, khoản phí đã bị hủy, hoặc giao dịch không còn gắn với khoản phí nào); khoản phí **không** được đóng và vẫn giữ **Chưa thanh toán**.
2. Gia sư liên hệ trung tâm để Kế toán/Admin kiểm tra trong màn hình **Giao dịch bất thường** và xử lý thủ công.

Use Case kết thúc (chờ Kế toán/Admin xử lý).

### E7. Webhook báo một giao dịch hệ thống không có bản ghi

- **Rẽ nhánh từ:** Bước 7 (webhook PayOS báo về một mã giao dịch mà hệ thống chưa từng tạo QR tương ứng).

1. Hệ thống ghi nhận giao dịch ở trạng thái `ORPHAN`, không gắn với khoản phí nào.
2. Gia sư liên hệ trung tâm, cung cấp số tài khoản gửi, số tiền và thời gian chuyển khoản để Kế toán/Admin gắn thủ công vào đúng khoản phí (màn hình **Giao dịch bất thường**).

Use Case kết thúc (chờ Kế toán/Admin xử lý).
