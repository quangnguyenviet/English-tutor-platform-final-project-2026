package com.mycompany.englishtutor.module.classroom.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.classroom.api.response.StaffClassListItemResponse;
import com.mycompany.englishtutor.module.classroom.service.StaffClassService;
import com.mycompany.englishtutor.module.classroom.service.TrialReportReviewService;
import com.mycompany.englishtutor.shared.api.ApiResponse;
import com.mycompany.englishtutor.shared.api.PageResponse;

import io.swagger.v3.oas.annotations.Operation;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;

/** API danh sách lớp học dành cho admin/nhân viên hỗ trợ (menu "Quản lý lớp học"). */
@RestController
@RequestMapping("/api/v1/staff/classes")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
public class StaffClassController {

    private final StaffClassService staffClassService;
    private final TrialReportReviewService reviewService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<StaffClassListItemResponse>>> list(
            @RequestParam String status,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ResponseEntity.ok(ApiResponse.<PageResponse<StaffClassListItemResponse>>builder()
                .result(staffClassService.list(status, state, q, page, size))
                .build());
    }

    @GetMapping("/counts")
    public ResponseEntity<ApiResponse<Map<String, Long>>> counts() {
        return ResponseEntity.ok(ApiResponse.<Map<String, Long>>builder().result(staffClassService.counts()).build());
    }

    @PostMapping("/{classId}/trial-report/reject")
    @Operation(summary = "Không đồng ý báo cáo dạy thử thành công, kèm lý do")
    public ApiResponse<Void> rejectTrialReport(
            @PathVariable Long classId, @Valid @RequestBody RejectTrialReport request, HttpServletRequest http) {
        reviewService.reject(classId, request.reason().strip(), http);
        return ApiResponse.<Void>builder().message("Đã gửi phản hồi cho gia sư").build();
    }

    public record RejectTrialReport(
            @NotBlank(message = "Vui lòng nhập lý do") @Size(max = 500, message = "Lý do tối đa 500 ký tự") String reason) {}
}
