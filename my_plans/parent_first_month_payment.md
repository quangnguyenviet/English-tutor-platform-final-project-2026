# Plan: Phụ huynh đóng trước học phí tháng đầu (lớp Online)

## 1. Nghiệp vụ đã chốt
- Chỉ áp dụng cho lớp **Online**. Lớp Tại nhà giữ nguyên.
- Đóng **một lần**, sau khi dạy thử đạt và trước khi lớp chính thức.
- Từ tháng 2 phụ huynh trả thẳng cho gia sư, hệ thống không thu.
- Trung tâm trừ phí nhận lớp, chuyển phần còn lại cho gia sư. Gia sư lớp Online không đóng phí riêng.
- Hai cách đóng: trên web, hoặc qua link lễ tân gửi Zalo. Cả hai dùng PayOS, tự xác nhận.

## 2. Công thức
- Phụ huynh đóng: `học phí mỗi buổi × số buổi/tuần × 4`.
- Trung tâm giữ: `FeeCalculator.calculate(tỷ lệ, số buổi, học phí)` (đã có).
- Gia sư nhận: phụ huynh đóng − trung tâm giữ.
- Ví dụ 200.000 × 2 × 4 = 1.600.000; phí 40% = 640.000; gia sư nhận 960.000.

## 3. Luồng
1. Ghép lớp dạy thử Online: tạo khoản phí `PARENT`, lưu tỷ lệ phí, **chưa có số tiền**. Không tạo phí `TUTOR`.
2. Gia sư báo cáo dạy thử **thành công** → lớp Online vẫn `TRIAL` (không tự kích hoạt). Lễ tân bấm **Duyệt và yêu cầu đóng học phí** → tính số tiền, tạo link, thông báo phụ huynh.
3. Phụ huynh quét QR (web hoặc link Zalo) → webhook ghi `PAID` → báo phụ huynh và lễ tân.
4. Lễ tân bấm **Hoàn tất** → lớp `ACTIVE`, tạo khoản chi cho gia sư.
5. Kế toán chuyển tiền cho gia sư, tải minh chứng, đánh dấu đã chi.

Dạy thử không đạt: hủy khoản phí `PARENT` (chưa có tiền nên không phải hoàn).

Lớp Online đang dạy thử từ trước khi triển khai (không có phí `PARENT`) đi theo luồng cũ.

## 4. Các giai đoạn
Mỗi giai đoạn sửa từng bước nhỏ, kiểm tra xong mới sang bước sau.

### GĐ1: Khoản phí phụ huynh (backend)
- Schema baseline `V1__create_englishpath_schema.sql`: chứa `payments.public_token` (unique, cho phép null); reset database development trước khi chạy lại Flyway.
- `PaymentService`:
  - `createDraftForClass`: lớp Online tạo `PARENT` (amount null) thay cho `TUTOR`.
  - Thêm `requestParentTuition(classId, sessionsPerWeek)`; thiếu số buổi hoặc học phí thì báo lỗi.
  - `cancelDraftPayment`: hủy cả `PARENT` chưa đóng, xóa token.
  - `updateFeePercentage`: với `PARENT` chỉ đổi tỷ lệ, không tính đè số tiền phụ huynh đóng.
- `StaffClassRequestService.activateTrialClass`: có phí `PARENT` thì bắt buộc `PAID`, và không tạo phí `TUTOR`. Hàm này phục vụ cả hai nút hoàn tất hiện có.
- API mới cho lễ tân: `POST .../classes/{classId}/tuition-request`.

### GĐ2: Chặn truy cập và QR (backend)
- Gia sư **không được** thấy hay tạo QR cho khoản `PARENT`: lọc `payer_type` ở `getMyPayments`, `getDetail`, `assertTutorOwns`.
- `createQr`: tách kiểm tra quyền (gia sư, phụ huynh, token), từ chối khi amount null hoặc đã `CANCELLED`.
- Nội dung chuyển khoản và `returnUrl`/`cancelUrl` theo loại người đóng.
- Webhook báo tiền về cho khoản đã `CANCELLED`: ghi `ANOMALY`, không đổi thành `PAID`.
- API phụ huynh: danh sách khoản phí của mình, tạo QR.
- API công khai `/api/v1/public/payments/{token}` (xem, tạo QR); mở trong `SecurityConfig`. Chỉ trả tên lớp, tên học sinh, số tiền, trạng thái.

### GĐ3: Giao diện thu tiền
- Phụ huynh: trang `/parent/payments` "Học phí" và mục trong `ParentMenu`; dùng lại `PayosQrModal`.
- Trang công khai `/pay/:token`, không cần đăng nhập.
- Lễ tân: nút **Yêu cầu đóng học phí**, **Sao chép link thanh toán**, nhãn trạng thái; khóa nút Hoàn tất khi chưa đóng.
- Kế toán: danh sách khoản phí hiện rõ người đóng (Phụ huynh / Gia sư).

### GĐ4: Chi tiền cho gia sư
- Bảng `tutor_payouts` (`V17`): khoản phí, gia sư, số tiền, thông tin ngân hàng, trạng thái `PENDING`/`PAID`, minh chứng, người chi, ngày chi.
- Tạo khi lớp chuyển `ACTIVE`.
- Kế toán: xem, nhập tài khoản nhận (giống form hoàn tiền), tải minh chứng, đánh dấu đã chi.
- Gia sư: xem số tiền được nhận và trạng thái.

## 5. Kiểm thử
- Unit test: số tiền, phí giữ lại, tiền gia sư; chặn Hoàn tất khi chưa đóng; gia sư không truy cập được khoản `PARENT`; webhook gửi lặp.
- Thủ công: Online đóng trên web; Online đóng qua link ở trình duyệt chưa đăng nhập; dạy thử không đạt; lớp Tại nhà không đổi.

## 6. Rủi ro cần kiểm tra khi code
- Nếu PayOS không trả `expiresAt`, code hiện tại đánh dấu hết hạn QR cũ mỗi lần tạo lại, trong khi PayOS có thể vẫn nhận tiền. Cần kiểm tra trước khi mở trang công khai.
- Hoàn tiền: luồng khiếu nại đã lấy mọi khoản `PAID` theo lớp. Hoàn tiền sau khi đã chi cho gia sư thì xử lý thủ công.

## 7. Còn chờ chốt
- **Khi nào chi cho gia sư?** Đề xuất: sau khi hết tháng đầu (`active_from` + 1 tháng), trừ phần đã hoàn. Chỉ ảnh hưởng GĐ4.
- Buổi dạy thử: plan này coi là miễn phí.

## 8. Ngoài phạm vi
- Thu học phí từ tháng 2, chi tiền tự động, nhắc nợ.
- Sửa form đăng tin Online (tỉnh/phường/địa chỉ): làm riêng.
