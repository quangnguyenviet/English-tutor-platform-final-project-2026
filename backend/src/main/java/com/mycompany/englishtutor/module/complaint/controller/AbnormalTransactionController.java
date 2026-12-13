package com.mycompany.englishtutor.module.complaint.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.mycompany.englishtutor.module.complaint.api.request.AbnormalCreateRequest;
import com.mycompany.englishtutor.module.complaint.api.request.ComplaintRejectRequest;
import com.mycompany.englishtutor.module.complaint.api.request.TransferInfoRequest;
import com.mycompany.englishtutor.module.complaint.api.response.AbnormalClassResponse;
import com.mycompany.englishtutor.module.complaint.api.response.AbnormalResponse;
import com.mycompany.englishtutor.module.complaint.domain.enums.AbnormalStatus;
import com.mycompany.englishtutor.module.complaint.service.AbnormalTransactionService;
import com.mycompany.englishtutor.shared.api.ApiResponse;
import com.mycompany.englishtutor.shared.api.PageResponse;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** API đơn giao dịch bất thường: Nhân viên hỗ trợ gửi, Kế toán xác minh. */
@RestController
@RequestMapping("/api/v1/abnormal-transactions")
@RequiredArgsConstructor
@Tag(name = "Abnormal transactions - Giao dịch bất thường")
@SecurityRequirement(name = "bearerAuth")
public class AbnormalTransactionController {

    private final AbnormalTransactionService service;

    @GetMapping("/classes")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<AbnormalClassResponse>>> classes(@RequestParam String phone) {
        return ok(service.findClasses(phone));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN', 'ACCOUNTANT')")
    public ResponseEntity<ApiResponse<PageResponse<AbnormalResponse>>> search(
            @RequestParam(required = false) List<AbnormalStatus> status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ok(service.search(status, page, size));
    }

    @GetMapping("/counts")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN', 'ACCOUNTANT')")
    public ResponseEntity<ApiResponse<Map<String, Long>>> counts() {
        return ok(service.counts());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN', 'ACCOUNTANT')")
    public ResponseEntity<ApiResponse<AbnormalResponse>> getDetail(@PathVariable Long id) {
        return ok(service.getDetail(id));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    public ResponseEntity<ApiResponse<AbnormalResponse>> create(@Valid @RequestBody AbnormalCreateRequest request) {
        return ok(service.create(request));
    }

    @PutMapping("/{id}/transfer-info")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    public ResponseEntity<ApiResponse<AbnormalResponse>> transferInfo(
            @PathVariable Long id, @Valid @RequestBody TransferInfoRequest request) {
        return ok(service.updateTransferInfo(id, request));
    }

    @PostMapping(value = "/{id}/confirm", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ACCOUNTANT', 'ADMIN')")
    public ResponseEntity<ApiResponse<AbnormalResponse>> confirm(
            @PathVariable Long id, @RequestPart(value = "file", required = false) MultipartFile file) {
        return ok(service.confirm(id, file));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('ACCOUNTANT', 'ADMIN')")
    public ResponseEntity<ApiResponse<AbnormalResponse>> reject(
            @PathVariable Long id, @Valid @RequestBody ComplaintRejectRequest request) {
        return ok(service.reject(id, request.getReason()));
    }

    private static <T> ResponseEntity<ApiResponse<T>> ok(T result) {
        return ResponseEntity.ok(ApiResponse.<T>builder().result(result).build());
    }
}
