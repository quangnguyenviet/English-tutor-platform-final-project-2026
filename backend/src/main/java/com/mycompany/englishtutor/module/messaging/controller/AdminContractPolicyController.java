package com.mycompany.englishtutor.module.messaging.controller;

import java.util.List;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.messaging.api.ContractPolicyDtos.ContractPolicyContentRequest;
import com.mycompany.englishtutor.module.messaging.service.ContractPolicyService;
import com.mycompany.englishtutor.module.messaging.service.ContractPolicyService.PolicyVersion;
import com.mycompany.englishtutor.shared.api.ApiResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** Admin sửa nội dung điều khoản hợp đồng — lưu là có hiệu lực ngay cho hợp đồng tiếp theo. */
@RestController
@RequestMapping("/api/v1/admin/contract-policy")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin - Chính sách hợp đồng", description = "Quản lý nội dung điều khoản hợp đồng")
public class AdminContractPolicyController {

    private static final String BEARER = "bearerAuth";

    private final ContractPolicyService policyService;

    @GetMapping("/history")
    @Operation(summary = "Lịch sử các version chính sách hợp đồng, mới nhất trước", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<List<PolicyVersion>> history() {
        return ApiResponse.<List<PolicyVersion>>builder().result(policyService.listHistory()).build();
    }

    @PostMapping
    @Operation(summary = "Tạo version chính sách hợp đồng mới (không sửa version cũ, có hiệu lực ngay)",
            security = @SecurityRequirement(name = BEARER))
    public ApiResponse<PolicyVersion> create(@Valid @RequestBody ContractPolicyContentRequest request, HttpServletRequest http) {
        return ApiResponse.<PolicyVersion>builder()
                .message("Đã lưu chính sách hợp đồng mới")
                .result(policyService.createVersion(request, http))
                .build();
    }
}
