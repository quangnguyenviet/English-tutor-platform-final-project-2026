package com.mycompany.englishtutor.module.messaging.controller;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.messaging.api.ContractStatsResponse;
import com.mycompany.englishtutor.module.messaging.service.ContractStatsService;
import com.mycompany.englishtutor.module.messaging.service.ContractStatsService.GroupBy;
import com.mycompany.englishtutor.shared.api.ApiResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/admin/contracts")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin - Thống kê hợp đồng", description = "Số liệu hợp đồng cho Quản trị viên")
public class AdminContractController {

    private final ContractStatsService statsService;

    @GetMapping("/stats")
    @Operation(summary = "Thống kê hợp đồng theo khoảng ngày gửi",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ApiResponse<ContractStatsResponse> stats(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "MONTH") GroupBy groupBy) {
        return ApiResponse.<ContractStatsResponse>builder().result(statsService.stats(from, to, groupBy)).build();
    }
}
