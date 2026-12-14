package com.mycompany.englishtutor.module.payment.domain;

import java.time.OffsetDateTime;

import com.mycompany.englishtutor.module.payment.domain.enums.PaymentTransactionStatus;

import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;

import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(name = "payment_transaction_events", uniqueConstraints = @UniqueConstraint(
        name = "uq_payment_transaction_events_idempotency", columnNames = "idempotency_key"))
public class PaymentTransactionEvent {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "transaction_id", nullable = false)
    PaymentTransaction transaction;

    @Enumerated(EnumType.STRING)
    @Column(name = "previous_status", length = 20)
    PaymentTransactionStatus previousStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "new_status", nullable = false, length = 20)
    PaymentTransactionStatus newStatus;

    @Column(name = "event_type", nullable = false, length = 40)
    String eventType;

    @Column(name = "provider_event_id", length = 150)
    String providerEventId;

    @Column(name = "idempotency_key", nullable = false, length = 200)
    String idempotencyKey;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "normalized_payload", columnDefinition = "jsonb")
    String normalizedPayload;

    @Column(name = "actor_id")
    Long actorId;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    OffsetDateTime createdAt;
}
