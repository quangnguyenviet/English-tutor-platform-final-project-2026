package com.mycompany.englishtutor.module.tutor.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.tutor.api.request.TutorBankAccountRequest;
import com.mycompany.englishtutor.module.tutor.api.response.TutorBankAccountResponse;
import com.mycompany.englishtutor.module.tutor.service.TutorBankAccountService;
import com.mycompany.englishtutor.shared.api.ApiResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/tutors/me/bank-account")
@RequiredArgsConstructor
@Tag(name = "Tutor Bank Account", description = "Tài khoản nhận tiền của gia sư")
public class TutorBankAccountController {

    private final TutorBankAccountService service;

    @GetMapping
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Tài khoản nhận tiền của tôi", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<TutorBankAccountResponse>> get() {
        return ok(service.getMine());
    }

    @PutMapping
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Nhập hoặc sửa tài khoản nhận tiền", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<TutorBankAccountResponse>> update(
            @Valid @RequestBody TutorBankAccountRequest request) {
        return ok(service.updateMine(request));
    }

    private static <T> ResponseEntity<ApiResponse<T>> ok(T result) {
        return ResponseEntity.ok(ApiResponse.<T>builder().result(result).build());
    }
}
