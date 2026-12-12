package com.mycompany.englishtutor.module.messaging.api;

import java.util.List;

/**
 * Thống kê đề xuất lớp học cho Quản trị viên.
 * {@code acceptanceRate} (0–100) và {@code avgResponseHours} là null khi chưa có đề xuất nào đủ điều kiện tính.
 */
public record ProposalStatsResponse(
        int total,
        int pending,
        int accepted,
        int rejected,
        int cancelled,
        int expired,
        Double acceptanceRate,
        Double avgResponseHours,
        int classesCreated,
        int officialClasses,
        List<PeriodStat> periods,
        List<TutorStat> tutors,
        List<ReasonStat> rejectionReasons) {

    /** {@code period} dạng yyyy-MM-dd hoặc yyyy-MM (theo {@code groupBy}), giờ Việt Nam. */
    public record PeriodStat(String period, int total, int pending, int accepted, int rejected, int cancelled, int expired) {}

    public record TutorStat(Long tutorId, String tutorName, int total, int accepted, Double acceptanceRate, int classesCreated) {}

    public record ReasonStat(String reason, int count) {}
}
