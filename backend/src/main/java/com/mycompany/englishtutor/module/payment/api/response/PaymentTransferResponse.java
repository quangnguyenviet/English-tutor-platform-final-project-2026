package com.mycompany.englishtutor.module.payment.api.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

/** Một lần tiền thực sự về tài khoản trung tâm cho một khoản phí. */
public record PaymentTransferResponse(
        Long id, Long paymentId, BigDecimal receivedAmount, String status, String anomalyNote,
        OffsetDateTime receivedAt) {}
