package com.mycompany.englishtutor.module.payment.controller;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.classroom.service.TrialReportReviewService;
import com.mycompany.englishtutor.module.payment.api.response.PayosQrResponse;
import com.mycompany.englishtutor.module.payment.api.response.TuitionResponse;
import com.mycompany.englishtutor.module.payment.service.ParentTuitionService;
import com.mycompany.englishtutor.module.payment.service.PaymentTransactionService;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.api.ApiResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

/** Học phí tháng đầu (lớp Online): lễ tân yêu cầu, phụ huynh đóng trên web hoặc qua link công khai. */
@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Payments - Học phí tháng đầu")
public class ParentTuitionController {
    private final ParentTuitionService tuitionService;
    private final PaymentTransactionService transactionService;
    private final UserRepository userRepository;
    private final TrialReportReviewService reviewService;

    @GetMapping("/staff/classes/{classId}/tuition")
    @PreAuthorize("hasAnyRole('RECEPTIONIST', 'ADMIN')")
    @Operation(summary = "Học phí tháng đầu của lớp; result rỗng khi lớp không thu")
    public ApiResponse<TuitionResponse> ofClass(@PathVariable Long classId) {
        return ok(tuitionService.findByClass(classId).orElse(null));
    }

    @PostMapping("/staff/classes/{classId}/tuition-request")
    @PreAuthorize("hasAnyRole('RECEPTIONIST', 'ADMIN')")
    @Operation(summary = "Yêu cầu phụ huynh đóng học phí sau dạy thử")
    public ApiResponse<TuitionResponse> request(
            @PathVariable Long classId,
            @RequestParam(required = false) Integer sessionsPerWeek,
            @RequestParam(required = false) BigDecimal pricePerSession,
            HttpServletRequest httpRequest) {
        reviewService.requireOperator(classId);
        return ok(tuitionService.request(classId, sessionsPerWeek, pricePerSession, httpRequest));
    }

    @PostMapping("/staff/classes/{classId}/tuition/payos-qr")
    @PreAuthorize("hasAnyRole('RECEPTIONIST', 'ADMIN')")
    @Operation(summary = "Mã QR học phí để lễ tân gửi phụ huynh; trùng mã phụ huynh đang thấy")
    public ApiResponse<PayosQrResponse> qrByClass(@PathVariable Long classId) {
        reviewService.requireOperator(classId);
        TuitionResponse tuition = tuitionService.findByClass(classId)
                .orElseThrow(() -> new AppException(ErrorCode.PARENT_TUITION_NOT_APPLICABLE));
        return ok(transactionService.createParentQr(tuition.getPaymentId(), "/pay/" + tuition.getToken()));
    }

    @GetMapping("/parent/tuition")
    @PreAuthorize("hasRole('PARENT')")
    public ApiResponse<List<TuitionResponse>> mine(Authentication authentication) {
        return ok(tuitionService.listForParent(userId(authentication)));
    }

    @PostMapping("/parent/tuition/{paymentId}/payos-qr")
    @PreAuthorize("hasRole('PARENT')")
    public ApiResponse<PayosQrResponse> myQr(@PathVariable Long paymentId, Authentication authentication) {
        tuitionService.requireOwnedByParent(paymentId, userId(authentication));
        return ok(transactionService.createParentQr(paymentId, "/parent/payments/" + paymentId));
    }

    @PostMapping("/parent/tuition/{paymentId}/sync")
    @PreAuthorize("hasRole('PARENT')")
    public ApiResponse<Void> sync(@PathVariable Long paymentId, Authentication authentication) {
        tuitionService.requireOwnedByParent(paymentId, userId(authentication));
        transactionService.syncPending(paymentId);
        return ok(null);
    }

    @PostMapping("/public/payments/{token}/sync")
    public ApiResponse<Void> syncByToken(@PathVariable String token) {
        transactionService.syncPending(tuitionService.findByToken(token).getPaymentId());
        return ok(null);
    }

    @PostMapping("/staff/classes/{classId}/tuition/sync")
    @PreAuthorize("hasAnyRole('RECEPTIONIST', 'ADMIN')")
    public ApiResponse<Void> syncByClass(@PathVariable Long classId) {
        tuitionService.findByClass(classId).ifPresent(t -> transactionService.syncPending(t.getPaymentId()));
        return ok(null);
    }

    @GetMapping("/public/payments/{token}")
    public ApiResponse<TuitionResponse> byToken(@PathVariable String token) {
        TuitionResponse tuition = tuitionService.findByToken(token);
        // Link công khai chỉ trả đủ để phụ huynh nhận ra khoản đóng, không kèm mã nội bộ.
        return ok(TuitionResponse.builder().className(tuition.getClassName()).studentName(tuition.getStudentName())
                .pricePerSession(tuition.getPricePerSession()).sessionsPerWeek(tuition.getSessionsPerWeek())
                .amount(tuition.getAmount()).status(tuition.getStatus()).paidAt(tuition.getPaidAt()).build());
    }

    @PostMapping("/public/payments/{token}/payos-qr")
    public ApiResponse<PayosQrResponse> qrByToken(@PathVariable String token) {
        Long paymentId = tuitionService.findByToken(token).getPaymentId();
        return ok(transactionService.createParentQr(paymentId, "/pay/" + token));
    }

    private Long userId(Authentication authentication) {
        if (authentication == null) throw new AppException(ErrorCode.UNAUTHENTICATED);
        return userRepository.findByUsername(authentication.getName())
                .map(user -> user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.UNAUTHENTICATED));
    }

    private static <T> ApiResponse<T> ok(T result) {
        return ApiResponse.<T>builder().result(result).build();
    }
}
