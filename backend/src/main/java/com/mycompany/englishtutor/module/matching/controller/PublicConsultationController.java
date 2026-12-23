package com.mycompany.englishtutor.module.matching.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.matching.api.request.ConsultationRequest;
import com.mycompany.englishtutor.module.matching.service.ConsultationService;
import com.mycompany.englishtutor.shared.api.ApiResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/**
 * [A2 - Khách] Controller công khai nhận yêu cầu tư vấn tìm gia sư; không cần đăng nhập.
 * Mỗi yêu cầu được lưu thành một dòng class_requests (nguồn CONSULTATION), không có bảng riêng.
 */
@RestController
@RequestMapping("/api/v1/public/consultations")
@RequiredArgsConstructor
@Tag(name = "Public Consultations", description = "Yêu cầu tư vấn tìm gia sư")
public class PublicConsultationController {

    private final ConsultationService consultationService;

    /**
     * POST /api/v1/public/consultations: Khách gửi họ tên + số điện thoại để trung tâm gọi lại.
     * @Valid kiểm tra định dạng DTO (ConsultationRequest) trước khi vào Service. Thành công trả HTTP 201 kèm thông điệp tiếng Việt, không có dữ liệu trả về.
     */
    @PostMapping
    @Operation(summary = "Gửi họ tên và số điện thoại để trung tâm gọi lại tư vấn")
    public ResponseEntity<ApiResponse<Void>> submit(@Valid @RequestBody ConsultationRequest request) {
        consultationService.submit(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.<Void>builder().message("Đã nhận yêu cầu, trung tâm sẽ gọi lại cho bạn").build());
    }
}
