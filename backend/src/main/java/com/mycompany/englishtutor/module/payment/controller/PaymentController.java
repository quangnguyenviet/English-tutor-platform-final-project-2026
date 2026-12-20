package com.mycompany.englishtutor.module.payment.controller;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import com.mycompany.englishtutor.module.payment.api.response.PaymentResponse;
import com.mycompany.englishtutor.module.payment.api.response.PaymentTransferResponse;
import com.mycompany.englishtutor.module.payment.api.response.PaymentTransactionResponse;
import com.mycompany.englishtutor.module.payment.api.response.PayosQrResponse;
import com.mycompany.englishtutor.module.payment.domain.enums.PayerType;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentStatus;
import com.mycompany.englishtutor.module.payment.service.PaymentTransactionService;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;
import com.mycompany.englishtutor.module.payment.service.PaymentService;
import com.mycompany.englishtutor.shared.api.ApiResponse;
import com.mycompany.englishtutor.shared.api.PageResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

/** API khoản phí PayOS; các API minh chứng thủ công đã bị loại bỏ. */
@Slf4j
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Payments - Phí nhận lớp", description = "Theo dõi khoản phí và trạng thái thanh toán PayOS")
public class PaymentController {
    private final PaymentService paymentService;
    private final PaymentTransactionService transactionService;
    private final UserRepository userRepository;

    @GetMapping("/tutor/payments")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Gia sư xem các khoản phí của mình", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<PageResponse<PaymentResponse>>> getMyPayments(
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        ResponseEntity<ApiResponse<PageResponse<PaymentResponse>>> response = ok(paymentService.getMyPayments(status, page, size));
        log.debug("Returning payments for tutor ID: {}", response);
        return ok(paymentService.getMyPayments(status, page, size));
    }

    @PostMapping("/tutor/payments/{paymentId}/payos-qr")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Tạo mã QR PayOS cho khoản phí")
    public ResponseEntity<ApiResponse<PayosQrResponse>> createPayosQr(@PathVariable Long paymentId,
            Authentication authentication) {
        return ok(transactionService.createQr(paymentId, currentUserId(authentication)));
    }

    @PostMapping("/tutor/payments/{paymentId}/sync")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Hỏi PayOS trạng thái mã đang chờ, dùng khi webhook chưa tới")
    public ResponseEntity<ApiResponse<Void>> sync(@PathVariable Long paymentId, Authentication authentication) {
        transactionService.syncPendingForTutor(paymentId, currentUserId(authentication));
        return ok(null);
    }

    @GetMapping("/tutor/payments/{paymentId}/transactions")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Gia sư xem lịch sử giao dịch của khoản phí")
    public ResponseEntity<ApiResponse<PageResponse<PaymentTransactionResponse>>> getTransactions(
            @PathVariable Long paymentId, Authentication authentication, @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        ResponseEntity<ApiResponse<PageResponse<PaymentTransactionResponse>>> response = ok(transactionService.findForPayment(paymentId, currentUserId(authentication), page, size));
        log.debug("Returning transactions for payment ID: {}", paymentId);
        return response;
    }

    @GetMapping("/payments")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ACCOUNTANT', 'ADMIN')")
    @Operation(summary = "Tìm khoản phí", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<PageResponse<PaymentResponse>>> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) PaymentStatus status,
            @RequestParam(required = false) YearMonth month,
            @RequestParam(required = false) Long tutorId,
            @RequestParam(required = false) PayerType payerType,
            @RequestParam(defaultValue = "false") boolean overdue,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate paidFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate paidTo,
            @RequestParam(defaultValue = "false") boolean byPayer,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ok(paymentService.search(keyword, status, month, tutorId, payerType, overdue, paidFrom, paidTo, byPayer, page, size));
    }

    @GetMapping("/payments/transfers")
    @PreAuthorize("hasAnyRole('ACCOUNTANT', 'ADMIN')")
    @Operation(summary = "Các lần chuyển tiền của những khoản phí", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<List<PaymentTransferResponse>>> transfers(@RequestParam List<Long> paymentIds) {
        return ok(paymentService.transfers(paymentIds));
    }

    @GetMapping("/payments/total")
    @PreAuthorize("hasAnyRole('ACCOUNTANT', 'ADMIN')")
    @Operation(summary = "Tổng tiền khoản phí theo trạng thái và ngày thu",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<BigDecimal>> total(
            @RequestParam(required = false) String keyword,
            @RequestParam PaymentStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate paidFrom,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate paidTo) {
        return ok(paymentService.total(keyword, status, paidFrom, paidTo));
    }

    @PostMapping("/payments/{id}/remind")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Nhắc người thanh toán đóng phí", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<Void>> remind(@PathVariable Long id) {
        paymentService.remind(id);
        return ok(null);
    }

    @GetMapping("/payments/{id}")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ACCOUNTANT', 'ADMIN', 'TUTOR')")
    @Operation(summary = "Xem chi tiết khoản phí", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<PaymentResponse>> getDetail(@PathVariable Long id) {
        return ok(paymentService.getDetail(id));
    }

    private Long currentUserId(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) throw new AppException(ErrorCode.UNAUTHENTICATED);
        return userRepository.findByUsername(authentication.getName())
                .map(user -> user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.UNAUTHENTICATED));
    }

    private static <T> ResponseEntity<ApiResponse<T>> ok(T result) {
        return ResponseEntity.ok(ApiResponse.<T>builder().result(result).build());
    }
}
