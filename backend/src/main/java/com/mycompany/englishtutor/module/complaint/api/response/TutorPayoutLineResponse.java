package com.mycompany.englishtutor.module.complaint.api.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Khoản chi công cho gia sư sinh từ đơn khiếu nại. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class TutorPayoutLineResponse {
    Long id;
    BigDecimal amount;
    /** PENDING hoặc PAID. */
    String status;
    LocalDate dueDate;
    OffsetDateTime paidAt;
    /** Tài khoản nhận do Nhân viên hỗ trợ nhập khi giải quyết đơn. */
    String recipientName;
    String bankName;
    String bankAccountNumber;
    /** Biên lai Kế toán nộp khi đã chuyển (null khi chưa chuyển). */
    String proofUrl;
}
