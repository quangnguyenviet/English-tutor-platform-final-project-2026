package com.mycompany.englishtutor.module.payment.gateway;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public interface PayosGateway {
    record CreatePaymentRequest(String orderCode, BigDecimal amount, String description,
            String returnUrl, String cancelUrl) {}

    record CreatePaymentResponse(String orderCode, BigDecimal amount, String checkoutUrl,
            String qrCode, OffsetDateTime expiresAt, String description,
            String bin, String accountNumber, String accountName) {}

    record WebhookNotification(String orderCode, String eventId, String status,
            BigDecimal amount, String description, String rawPayload) {}

    /** Trạng thái PayOS đang giữ: PENDING | PROCESSING | PAID | CANCELLED | EXPIRED. */
    record PaymentStatusResult(String status, BigDecimal amountPaid, String rawPayload) {}

    CreatePaymentResponse createPayment(CreatePaymentRequest request);

    PaymentStatusResult getPayment(String orderCode);

    WebhookNotification verifyAndParseWebhook(String rawBody);
}
