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

/**
 * Truy vấn danh sách lớp cho admin/nhân viên hỗ trợ (không giới hạn theo gia sư), chia 3 nhóm:
 * <ul>
 *   <li>{@code TRIAL}: lớp đang dạy thử, gồm cả lớp {@code TRIAL_FAIL} còn việc chờ nhân viên hỗ trợ xử lý;</li>
 *   <li>{@code ACTIVE}: lớp học chính thức;</li>
 *   <li>{@code CANCELLED}: lớp bị hủy thật (bỏ qua lớp cũ bị đóng do ghép lại gia sư khác).</li>
 * </ul>
 */
@Repository
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class StaffClassRepository {

    public static final String GROUP_TRIAL = "TRIAL";
    public static final String GROUP_ACTIVE = "ACTIVE";
    public static final String GROUP_CANCELLED = "CANCELLED";

    private static final String BASE = """
            SELECT c.id AS class_id,
                   c.class_name,
                   c.status,
                   c.teaching_mode,
                   c.price_per_session,
                   c.created_at,
                   c.updated_at,
                   c.active_from,
                   c.trial_date,
                   c.trial_start_time,
                   c.trial_end_time,
                   (SELECT COUNT(*) FROM contract_schedule_slots s WHERE s.contract_id = c.contract_id) AS sessions_per_week,
                   ca.class_request_id,
                   su.full_name AS student_name,
                   su.phone AS student_phone,
                   tu.full_name AS tutor_name,
                   tu.phone AS tutor_phone,
                   pu.full_name AS parent_name,
                   pu.phone AS parent_phone,
                   cr.address AS address,
                   COALESCE(NULLIF(cr.cancel_reason, ''), rp.note) AS cancel_reason,
                   rp.id IS NOT NULL AS has_trial_report,
                   rp.outcome AS trial_report_outcome,
                   rp.note AS trial_report_note,
                   rp.created_at AS trial_report_at,
                   tk.id AS open_task_id,
                   (SELECT CASE WHEN p.amount IS NULL THEN 'AWAITING_APPROVAL' ELSE p.status END FROM payments p
                     WHERE p.class_id = c.id AND p.payer_type = 'PARENT' AND p.status <> 'CANCELLED'
                     ORDER BY p.id DESC LIMIT 1) AS tuition_status,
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
            LEFT JOIN contracts ctr ON ctr.id = c.contract_id
            LEFT JOIN chat_rooms room ON room.id = ctr.room_id
            LEFT JOIN class_applications ca ON ca.id = room.class_application_id
            LEFT JOIN class_requests cr ON cr.id = ca.class_request_id
            LEFT JOIN users pu ON pu.id = cr.parent_id
            LEFT JOIN LATERAL (
                SELECT tr.id, tr.outcome, tr.note, tr.created_at FROM trial_reports tr
                 WHERE tr.class_id = c.id AND
            """ + TrialContactLock.notRejected("tr") + """
                 ORDER BY tr.created_at DESC, tr.id DESC LIMIT 1) rp ON TRUE
            LEFT JOIN LATERAL (
                SELECT t.id FROM trial_report_tasks t
                 WHERE t.trial_report_id = rp.id AND t.status <> 'RESOLVED'
                 ORDER BY t.id DESC LIMIT 1) tk ON TRUE
            """;

    /** Điều kiện của từng nhóm, áp lên bảng {@code classes c}. */
    private static final Map<String, String> SCOPES = Map.of(
            GROUP_TRIAL, "(c.status = 'TRIAL' OR (c.status = 'TRIAL_FAIL' AND tk.id IS NOT NULL))",
            GROUP_ACTIVE, "c.status = 'ACTIVE'",
            // Ghép lại gia sư khác cũng đóng lớp cũ (đơn chuyển REMATCH / mở lại) — đó không phải hủy lớp.
            GROUP_CANCELLED, """
                    c.status = 'CANCELLED' AND (ca.class_request_id IS NULL OR cr.status = 'CANCELLED'
                        OR (cr.status = 'MATCHED' AND NOT EXISTS (
                            SELECT 1 FROM classes n
                            JOIN contracts nctr ON nctr.id = n.contract_id
                            JOIN chat_rooms nroom ON nroom.id = nctr.room_id
                            JOIN class_applications nca ON nca.id = nroom.class_application_id
                            WHERE nca.class_request_id = ca.class_request_id AND n.id > c.id)))
                    """);

    /**
     * Trạng thái con của lớp dạy thử. Báo thất bại (TRIAL_FAIL) và báo thành công chưa duyệt học phí đều
     * chờ nhân viên hỗ trợ xác nhận; quá 24 giờ sau khi kết thúc buổi dạy thử mà chưa báo cáo là báo cáo muộn.
     */
    private static final String TRIAL_STATE = """
            CASE WHEN b.status NOT IN ('TRIAL', 'TRIAL_FAIL') THEN NULL
                 WHEN b.status = 'TRIAL_FAIL' THEN 'AWAITING'
                 WHEN b.trial_report_outcome = 'SUCCESS'
                      AND (b.tuition_status IS NULL OR b.tuition_status = 'AWAITING_APPROVAL') THEN 'AWAITING'
                 WHEN b.trial_report_outcome = 'SUCCESS' THEN 'TUITION'
                 WHEN b.trial_date IS NOT NULL AND b.trial_end_time IS NOT NULL
                      AND b.trial_date + b.trial_end_time
                          < (NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh') - INTERVAL '24 hours' THEN 'LATE'
                 ELSE 'NOT_REPORTED' END
            """;

    private static final String CANCEL_STAGE =
            "CASE WHEN b.status <> 'CANCELLED' THEN NULL WHEN b.active_from IS NULL THEN 'TRIAL' ELSE 'ACTIVE' END";

    private static final Map<String, String> ORDERS = Map.of(
            GROUP_TRIAL, """
                    CASE x.trial_state WHEN 'AWAITING' THEN 0 WHEN 'LATE' THEN 1 WHEN 'TUITION' THEN 2 ELSE 3 END,
                    x.trial_report_at ASC NULLS LAST, x.trial_date ASC NULLS LAST, x.class_id DESC
                    """,
            GROUP_ACTIVE, "x.active_from DESC NULLS LAST, x.class_id DESC",
            GROUP_CANCELLED, "x.updated_at DESC, x.class_id DESC");

    private static final String SEARCH_FILTER =
            " AND (x.class_name ILIKE ? OR x.student_name ILIKE ? OR x.tutor_name ILIKE ?)";

    JdbcTemplate jdbcTemplate;

    /**
     * @param group TRIAL | ACTIVE | CANCELLED
     * @param subState với TRIAL là trạng thái con (NOT_REPORTED, LATE, AWAITING, TUITION);
     *                 với CANCELLED là giai đoạn bị hủy (TRIAL, ACTIVE); null = tất cả
     */
    public List<StaffClassListItemResponse> find(String group, String subState, String keyword, int page, int size) {
        List<Object> params = new ArrayList<>();
        String sql = "SELECT * FROM " + scoped(group) + " WHERE TRUE" + appendFilters(group, subState, keyword, params)
                + " ORDER BY " + ORDERS.get(group) + " LIMIT ? OFFSET ?";
        params.add(size);
        params.add((long) page * size);
        return jdbcTemplate.query(sql, (rs, i) -> mapRow(rs), params.toArray());
    }

    public long count(String group, String subState, String keyword) {
        List<Object> params = new ArrayList<>();
        String sql = "SELECT COUNT(*) FROM " + scoped(group) + " WHERE TRUE"
                + appendFilters(group, subState, keyword, params);
        Long total = jdbcTemplate.queryForObject(sql, Long.class, params.toArray());
        return total == null ? 0 : total;
    }

    /**
     * Số lớp từng nhóm và từng trạng thái con: TRIAL, TRIAL_NOT_REPORTED, TRIAL_LATE, TRIAL_AWAITING,
     * TRIAL_TUITION, ACTIVE, CANCELLED, CANCELLED_TRIAL, CANCELLED_ACTIVE (luôn đủ khóa).
     */
    public Map<String, Long> counts() {
        Map<String, Long> counts = new LinkedHashMap<>();
        for (String key : List.of("TRIAL", "TRIAL_NOT_REPORTED", "TRIAL_LATE", "TRIAL_AWAITING", "TRIAL_TUITION",
                "ACTIVE", "CANCELLED", "CANCELLED_TRIAL", "CANCELLED_ACTIVE")) {
            counts.put(key, 0L);
        }
        jdbcTemplate.query("SELECT x.trial_state AS k, COUNT(*) AS total FROM " + scoped(GROUP_TRIAL)
                + " GROUP BY x.trial_state", rs -> {
                    counts.put("TRIAL_" + rs.getString("k"), rs.getLong("total"));
                    counts.merge("TRIAL", rs.getLong("total"), Long::sum);
                });
        counts.put("ACTIVE", count(GROUP_ACTIVE, null, null));
        jdbcTemplate.query("SELECT x.cancel_stage AS k, COUNT(*) AS total FROM " + scoped(GROUP_CANCELLED)
                + " GROUP BY x.cancel_stage", rs -> {
                    counts.put("CANCELLED_" + rs.getString("k"), rs.getLong("total"));
                    counts.merge("CANCELLED", rs.getLong("total"), Long::sum);
                });
        return counts;
    }

    /** Bảng dẫn xuất {@code x} của một nhóm, có thêm cột trial_state và cancel_stage. */
    private String scoped(String group) {
        return "(SELECT b.*, " + TRIAL_STATE + " AS trial_state, " + CANCEL_STAGE + " AS cancel_stage FROM ("
                + BASE + " WHERE " + SCOPES.get(group) + ") b) x";
    }

    private String appendFilters(String group, String subState, String keyword, List<Object> params) {
        StringBuilder sql = new StringBuilder();
        if (subState != null) {
            sql.append(GROUP_TRIAL.equals(group) ? " AND x.trial_state = ?" : " AND x.cancel_stage = ?");
            params.add(subState);
        }
        if (keyword != null && !keyword.isBlank()) {
            String like = "%" + keyword.trim() + "%";
            params.add(like);
            params.add(like);
            params.add(like);
            sql.append(SEARCH_FILTER);
        }
        return sql.toString();
    }

    private static Integer toIntOrNull(Long value) {
        return value == null ? null : value.intValue();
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
                .sessionsPerWeek(toIntOrNull(rs.getObject("sessions_per_week", Long.class)))
                .classRequestId(rs.getObject("class_request_id", Long.class))
                .scheduleSummary(rs.getString("schedule_summary"))
                .studentPhone(rs.getString("student_phone"))
                .tutorPhone(rs.getString("tutor_phone"))
                .parentName(rs.getString("parent_name"))
                .parentPhone(rs.getString("parent_phone"))
                .address(rs.getString("address"))
                .trialState(rs.getString("trial_state"))
                .trialReportNote(rs.getString("trial_report_note"))
                .trialReportAt(rs.getObject("trial_report_at", OffsetDateTime.class))
                .openTaskId(rs.getObject("open_task_id", Long.class))
                .cancelledAt("CANCELLED".equals(rs.getString("status"))
                        ? rs.getObject("updated_at", OffsetDateTime.class) : null)
                .cancelReason("CANCELLED".equals(rs.getString("status")) ? rs.getString("cancel_reason") : null)
                .cancelStage(rs.getString("cancel_stage"))
                .build();
    }
}
