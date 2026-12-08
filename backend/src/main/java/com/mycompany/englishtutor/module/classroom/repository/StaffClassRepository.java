package com.mycompany.englishtutor.module.classroom.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.mycompany.englishtutor.shared.util.TrialContactLock;
import com.mycompany.englishtutor.module.classroom.api.response.StaffClassListItemResponse;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Truy vấn danh sách lớp cho admin/lễ tân (không giới hạn theo gia sư). */
@Repository
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class StaffClassRepository {

    private static final String SELECT = """
            SELECT c.id AS class_id,
                   c.class_name,
                   c.status,
                   c.teaching_mode,
                   c.price_per_session,
                   c.created_at,
                   c.active_from,
                   c.trial_date,
                   c.trial_start_time,
                   c.trial_end_time,
                   su.full_name AS student_name,
                   tu.full_name AS tutor_name,
                   EXISTS (SELECT 1 FROM trial_reports tr WHERE tr.class_id = c.id AND
                   """ + TrialContactLock.notRejected("tr") + """
                   ) AS has_trial_report,
                   (SELECT tr.outcome FROM trial_reports tr WHERE tr.class_id = c.id AND
                   """ + TrialContactLock.notRejected("tr") + """
                    ORDER BY tr.created_at DESC, tr.id DESC LIMIT 1) AS trial_report_outcome,
                   (SELECT CASE WHEN p.amount IS NULL THEN 'AWAITING_APPROVAL' ELSE p.status END FROM payments p
                     WHERE p.class_id = c.id AND p.payer_type = 'PARENT' AND p.status <> 'CANCELLED'
                     ORDER BY p.id DESC LIMIT 1) AS tuition_status,
                   c.sessions_per_week,
                   c.class_request_id,
                   (SELECT string_agg(
                               CASE cs.day_of_week WHEN 7 THEN 'CN' ELSE 'T' || (cs.day_of_week + 1) END
                               || ' ' || to_char(cs.start_time, 'HH24:MI') || '-' || to_char(cs.end_time, 'HH24:MI'),
                               ', ' ORDER BY cs.day_of_week, cs.start_time)
                      FROM class_schedules cs
                     WHERE cs.class_id = c.id
                       AND (cs.valid_to IS NULL OR cs.valid_to >= CURRENT_DATE)) AS schedule_summary
            FROM classes c
            JOIN users su ON su.id = c.student_id
            LEFT JOIN users tu ON tu.id = c.tutor_id
            """;

    private static final String SEARCH_FILTER = """
             AND (c.class_name ILIKE ? OR su.full_name ILIKE ? OR tu.full_name ILIKE ?)
            """;

    JdbcTemplate jdbcTemplate;

    public List<StaffClassListItemResponse> findByStatus(String status, String keyword, int page, int size) {
        List<Object> params = new ArrayList<>();
        params.add(status);
        String sql = SELECT + " WHERE c.status = ?" + appendSearch(keyword, params)
                + " ORDER BY c.created_at DESC, c.id DESC LIMIT ? OFFSET ?";
        params.add(size);
        params.add((long) page * size);
        return jdbcTemplate.query(sql, (rs, i) -> mapRow(rs), params.toArray());
    }

    public long countByStatus(String status, String keyword) {
        List<Object> params = new ArrayList<>();
        params.add(status);
        String sql = """
                SELECT COUNT(*) FROM classes c
                JOIN users su ON su.id = c.student_id
                LEFT JOIN users tu ON tu.id = c.tutor_id
                WHERE c.status = ?
                """ + appendSearch(keyword, params);
        Long total = jdbcTemplate.queryForObject(sql, Long.class, params.toArray());
        return total == null ? 0 : total;
    }

    /** Số lớp theo từng trạng thái (luôn có đủ các khóa TRIAL, ACTIVE, TRIAL_FAIL). */
    public Map<String, Long> countAllStatuses() {
        Map<String, Long> counts = new LinkedHashMap<>();
        counts.put("TRIAL", 0L);
        counts.put("ACTIVE", 0L);
        counts.put("TRIAL_FAIL", 0L);
        jdbcTemplate.query("SELECT status, COUNT(*) AS total FROM classes GROUP BY status",
                rs -> {
                    counts.put(rs.getString("status"), rs.getLong("total"));
                });
        return counts;
    }

    private String appendSearch(String keyword, List<Object> params) {
        if (keyword == null || keyword.isBlank()) {
            return "";
        }
        String like = "%" + keyword.trim() + "%";
        params.add(like);
        params.add(like);
        params.add(like);
        return SEARCH_FILTER;
    }

    private StaffClassListItemResponse mapRow(ResultSet rs) throws SQLException {
        return StaffClassListItemResponse.builder()
                .classId(rs.getLong("class_id"))
                .className(rs.getString("class_name"))
                .status(rs.getString("status"))
                .teachingMode(rs.getString("teaching_mode"))
                .pricePerSession(rs.getBigDecimal("price_per_session"))
                .studentName(rs.getString("student_name"))
                .tutorName(rs.getString("tutor_name"))
                .createdAt(rs.getObject("created_at", OffsetDateTime.class))
                .activeFrom(rs.getObject("active_from", LocalDate.class))
                .trialDate(rs.getObject("trial_date", LocalDate.class))
                .trialStartTime(rs.getObject("trial_start_time", LocalTime.class))
                .trialEndTime(rs.getObject("trial_end_time", LocalTime.class))
                .hasTrialReport(rs.getBoolean("has_trial_report"))
                .trialReportOutcome(rs.getString("trial_report_outcome"))
                .tuitionStatus(rs.getString("tuition_status"))
                .sessionsPerWeek(rs.getObject("sessions_per_week", Integer.class))
                .classRequestId(rs.getObject("class_request_id", Long.class))
                .scheduleSummary(rs.getString("schedule_summary"))
                .build();
    }
}
