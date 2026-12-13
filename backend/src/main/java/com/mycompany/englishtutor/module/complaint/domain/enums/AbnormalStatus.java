package com.mycompany.englishtutor.module.complaint.domain.enums;

/** Trạng thái đơn giao dịch bất thường. */
public enum AbnormalStatus {
    /** Chờ Kế toán xác minh. */
    PENDING,
    /** Đã xác nhận, chờ Kế toán hoàn tiền. */
    AWAITING_REFUND,
    /** Khoản hoàn bị trả lại, Nhân viên hỗ trợ cần sửa tài khoản nhận. */
    NEEDS_INFO,
    REJECTED,
    REFUNDED
}
