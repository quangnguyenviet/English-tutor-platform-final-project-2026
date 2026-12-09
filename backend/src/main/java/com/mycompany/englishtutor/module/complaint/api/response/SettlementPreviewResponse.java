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
    /** Kế toán chuyển trả phụ huynh (lớp Online). */
    BigDecimal parentRefund;
    /** Kế toán chi công cho gia sư (lớp Online). */
    BigDecimal tutorPayout;
    /** Phí nhận lớp gia sư phải nộp theo số buổi đã dạy (lớp Offline). */
    BigDecimal tutorFeeDue;
    /** Kế toán hoàn phần gia sư đã nộp dư (lớp Offline). */
    BigDecimal tutorFeeRefund;
    /** Gia sư bỏ dạy, nên khóa tài khoản. */
    boolean lockTutor;
    /** Có khoản Kế toán phải chuyển nên cần tài khoản nhận tiền. */
    boolean needsBankAccount;
    /** Người nhận khoản hoàn: PARENT hoặc TUTOR, null khi không có. */
    String recipient;
}
