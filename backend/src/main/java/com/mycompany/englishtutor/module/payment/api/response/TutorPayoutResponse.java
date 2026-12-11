package com.mycompany.englishtutor.module.payment.api.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

import lombok.Builder;
import lombok.Getter;

/** Khoản chi cho gia sư của một lớp Online. {@code payableAmount} đã trừ phần hoàn cho phụ huynh (khoản theo khiếu nại là số đã tính sẵn). */
@Getter
@Builder
public class TutorPayoutResponse {
    private Long id;
    /** Có giá trị khi khoản chi sinh từ đơn khiếu nại. */
    private Long complaintId;
    private Long classId;
    private String className;
    private String tutorName;
    private BigDecimal collectedAmount;
    private BigDecimal feePercentage;
    private BigDecimal payableAmount;
    private LocalDate dueDate;
    private boolean due;
    private boolean refundPending;
    /** Phụ huynh đã đóng học phí; chưa đóng thì chưa chuyển được. */
    private boolean parentPaid;
    private String status;
    private String recipientName;
    private String bankName;
    private String bankAccountNumber;
    private String proofUrl;
    private OffsetDateTime paidAt;
}
