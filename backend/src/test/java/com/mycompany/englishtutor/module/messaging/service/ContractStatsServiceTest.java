package com.mycompany.englishtutor.module.messaging.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.time.OffsetDateTime;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.mycompany.englishtutor.module.messaging.api.ContractStatsResponse;
import com.mycompany.englishtutor.module.messaging.service.ContractStatsService.GroupBy;
import com.mycompany.englishtutor.module.messaging.service.ContractStatsService.Row;

class ContractStatsServiceTest {

    private static Row row(long tutorId, String status, String createdAt, Integer hoursToDecide,
            String reason, String classStatus) {
        OffsetDateTime created = OffsetDateTime.parse(createdAt);
        return new Row(tutorId, "Gia sư " + tutorId, status, created,
                hoursToDecide == null ? null : created.plusHours(hoursToDecide), reason, classStatus);
    }

    @Test
    void emptyDataHasNoRateAndNoResponseTime() {
        ContractStatsResponse stats = ContractStatsService.aggregate(List.of(), GroupBy.MONTH);

        assertEquals(0, stats.total());
        assertNull(stats.acceptanceRate());
        assertNull(stats.avgResponseHours());
    }

    @Test
    void acceptanceRateIgnoresPendingAndCancelled() {
        ContractStatsResponse stats = ContractStatsService.aggregate(List.of(
                row(1, "ACCEPTED", "2026-11-01T10:00:00Z", 2, null, "ACTIVE"),
                row(1, "REJECTED", "2026-11-02T10:00:00Z", 4, "Học phí cao", null),
                row(1, "EXPIRED", "2026-11-03T10:00:00Z", null, null, null),
                row(2, "ACCEPTED", "2026-11-04T10:00:00Z", 6, null, "TRIAL"),
                row(2, "PENDING", "2026-11-05T10:00:00Z", null, null, null),
                row(2, "CANCELLED", "2026-11-06T10:00:00Z", null, null, null)), GroupBy.MONTH);

        assertEquals(6, stats.total());
        assertEquals(50.0, stats.acceptanceRate());
        assertEquals(4.0, stats.avgResponseHours());
        assertEquals(2, stats.classesCreated());
        assertEquals(1, stats.officialClasses());
        assertEquals("Học phí cao", stats.rejectionReasons().get(0).reason());
        assertEquals(33.3, stats.tutors().get(0).acceptanceRate());
    }

    @Test
    void groupsMonthsByVietnamTime() {
        ContractStatsResponse stats = ContractStatsService.aggregate(List.of(
                row(1, "PENDING", "2026-10-31T18:00:00Z", null, null, null),
                row(1, "PENDING", "2026-10-31T10:00:00Z", null, null, null)), GroupBy.MONTH);

        assertEquals(List.of("2026-10", "2026-11"),
                stats.periods().stream().map(ContractStatsResponse.PeriodStat::period).toList());
    }

    @Test
    void groupsDaysByVietnamTime() {
        ContractStatsResponse stats = ContractStatsService.aggregate(
                List.of(row(1, "PENDING", "2026-10-31T18:00:00Z", null, null, null)), GroupBy.DAY);

        assertEquals("2026-11-01", stats.periods().get(0).period());
    }
}
