package com.mycompany.englishtutor.module.payment.api.response;

import java.time.OffsetDateTime;

import com.mycompany.englishtutor.module.payment.domain.PaymentTransactionEvent;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentTransactionStatus;

import lombok.Builder;
import lombok.Getter;

/**
 * Sự kiện giao dịch đã che cho UI admin/kế toán: chỉ các trường lịch sử bất biến,
 * không trả payload webhook thô hay quan hệ entity (design_plan mục 6.4).
 */
@Getter
@Builder
public class PaymentTransactionEventResponse {
    private Long id;
    private PaymentTransactionStatus previousStatus;
    private PaymentTransactionStatus newStatus;
    private String eventType;
    private String providerEventId;
    private String idempotencyKey;
    private Long actorId;
    private OffsetDateTime createdAt;

    public static PaymentTransactionEventResponse from(PaymentTransactionEvent event) {
        return builder().id(event.getId()).previousStatus(event.getPreviousStatus()).newStatus(event.getNewStatus())
                .eventType(event.getEventType()).providerEventId(event.getProviderEventId())
                .idempotencyKey(event.getIdempotencyKey()).actorId(event.getActorId()).createdAt(event.getCreatedAt())
                .build();
    }
}
