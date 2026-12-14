package com.mycompany.englishtutor.module.student.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.student.api.StaffStudentDtos.StudentDetail;
import com.mycompany.englishtutor.module.student.api.StaffStudentDtos.StudentListItem;
import com.mycompany.englishtutor.module.student.api.StaffStudentDtos.StudentStatusRequest;
import com.mycompany.englishtutor.module.student.service.StaffStudentService;
import com.mycompany.englishtutor.shared.api.ApiResponse;
import com.mycompany.englishtutor.shared.api.PageResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** Quản lý học sinh cho nhân viên hỗ trợ / admin (UC-REC-11). */
@RestController
@RequestMapping("/api/v1/staff/students")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
@Tag(name = "Staff - Student Management", description = "Danh sách, chi tiết, khóa/mở tài khoản học sinh")
public class StaffStudentController {

    private final StaffStudentService staffStudentService;

    @GetMapping
    @Operation(
            summary = "Danh sách học sinh có phân trang",
            description = "level: TIEU_HOC, THCS, THPT, KHAC. hasTutor: có lớp dạy thử / chính thức hay chưa.",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<PageResponse<StudentListItem>>> list(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String level,
            @RequestParam(required = false) Boolean hasTutor,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.<PageResponse<StudentListItem>>builder()
                .result(staffStudentService.list(keyword, level, hasTutor, page, size))
                .build());
    }

    @GetMapping("/{studentId:\\d+}")
    @Operation(summary = "Chi tiết học sinh kèm các lớp đang học", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<StudentDetail>> detail(@PathVariable Long studentId) {
        return ResponseEntity.ok(ApiResponse.<StudentDetail>builder()
                .result(staffStudentService.detail(studentId))
                .build());
    }

    @PatchMapping("/{studentId:\\d+}/status")
    @Operation(summary = "Ngưng hoạt động / kích hoạt lại tài khoản học sinh", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<Void>> updateStatus(
            @PathVariable Long studentId,
            @Valid @RequestBody StudentStatusRequest body,
            HttpServletRequest request) {
        staffStudentService.updateStatus(studentId, body.status(), request);
        return ResponseEntity.ok(ApiResponse.<Void>builder().build());
    }
}
