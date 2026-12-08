package com.mycompany.englishtutor.module.payment.domain;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import com.mycompany.englishtutor.module.payment.domain.enums.PaymentProvider;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentTransactionStatus;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(name = "payment_transactions", uniqueConstraints = @UniqueConstraint(
        name = "uq_payment_transactions_provider_order", columnNames = {"provider", "provider_order_code"}))
public class PaymentTransaction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_id")
    Payment payment;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    PaymentProvider provider;

    @Column(name = "provider_order_code", nullable = false, length = 100)
    String providerOrderCode;

    @Column(name = "requested_amount", nullable = false, precision = 12, scale = 0)
    BigDecimal requestedAmount;

    @Column(name = "received_amount", precision = 12, scale = 0)
    BigDecimal receivedAmount;

    @Column(name = "payer_account", length = 200)
    String payerAccount;

    @Column(name = "transfer_description", columnDefinition = "TEXT")
    String transferDescription;

    @Column(name = "bank_bin", length = 20)
    String bankBin;

    @Column(name = "bank_account_number", length = 50)
    String bankAccountNumber;

    @Column(name = "bank_account_name", length = 200)
    String bankAccountName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    PaymentTransactionStatus status;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "raw_payload", columnDefinition = "jsonb")
    String rawPayload;

    @Column(name = "anomaly_note", columnDefinition = "TEXT")
    String anomalyNote;

    @Column(name = "linked_by")
    Long linkedBy;

    @Column(name = "linked_at")
    OffsetDateTime linkedAt;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    OffsetDateTime createdAt;

    @Column(name = "notified_at")
    OffsetDateTime notifiedAt;

    @Column(name = "paid_at")
    OffsetDateTime paidAt;

    @Column(name = "cancelled_at")
    OffsetDateTime cancelledAt;

    @Column(name = "expired_at")
    OffsetDateTime expiredAt;

    /** Thời điểm PayOS trả về khi tạo QR; NULL với các giao dịch không có QR (mồ côi, gắn thủ công). */
    @Column(name = "expires_at")
    OffsetDateTime expiresAt;

    @Column(name = "checkout_url", columnDefinition = "TEXT")
    String checkoutUrl;

    @Column(name = "qr_code", columnDefinition = "TEXT")
    String qrCode;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    OffsetDateTime updatedAt;
}
