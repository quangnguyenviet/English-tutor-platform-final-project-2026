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

    /** GET /classes?phone=: nhân viên tra các lớp của phụ huynh theo số điện thoại để chọn lớp khi lập đơn giao dịch bất thường. */
    @GetMapping("/classes")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<AbnormalClassResponse>>> classes(@RequestParam String phone) {
        return ok(service.findClasses(phone));
    }

    /** GET (gốc): danh sách đơn giao dịch bất thường theo tab, phân trang. */
    @GetMapping
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN', 'ACCOUNTANT')")
    public ResponseEntity<ApiResponse<PageResponse<AbnormalResponse>>> search(
            @RequestParam(required = false) List<AbnormalStatus> status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ok(service.search(status, page, size));
    }

    /** GET /counts: số đơn theo từng trạng thái. */
    @GetMapping("/counts")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN', 'ACCOUNTANT')")
    public ResponseEntity<ApiResponse<Map<String, Long>>> counts() {
        return ok(service.counts());
    }

    /** GET /{id}: chi tiết một đơn. */
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN', 'ACCOUNTANT')")
    public ResponseEntity<ApiResponse<AbnormalResponse>> getDetail(@PathVariable Long id) {
        return ok(service.getDetail(id));
    }

    /** POST (gốc): nhân viên gửi đơn (PENDING) khi phụ huynh chuyển nhầm/chuyển thừa tiền. */
    @PostMapping
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    public ResponseEntity<ApiResponse<AbnormalResponse>> create(@Valid @RequestBody AbnormalCreateRequest request) {
        return ok(service.create(request));
    }

    /** PUT /{id}/transfer-info: nhân viên sửa tài khoản nhận sau khi Kế toán trả khoản hoàn lại (NEEDS_INFO -> AWAITING_REFUND). */
    @PutMapping("/{id}/transfer-info")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    public ResponseEntity<ApiResponse<AbnormalResponse>> transferInfo(
            @PathVariable Long id, @Valid @RequestBody TransferInfoRequest request) {
        return ok(service.updateTransferInfo(id, request));
    }

    /** POST /{id}/confirm (multipart): Kế toán xác minh giao dịch có thật và nộp biên lai xác minh; đơn sang AWAITING_REFUND và sinh khoản chuyển ABNORMAL_REFUND (PENDING) để Kế toán hoàn ở trang Hoàn tiền. */
    @PostMapping(value = "/{id}/confirm", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('ACCOUNTANT', 'ADMIN')")
    public ResponseEntity<ApiResponse<AbnormalResponse>> confirm(
            @PathVariable Long id, @RequestPart(value = "file", required = false) MultipartFile file) {
        return ok(service.confirm(id, file));
    }

    /** POST /{id}/reject: Kế toán từ chối đơn (không phải giao dịch bất thường): PENDING -> REJECTED, bắt buộc có lý do, không sinh khoản hoàn. */
    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('ACCOUNTANT', 'ADMIN')")
    public ResponseEntity<ApiResponse<AbnormalResponse>> reject(
            @PathVariable Long id, @Valid @RequestBody ComplaintRejectRequest request) {
        return ok(service.reject(id, request.getReason()));
    }

    /** Hàm gói kết quả vào ApiResponse rồi trả HTTP 200. */
    private static <T> ResponseEntity<ApiResponse<T>> ok(T result) {
        return ResponseEntity.ok(ApiResponse.<T>builder().result(result).build());
    }
}
