package com.mycompany.englishtutor.module.payment.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.payment.api.request.PaymentTransactionLinkRequest;
import com.mycompany.englishtutor.module.payment.api.response.PaymentTransactionEventResponse;
import com.mycompany.englishtutor.module.payment.api.response.PaymentTransactionResponse;
import com.mycompany.englishtutor.module.payment.service.PaymentTransactionAdminService;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.api.ApiResponse;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/admin/payment-transactions")
@RequiredArgsConstructor
public class PaymentTransactionAdminController {
    private final PaymentTransactionAdminService adminService;
    private final UserRepository userRepository;

    @GetMapping("/anomalies")
    public ResponseEntity<ApiResponse<PageResponse<PaymentTransactionResponse>>> anomalies(
            Authentication authentication, @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ok(adminService.anomalies(actor(authentication), page, size));
    }

    @PostMapping("/{transactionId}/link")
    public ResponseEntity<ApiResponse<PaymentTransactionResponse>> link(
            @PathVariable Long transactionId, @Valid @RequestBody PaymentTransactionLinkRequest request,
            Authentication authentication) {
        return ok(adminService.linkTransaction(actor(authentication), transactionId, request.getPaymentId()));
    }

    @GetMapping("/{transactionId}/timeline")
    public ResponseEntity<ApiResponse<List<PaymentTransactionEventResponse>>> timeline(
            @PathVariable Long transactionId, Authentication authentication) {
        adminService.anomalies(actor(authentication), 0, 1);
        return ok(adminService.transactionTimeline(transactionId));
    }

    @GetMapping("/counts")
    public ResponseEntity<ApiResponse<Map<String, Long>>> counts(Authentication authentication) {
        return ok(adminService.statusCounts(actor(authentication)));
    }

    private PaymentTransactionAdminService.Actor actor(Authentication authentication) {
        if (authentication == null || authentication.getName() == null)
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        var user = userRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new AppException(ErrorCode.UNAUTHENTICATED));
        return new PaymentTransactionAdminService.Actor(user.getId(), user.getRole());
    }

    private static <T> ResponseEntity<ApiResponse<T>> ok(T result) {
        return ResponseEntity.ok(ApiResponse.<T>builder().result(result).build());
    }
}
