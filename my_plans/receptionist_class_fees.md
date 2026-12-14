# Plan: Trang "Phí nhận lớp" của lễ tân

Mockup đã duyệt: `docs/mockups/receptionist-class-fees.html`. Nhánh: `feature/receptionist-role-revamp`.

## 1. Vấn đề
- `pages/receptionist/ReceptionistPaymentApproval.jsx` vẫn dùng **máy trạng thái minh chứng cũ** (NOT_SUBMITTED/SUBMITTED/APPROVED…) và gọi `collect-proof`, `fee-percentage` — các API này đã bị xoá khi chuyển sang PayOS (`my_plans/tu-dong-thanh-toan`), nên trang đang hỏng.
- Backend hiện chỉ có `UNPAID / PAID / CANCELLED` trên `payments` (FAILED/EXPIRED chỉ ở giao dịch).
- `GET /payments` chưa lọc được theo người thanh toán và quá hạn; chưa có API nhắc thanh toán.

## 2. Phạm vi (đã chốt với người dùng)
- Chỉ có tiêu đề "Phí nhận lớp", không eyebrow/mô tả, không thẻ thống kê.
- Thanh công cụ: trái là 2 dropdown — **Người thanh toán** (Tất cả / Phụ huynh / Gia sư) và **Trạng thái** (Tất cả / Chưa thanh toán / Quá hạn / Đã thanh toán / Đã hủy); phải là ô tìm kiếm.
- Bảng 5 cột: Lớp · Người thanh toán · Số tiền · Hạn nộp · Trạng thái. 10 dòng/trang, phân trang 1·2·3 (component `Pagination`).
- Màu tối giản: avatar xám, không icon ở cột lớp; chỉ badge trạng thái có màu (quá hạn đỏ, đã thanh toán xanh lá, còn lại xám).
- Bấm dòng → **Drawer** (component `ui/Drawer`) giống trang gia sư & học sinh, 2 tab Thông tin / Lịch sử.
- Thao tác theo trạng thái:
  - Chưa thanh toán: **Nhắc thanh toán**; nếu người thanh toán là phụ huynh thêm **Mã QR thanh toán** (PayOS, dùng API học phí lớp có sẵn). Khoản của gia sư chỉ theo dõi (gia sư tự tạo QR ở trang của mình).
  - Đã thanh toán / Đã hủy: chỉ xem.
- **Bỏ** so với mockup: Thu hộ + tải biên lai, Hủy/Khôi phục, Sửa tỷ lệ phí, In phiếu thu (không có API theo thiết kế PayOS).

## 3. Các bước

### Backend
1. `GET /payments`: thêm `payerType` (TUTOR/PARENT) và `overdue` (boolean) — `overdue=true` ⇒ `status = UNPAID AND due_date < hôm nay (giờ VN)`. Sắp xếp: quá hạn trước, rồi chưa thanh toán theo hạn nộp gần nhất, rồi mới nhất.
2. `POST /payments/{id}/remind` (RECEPTIONIST, ADMIN): chỉ khi `UNPAID`; gửi thông báo trong ứng dụng cho gia sư (khoản gia sư) hoặc tài khoản phụ huynh (khoản phụ huynh) + ghi audit `PAYMENT_REMIND`. Phụ huynh chưa có tài khoản ⇒ lỗi mới `PAYMENT_PARENT_NO_ACCOUNT` ("Phụ huynh chưa có tài khoản, hãy gửi link thanh toán").
3. Unit test cho `remind` trong `PaymentServiceTest`.

### Frontend
4. `paymentApi.js`: `apiSearchPayments` nhận `payerType`, `overdue`; thêm `apiRemindPayment`.
5. Viết lại `ReceptionistPaymentApproval.jsx`: toolbar 2 select + search (debounce), bảng desktop + thẻ mobile, skeleton/lỗi/rỗng, `Pagination`.
6. Tách `components/payment/ReceptionistFeeDrawer.jsx`: tab Thông tin (số tiền, hạn nộp, cảnh báo quá hạn, chi tiết khoản phí, người liên quan có nút gọi `tel:`), tab Lịch sử (tạo, thanh toán, hủy, quá hạn từ dữ liệu có sẵn), footer thao tác.
7. `components/payment/ParentTuitionQrModal.jsx`: dùng `useTuitionQr` + `BankTransferInfo` với `apiCreateClassTuitionQr/apiSyncClassTuition/apiGetClassTuition`.

### Kiểm tra
8. `mvn test` (payment), `npm run lint` + `npm run build`; mở trang lễ tân trên trình duyệt, thử lọc/phân trang/drawer/nhắc/QR, cả Light và Dark.
9. Dừng để người dùng tự kiểm thử; chỉ commit sau khi được duyệt.
