package com.mycompany.englishtutor.module.payment.controller;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.payment.gateway.PayosGateway;
import com.mycompany.englishtutor.module.payment.service.PaymentTransactionService;
import com.mycompany.englishtutor.shared.api.ApiResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/webhooks/payos")
@RequiredArgsConstructor
@Slf4j
public class PayosWebhookController {
    private final PayosGateway payosGateway;
    private final PaymentTransactionService transactionService;

    @PostMapping
    public ResponseEntity<ApiResponse<String>> receive(@RequestBody String rawBody) {
        log.info("Received Payos webhook: rawBody={}", rawBody);
        PayosGateway.WebhookNotification notification = payosGateway.verifyAndParseWebhook(rawBody);
        transactionService.handleWebhook(notification);
        return ResponseEntity.ok(ApiResponse.<String>builder().result("OK").build());
    }
}
