package com.mycompany.englishtutor.module.messaging.controller;

import java.time.LocalDate;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.messaging.api.ProposalStatsResponse;
import com.mycompany.englishtutor.module.messaging.service.ProposalStatsService;
import com.mycompany.englishtutor.module.messaging.service.ProposalStatsService.GroupBy;
import com.mycompany.englishtutor.shared.api.ApiResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/v1/admin/proposals")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin - Thống kê hợp đồng", description = "Số liệu hợp đồng cho Quản trị viên")
public class AdminProposalController {

    private final ProposalStatsService statsService;

    @GetMapping("/stats")
    @Operation(summary = "Thống kê hợp đồng theo khoảng ngày gửi",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ApiResponse<ProposalStatsResponse> stats(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "MONTH") GroupBy groupBy) {
        return ApiResponse.<ProposalStatsResponse>builder().result(statsService.stats(from, to, groupBy)).build();
    }
}
