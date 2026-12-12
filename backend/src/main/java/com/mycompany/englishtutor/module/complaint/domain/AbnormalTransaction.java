package com.mycompany.englishtutor.module.complaint.domain;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import com.mycompany.englishtutor.module.complaint.domain.enums.AbnormalStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

/** Đơn giao dịch bất thường (bảng {@code abnormal_transactions}). */
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(name = "abnormal_transactions")
public class AbnormalTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    @Column(name = "class_id", nullable = false)
    Long classId;

    @Enumerated(EnumType.STRING)
    @Column(name = "requester_role", nullable = false, length = 20)
    ComplainantRole requesterRole;

    @Column(name = "requester_name", nullable = false, length = 100)
    String requesterName;

    @Column(name = "requester_phone", nullable = false, length = 15)
    String requesterPhone;

    @Column(nullable = false, precision = 12, scale = 0)
    BigDecimal amount;

    @Column(nullable = false, columnDefinition = "TEXT")
    String reason;

    @Column(name = "recipient_name", nullable = false, length = 100)
    String recipientName;

    @Column(name = "bank_name", nullable = false, length = 100)
    String bankName;

    @Column(name = "bank_account_number", nullable = false, length = 30)
    String bankAccountNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    AbnormalStatus status;

    @Column(name = "verify_proof_url", length = 500)
    String verifyProofUrl;

    @Column(name = "reject_reason", columnDefinition = "TEXT")
    String rejectReason;

    @Column(name = "created_by", nullable = false)
    Long createdBy;

    @Column(name = "verified_by")
    Long verifiedBy;

    @Column(name = "verified_at")
    OffsetDateTime verifiedAt;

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
