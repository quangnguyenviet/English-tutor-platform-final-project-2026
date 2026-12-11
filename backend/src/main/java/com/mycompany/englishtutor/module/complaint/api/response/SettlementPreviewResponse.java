package com.mycompany.englishtutor.module.complaint.api.response;

import java.math.BigDecimal;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Số tiền hệ thống tính theo tình huống và số buổi đã dạy. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SettlementPreviewResponse {
    String caseType;
    int sessionsTaught;
    int firstMonthSessions;
    /** Tỷ lệ phí nhận lớp áp dụng cho lớp (%); null khi lớp chưa có. */
    BigDecimal feePercentage;
    /** Kế toán chuyển trả phụ huynh (lớp Online). */
    BigDecimal parentRefund;
    /** Kế toán chi công cho gia sư (lớp Online). */
    BigDecimal tutorPayout;
    /** Phí nhận lớp gia sư phải nộp theo số buổi đã dạy (lớp Offline). */
    BigDecimal tutorFeeDue;
    /** Kế toán hoàn phần gia sư đã nộp dư (lớp Offline). */
    BigDecimal tutorFeeRefund;
    /** Phụ huynh nhận hoàn tiền nên cần nhập tài khoản của phụ huynh. */
    boolean needsParentAccount;
    /** Gia sư nhận công (Online) hoặc hoàn phí nhận lớp (Offline) nên cần nhập tài khoản của gia sư. */
    boolean needsTutorAccount;
}
