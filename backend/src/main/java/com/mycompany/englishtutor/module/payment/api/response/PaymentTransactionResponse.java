package com.mycompany.englishtutor.module.payment.api.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import com.mycompany.englishtutor.module.payment.domain.PaymentTransaction;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentTransactionStatus;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class PaymentTransactionResponse {
    private Long id;
    private Long paymentId;
    private String providerOrderCode;
    private BigDecimal requestedAmount;
    private BigDecimal receivedAmount;
    private PaymentTransactionStatus status;
    private String anomalyNote;
    private OffsetDateTime createdAt;
    private OffsetDateTime notifiedAt;
    private OffsetDateTime paidAt;
    private OffsetDateTime expiresAt;

    public static PaymentTransactionResponse from(PaymentTransaction transaction) {
        return builder().id(transaction.getId())
                .paymentId(transaction.getPayment() == null ? null : transaction.getPayment().getId())
                .providerOrderCode(mask(transaction.getProviderOrderCode()))
                .requestedAmount(transaction.getRequestedAmount()).receivedAmount(transaction.getReceivedAmount())
                .status(transaction.getStatus()).anomalyNote(transaction.getAnomalyNote())
                .createdAt(transaction.getCreatedAt()).notifiedAt(transaction.getNotifiedAt())
                .paidAt(transaction.getPaidAt()).expiresAt(transaction.getExpiresAt()).build();
    }

    private static String mask(String code) {
        if (code == null || code.length() <= 4) return "****";
        return "****" + code.substring(code.length() - 4);
    }
}
