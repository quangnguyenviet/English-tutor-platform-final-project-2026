package com.mycompany.englishtutor.module.payment.gateway;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public interface PayosGateway {
    record CreatePaymentRequest(String orderCode, BigDecimal amount, String description,
            String returnUrl, String cancelUrl) {}

    record CreatePaymentResponse(String orderCode, BigDecimal amount, String checkoutUrl,
            String qrCode, OffsetDateTime expiresAt) {}

    record WebhookNotification(String orderCode, String eventId, String status,
            BigDecimal amount, String description, String rawPayload) {}

    CreatePaymentResponse createPayment(CreatePaymentRequest request);

    WebhookNotification verifyAndParseWebhook(String rawBody, String signature);
}
