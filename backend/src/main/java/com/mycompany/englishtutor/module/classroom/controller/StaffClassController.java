package com.mycompany.englishtutor.module.classroom.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.classroom.api.response.StaffClassListItemResponse;
import com.mycompany.englishtutor.module.classroom.service.StaffClassService;
import com.mycompany.englishtutor.shared.api.ApiResponse;
import com.mycompany.englishtutor.shared.api.PageResponse;

import lombok.RequiredArgsConstructor;

/** API danh sách lớp học dành cho admin/lễ tân (menu "Quản lý lớp học"). */
@RestController
@RequestMapping("/api/v1/staff/classes")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('RECEPTIONIST', 'ADMIN')")
public class StaffClassController {

    private final StaffClassService staffClassService;

    @GetMapping
    public ResponseEntity<ApiResponse<PageResponse<StaffClassListItemResponse>>> list(
            @RequestParam String status,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ResponseEntity.ok(ApiResponse.<PageResponse<StaffClassListItemResponse>>builder()
                .result(staffClassService.list(status, q, page, size))
                .build());
    }

    @GetMapping("/counts")
    public ResponseEntity<ApiResponse<Map<String, Long>>> counts() {
        return ResponseEntity.ok(ApiResponse.<Map<String, Long>>builder().result(staffClassService.counts()).build());
    }
}
