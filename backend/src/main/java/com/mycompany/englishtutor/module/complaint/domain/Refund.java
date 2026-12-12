package com.mycompany.englishtutor.module.complaint.domain;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import com.mycompany.englishtutor.module.complaint.domain.enums.RefundStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.TransferType;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

/**
 * Khoản chi trung tâm chuyển ra ngoài (bảng {@code disbursements}): hoàn phụ huynh, hoàn phí nhận lớp
 * cho gia sư hoặc công gia sư. Kế toán chi tiền hoặc trả lại.
 */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(name = "disbursements")
public class Refund {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    @Column(name = "complaint_id")
    Long complaintId;

    /** NULL với khoản hoàn giao dịch bất thường. */
    @Column(name = "payment_id")
    Long paymentId;

    @Column(name = "abnormal_transaction_id")
    Long abnormalTransactionId;

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false, length = 30)
    TransferType transferType = TransferType.PARENT_REFUND;

    @Column(name = "amount", nullable = false, precision = 12, scale = 0)
    BigDecimal requestedAmount;

    @Column(name = "paid_amount", precision = 12, scale = 0)
    BigDecimal approvedAmount;

    @Column(name = "recipient_name", length = 100)
    String recipientName;

    @Column(name = "bank_name", length = 100)
    String bankName;

    @Column(name = "bank_account_number", length = 30)
    String bankAccountNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    RefundStatus status;

    @Column(name = "reject_reason", columnDefinition = "TEXT")
    String rejectReason;

    @Column(name = "proof_url", length = 500)
    String proofUrl;

    @Column(name = "requested_by")
    Long requestedBy;

    @Column(name = "processed_by")
    Long processedBy;

    @Column(name = "processed_at")
    OffsetDateTime processedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    OffsetDateTime updatedAt;

    @PrePersist
    void onCreate() {
        OffsetDateTime now = OffsetDateTime.now();
        if (createdAt == null) {
            createdAt = now;
        }
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = OffsetDateTime.now();
    }
}
