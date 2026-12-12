package com.mycompany.englishtutor.module.complaint.api.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Đơn giao dịch bất thường (mã BT-{id}); các trường {@code refund*} chỉ có sau khi Kế toán xác nhận. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AbnormalResponse {
    Long id;
    String code;
    String status;
    Long classId;
    String className;
    String studentName;
    String requesterRole;
    String requesterName;
    String requesterPhone;
    BigDecimal amount;
    String reason;
    String recipientName;
    String bankName;
    String bankAccountNumber;
    /** Link ảnh xác minh tạm thời (presigned), chỉ có ở chi tiết. */
    String verifyProofUrl;
    String rejectReason;
    String createdByName;
    OffsetDateTime createdAt;
    String verifiedByName;
    OffsetDateTime verifiedAt;
    /** Lý do Kế toán trả lại khoản hoàn gần nhất. */
    String refundRejectReason;
    /** Link biên lai hoàn tiền, chỉ có ở chi tiết. */
    String refundProofUrl;
    OffsetDateTime refundedAt;
}
