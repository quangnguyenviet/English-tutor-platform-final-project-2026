package com.mycompany.englishtutor.module.matching.api.response;

import java.time.OffsetDateTime;

import io.swagger.v3.oas.annotations.media.Schema;

/** Một dòng lịch sử phân công và xử lý của đơn. */
@Schema(description = "Sự kiện phân công/xử lý đơn: AUTO_ASSIGN, CLAIM, RELEASE, START, TRANSFER")
public record ClassRequestEventResponse(
        String action, String actorName, String targetStaffName, OffsetDateTime createdAt) {}
