package com.mycompany.englishtutor.module.matching.api.response;

import java.util.Map;

import io.swagger.v3.oas.annotations.media.Schema;

/** Số đếm cho hộp thư lớp cần gia sư: khóa dạng {@code view:status}, ví dụ {@code mine:ACTIVE}. */
public record InboxSummaryResponse(
        @Schema(description = "Số đơn theo từng tab (mine, unassigned, all) và trạng thái") Map<String, Long> counts,
        @Schema(description = "Số đơn Chờ xử lý + Đang xử lý người xem đang giữ") int myLoad,
        @Schema(description = "Giới hạn số đơn một nhân viên hỗ trợ được giữ") int limit) {}
