package com.mycompany.englishtutor.module.payment.domain.enums;

/**
 * Máy trạng thái giao dịch PayOS (kế hoạch design_plan mục 3.3):
 * PENDING (đã tạo QR, chờ kết quả) → PAID / FAILED / CANCELLED / EXPIRED theo thông báo PayOS;
 * PAID → ORPHAN (không liên kết được khoản phí) / ANOMALY (sai tiền, trùng khoản...) / REFUNDED.
 * Không cho chuyển ngược và không xoá event lịch sử.
 */
public enum PaymentTransactionStatus {
    PENDING,
    PAID,
    FAILED,
    CANCELLED,
    EXPIRED,
    ORPHAN,
    ANOMALY,
    REFUNDED
}
