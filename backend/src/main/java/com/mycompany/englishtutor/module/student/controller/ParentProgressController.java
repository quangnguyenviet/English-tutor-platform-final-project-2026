package com.mycompany.englishtutor.module.student.controller;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.student.api.ParentProgressDtos.Child;
import com.mycompany.englishtutor.module.student.service.ParentProgressService;
import com.mycompany.englishtutor.shared.api.ApiResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/parent")
@RequiredArgsConstructor
@PreAuthorize("hasRole('PARENT')")
@Tag(name = "Parent", description = "Tiến độ học của con")
public class ParentProgressController {
    private final ParentProgressService progressService;

    @GetMapping("/progress")
    @Operation(summary = "Nhật ký dạy học và điểm bài kiểm tra của các con",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ApiResponse<List<Child>> progress() {
        return ApiResponse.<List<Child>>builder().result(progressService.listProgress()).build();
    }
}
