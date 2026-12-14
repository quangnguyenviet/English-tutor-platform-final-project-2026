package com.mycompany.englishtutor.module.payment.controller;

import java.util.List;

import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.mycompany.englishtutor.module.payment.api.response.TutorPayoutResponse;
import com.mycompany.englishtutor.module.payment.service.TutorPayoutService;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.api.ApiResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Tag(name = "Payouts - Chi cho gia sư")
public class TutorPayoutController {
    private final TutorPayoutService payoutService;
    private final UserRepository userRepository;

    @GetMapping("/payouts")
    @PreAuthorize("hasAnyRole('ACCOUNTANT', 'ADMIN')")
    public ApiResponse<List<TutorPayoutResponse>> list(@RequestParam(defaultValue = "PENDING") String status) {
        return ok(payoutService.list(status));
    }

    @PostMapping(value = "/payouts/{id}/pay", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ACCOUNTANT', 'ADMIN')")
    public ApiResponse<TutorPayoutResponse> pay(
            @PathVariable Long id,
            @RequestParam(required = false) String recipientName,
            @RequestParam(required = false) String bankName,
            @RequestParam(required = false) String bankAccountNumber,
            @RequestPart(value = "file", required = false) MultipartFile file,
            Authentication authentication) {
        return ok(payoutService.pay(id, recipientName, bankName, bankAccountNumber, file, userId(authentication)));
    }

    @GetMapping("/tutor/payouts")
    @PreAuthorize("hasRole('TUTOR')")
    public ApiResponse<List<TutorPayoutResponse>> mine(Authentication authentication) {
        return ok(payoutService.listForTutor(userId(authentication)));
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
