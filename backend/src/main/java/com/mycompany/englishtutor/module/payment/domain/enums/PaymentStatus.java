package com.mycompany.englishtutor.module.payment.domain.enums;

/**
 * Máy trạng thái phí nhận lớp: khoản phí (payer TUTOR) chỉ được tạo khi lớp chuyển từ TRIAL sang
 * ACTIVE, luôn bắt đầu ở UNPAID với số tiền đã tính sẵn (xem {@code PaymentService#createForClassWithFeeInfo}).
 * UNPAID → PAID (PayOS báo đủ tiền) hoặc CANCELLED (khoản phí bị hủy, ví dụ do khiếu nại).
 * FAILED/EXPIRED chỉ dùng cho {@code PaymentTransaction} (giao dịch QR), không phải trạng thái khoản phí.
 */
public enum PaymentStatus {
    UNPAID,
    PAID,
    FAILED,
    CANCELLED,
    EXPIRED
}
