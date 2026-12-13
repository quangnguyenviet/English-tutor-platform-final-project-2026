package com.mycompany.englishtutor.module.messaging.service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.messaging.api.ContractStatsResponse;
import com.mycompany.englishtutor.module.messaging.api.ContractStatsResponse.PeriodStat;
import com.mycompany.englishtutor.module.messaging.api.ContractStatsResponse.ReasonStat;
import com.mycompany.englishtutor.module.messaging.api.ContractStatsResponse.TutorStat;

import lombok.RequiredArgsConstructor;

/** Tổng hợp đề xuất lớp học (bảng contracts) theo ngày gửi, giờ Việt Nam. */
@Service
@RequiredArgsConstructor
public class ContractStatsService {

    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final int TOP_LIMIT = 10;

    /** Lớp đã qua dạy thử, kể cả lớp đang bị khóa vì chưa đóng học phí. */
    private static final Set<String> OFFICIAL_CLASS_STATUSES = Set.of("ACTIVE", "LOCKED", "COMPLETED");

    private static final String SELECT = """
            SELECT p.tutor_id, u.full_name AS tutor_name, p.status, p.created_at, p.decided_at,
                   p.rejection_reason, c.status AS class_status
            FROM contracts p
            JOIN users u ON u.id = p.tutor_id
            LEFT JOIN classes c ON c.contract_id = p.id
            WHERE 1 = 1""";

    /** Độ chia của biểu đồ. */
    public enum GroupBy { DAY, MONTH }

    record Row(Long tutorId, String tutorName, String status, OffsetDateTime createdAt, OffsetDateTime decidedAt,
            String rejectionReason, String classStatus) {}

    private final JdbcTemplate jdbcTemplate;

    private static String periodOf(OffsetDateTime createdAt, GroupBy groupBy) {
        LocalDate date = createdAt.atZoneSameInstant(ZONE).toLocalDate();
        return groupBy == GroupBy.DAY ? date.toString() : YearMonth.from(date).toString();
    }

    /** {@code from} và {@code to} tính cả hai đầu; null nghĩa là không giới hạn. */
    @Transactional(readOnly = true)
    public ContractStatsResponse stats(LocalDate from, LocalDate to, GroupBy groupBy) {
        StringBuilder sql = new StringBuilder(SELECT);
        List<Object> args = new ArrayList<>();
        if (from != null) {
            sql.append(" AND p.created_at >= ?");
            args.add(from.atStartOfDay(ZONE).toOffsetDateTime());
        }
        if (to != null) {
            sql.append(" AND p.created_at < ?");
            args.add(to.plusDays(1).atStartOfDay(ZONE).toOffsetDateTime());
        }
        List<Row> rows = jdbcTemplate.query(sql.toString(), (rs, i) -> new Row(
                rs.getLong("tutor_id"),
                rs.getString("tutor_name"),
                rs.getString("status"),
                rs.getObject("created_at", OffsetDateTime.class),
                rs.getObject("decided_at", OffsetDateTime.class),
                rs.getString("rejection_reason"),
                rs.getString("class_status")), args.toArray());
        return aggregate(rows, groupBy);
    }

    static ContractStatsResponse aggregate(List<Row> rows, GroupBy groupBy) {
        var responseHours = rows.stream()
                .filter(r -> r.decidedAt() != null && ("ACCEPTED".equals(r.status()) || "REJECTED".equals(r.status())))
                .mapToDouble(r -> Duration.between(r.createdAt(), r.decidedAt()).toMinutes() / 60.0)
                .average();

        List<PeriodStat> periods = rows.stream()
                .collect(Collectors.groupingBy(
                        r -> periodOf(r.createdAt(), groupBy),
                        TreeMap::new, Collectors.toList()))
                .entrySet().stream()
                .map(e -> new PeriodStat(e.getKey(), e.getValue().size(),
                        count(e.getValue(), "PENDING"), count(e.getValue(), "ACCEPTED"),
                        count(e.getValue(), "REJECTED"), count(e.getValue(), "CANCELLED"),
                        count(e.getValue(), "EXPIRED")))
                .toList();

        List<TutorStat> tutors = rows.stream()
                .collect(Collectors.groupingBy(Row::tutorId))
                .entrySet().stream()
                .map(e -> new TutorStat(e.getKey(), e.getValue().get(0).tutorName(), e.getValue().size(),
                        count(e.getValue(), "ACCEPTED"), acceptanceRate(e.getValue()), classes(e.getValue())))
                .sorted(Comparator.comparingInt(TutorStat::total).reversed()
                        .thenComparing(TutorStat::tutorId))
                .limit(TOP_LIMIT)
                .toList();

        List<ReasonStat> reasons = rows.stream()
                .filter(r -> "REJECTED".equals(r.status()))
                .map(Row::rejectionReason)
                .filter(Objects::nonNull)
                .map(String::strip)
                .filter(s -> !s.isEmpty())
                .collect(Collectors.groupingBy(Function.identity(), Collectors.counting()))
                .entrySet().stream()
                .sorted(Map.Entry.<String, Long>comparingByValue().reversed()
                        .thenComparing(Map.Entry.comparingByKey()))
                .limit(TOP_LIMIT)
                .map(e -> new ReasonStat(e.getKey(), e.getValue().intValue()))
                .toList();

        return new ContractStatsResponse(
                rows.size(),
                count(rows, "PENDING"), count(rows, "ACCEPTED"), count(rows, "REJECTED"),
                count(rows, "CANCELLED"), count(rows, "EXPIRED"),
                acceptanceRate(rows),
                responseHours.isPresent() ? round(responseHours.getAsDouble()) : null,
                classes(rows),
                (int) rows.stream().filter(r -> r.classStatus() != null
                        && OFFICIAL_CLASS_STATUSES.contains(r.classStatus())).count(),
                periods, tutors, reasons);
    }

    private static int count(List<Row> rows, String status) {
        return (int) rows.stream().filter(r -> status.equals(r.status())).count();
    }

    private static int classes(List<Row> rows) {
        return (int) rows.stream().filter(r -> r.classStatus() != null).count();
    }

    /** Không tính đề xuất còn chờ và đề xuất gia sư tự hủy. */
    private static Double acceptanceRate(List<Row> rows) {
        int accepted = count(rows, "ACCEPTED");
        int decided = accepted + count(rows, "REJECTED") + count(rows, "EXPIRED");
        return decided == 0 ? null : round(accepted * 100.0 / decided);
    }

    private static double round(double value) {
        return Math.round(value * 10) / 10.0;
    }
}
