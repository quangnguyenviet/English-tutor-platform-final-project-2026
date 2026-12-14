package com.mycompany.englishtutor.module.payment.api.request;

import lombok.Data;

import jakarta.validation.constraints.NotNull;

@Data
public class PaymentTransactionLinkRequest {
    @NotNull
    private Long paymentId;
}
