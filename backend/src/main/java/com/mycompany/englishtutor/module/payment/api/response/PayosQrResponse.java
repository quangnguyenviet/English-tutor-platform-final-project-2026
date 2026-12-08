package com.mycompany.englishtutor.module.payment.api.response;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class PayosQrResponse {
    private Long transactionId;
    private String providerOrderCode;
    private BigDecimal amount;
    private OffsetDateTime expiresAt;
    private String checkoutUrl;
    private String qrCode;
    private String transferContent;
    private String bankBin;
    private String bankAccountNumber;
    private String bankAccountName;
}
