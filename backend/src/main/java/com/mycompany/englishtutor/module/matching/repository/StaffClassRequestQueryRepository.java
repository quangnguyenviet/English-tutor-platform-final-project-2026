package com.mycompany.englishtutor.module.matching.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import com.mycompany.englishtutor.shared.util.TrialContactLock;
import com.mycompany.englishtutor.module.matching.api.response.ClassApplicationResponse;
import com.mycompany.englishtutor.module.matching.api.response.ClassRequestDetailResponse;
import com.mycompany.englishtutor.module.matching.api.response.ClassRequestEventResponse;
import com.mycompany.englishtutor.module.matching.api.response.ClassRequestSummaryResponse;
import com.mycompany.englishtutor.module.matching.service.MatchingLifecycleSupport;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.util.PublicSearchSupport;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Truy vấn đọc cho trang Lớp cần gia sư của Nhân viên hỗ trợ/Admin.
 *
 * <p>Mỗi bản ghi {@code class_requests} là một dòng. Trạng thái hiển thị suy ra từ
 * {@code class_requests.status} và lớp học mới nhất: {@code MATCHED} + lớp {@code TRIAL} là Đang dạy thử,
 * {@code MATCHED} + lớp {@code ACTIVE}/{@code COMPLETED} là Ghép thành công.
 */
@Repository
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class StaffClassRequestQueryRepository {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    /**
     * Một đơn có thể có nhiều lớp sau khi ghép lại, chỉ lấy lớp mới nhất để mỗi đơn là một dòng.
     * classes.class_request_id đã bỏ (dư thừa) — lớp của đơn được suy ra qua chuỗi quan hệ thật:
     * classes.contract_id -> contracts.room_id -> chat_rooms.class_application_id ->
     * class_applications.class_request_id (được tính đúng từ chuỗi này ngay lúc tạo lớp).
     */
    private static final String LATEST_CLASS_JOIN = """
            LEFT JOIN LATERAL (
                SELECT lc.id, lc.status, lc.tutor_id, lc.student_id, lc.price_per_session, lc.active_from,
                       (SELECT COUNT(*) FROM contract_schedule_slots s WHERE s.contract_id = lc.contract_id) AS sessions_per_week
                FROM classes lc
                JOIN contracts lctr ON lctr.id = lc.contract_id
                JOIN chat_rooms lcroom ON lcroom.id = lctr.room_id
                JOIN class_applications lca ON lca.id = lcroom.class_application_id
                WHERE lca.class_request_id = cr.id
                ORDER BY lc.id DESC LIMIT 1
            ) c ON TRUE
            """;

    private static final String SELECT_BASE = """
            SELECT cr.id,
                   CASE WHEN c.status IN ('TRIAL', 'ACTIVE') THEN c.tutor_id END AS requested_tutor_id,
                   c.student_id,
                   cr.class_requirement,
                   cr.teaching_mode,
                   cr.price_per_session,
                   cr.fee_percentage,
                   cr.sessions_per_week,
                   cr.session_duration_minutes,
                   cr.preferred_schedule,
                   cr.tutor_requirement,
                   cr.status AS request_status,
                   cr.cancel_reason,
                   cr.created_at,
                   cr.updated_at,
                   COALESCE(p.full_name, cr.contact_name) AS parent_name,
                   COALESCE(p.phone, cr.contact_phone)    AS parent_phone,
                   cr.parent_id,
                   cr.source,
                   cr.contact_name,
                   cr.province,
                   cr.ward,
                   cr.address,
                   cr.gender_requirement,
                   cr.duration_type,
                   p.email       AS parent_email,
                   p.address     AS parent_address,
                   su.full_name AS student_name,
                   su.username   AS student_username,
                   COALESCE(s.grade, cr.student_grade) AS grade,
                   COALESCE(s.school, cr.student_school) AS school,
                   COALESCE(cr.purpose, s.learning_goal, cr.student_learning_goal) AS learning_goal,
                   tu.full_name  AS tutor_name,
                   tu.email      AS tutor_email,
                   tu.phone      AS tutor_phone,
                   tu.avatar_url AS tutor_avatar_url,
                   hu.full_name  AS handled_by_name,
                   cr.assigned_staff_id,
                   au.full_name  AS assigned_staff_name,
                   (SELECT COUNT(*) FROM class_applications ca
                     WHERE ca.class_request_id = cr.id AND ca.status <> 'TERMINATED') AS application_count,
                   (SELECT COUNT(*) FROM class_applications ca
                     WHERE ca.class_request_id = cr.id AND ca.status = 'APPLIED') AS pending_application_count,
                   c.id          AS class_id,
                   c.status      AS class_status,
                   c.sessions_per_week AS class_sessions_per_week,
                   c.price_per_session AS class_price_per_session,
                   c.active_from AS active_from,
                   c.tutor_id    AS last_tutor_id,
                   lu.full_name  AS last_tutor_name
            FROM class_requests cr
            LEFT JOIN parents p ON p.id = cr.parent_id
            """ + LATEST_CLASS_JOIN + """
            LEFT JOIN students s ON s.id = c.student_id
            LEFT JOIN users su ON su.id = s.id
            LEFT JOIN users hu ON hu.id = cr.handled_by
            LEFT JOIN users au ON au.id = cr.assigned_staff_id
            LEFT JOIN users tu ON tu.id = CASE WHEN c.status IN ('TRIAL', 'ACTIVE') THEN c.tutor_id END
            LEFT JOIN users lu ON lu.id = c.tutor_id
            """;

    private static final String APPLICATIONS_QUERY = """
            SELECT ca.id          AS application_id,
                   ca.tutor_id,
                   ca.message,
                   ca.status,
                   ca.applied_at,
                   tu.full_name   AS tutor_name,
                   tu.email       AS tutor_email,
                   tu.phone       AS tutor_phone,
                   tu.avatar_url  AS tutor_avatar_url
            FROM class_applications ca
            JOIN users tu ON tu.id = ca.tutor_id
            WHERE ca.class_request_id = ?
            ORDER BY ca.applied_at ASC, ca.id ASC
            """;

    JdbcTemplate jdbcTemplate;

    public PageResponse<ClassRequestSummaryResponse> findClassRequests(
            String tab, String status, String view, Long viewerId, String keyword, String sort, Integer page,
            Integer size) {
        int pageIndex = PublicSearchSupport.clampPage(page);
        int pageSize = PublicSearchSupport.clampSize(size);

        StringBuilder where = new StringBuilder(" WHERE TRUE ");
        List<Object> params = new ArrayList<>();
        applyTabFilter(where, tab);
        where.append(statusCondition(status));
        where.append(viewCondition(view, viewerId));
        applyKeywordFilter(where, keyword, params);

        String countSql = "SELECT COUNT(*) FROM class_requests cr "
                + " LEFT JOIN parents p ON p.id = cr.parent_id "
                + LATEST_CLASS_JOIN
                + " LEFT JOIN students s ON s.id = c.student_id "
                + " LEFT JOIN users su ON su.id = s.id "
                + " LEFT JOIN users tu ON tu.id = CASE WHEN c.status IN ('TRIAL', 'ACTIVE') THEN c.tutor_id END "
                + where;
        Long total = jdbcTemplate.queryForObject(countSql, Long.class, params.toArray());
        long totalItems = total == null ? 0 : total;

        String querySql = SELECT_BASE + where + orderBy(sort) + " LIMIT ? OFFSET ?";
        List<Object> queryParams = new ArrayList<>(params);
        queryParams.add(pageSize);
        queryParams.add((long) pageIndex * pageSize);

        List<ClassRequestSummaryResponse> items =
                jdbcTemplate.query(querySql, new SummaryRowMapper(), queryParams.toArray());

        return PageResponse.of(items, pageIndex, pageSize, totalItems);
    }

    public Optional<ClassRequestDetailResponse> findDetailById(Long id) {
        List<ClassRequestDetailResponse> list =
                jdbcTemplate.query(SELECT_BASE + " WHERE cr.id = ?", new DetailRowMapper(), id);
        if (list.isEmpty()) {
            return Optional.empty();
        }
        ClassRequestDetailResponse detail = list.get(0);
        detail.setApplications(findApplications(id));
        detail.setEvents(findEvents(id));
        applyLatestTrialReport(detail, id);
        return Optional.of(detail);
    }

    /**
     * Gắn báo cáo dạy thử mới nhất của lớp TRIAL hiện hành của đơn (trial_reports, V31)
     * vào 3 trường detail. Không có lớp TRIAL hay chưa báo cáo → để null.
     */
    private void applyLatestTrialReport(ClassRequestDetailResponse detail, Long classRequestId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT tr.outcome AS outcome, tr.note AS note, tr.created_at AS created_at
                FROM trial_reports tr
                WHERE tr.class_id = (
                    SELECT c.id FROM classes c
                    JOIN contracts ctr ON ctr.id = c.contract_id
                    JOIN chat_rooms room ON room.id = ctr.room_id
                    JOIN class_applications ca ON ca.id = room.class_application_id
                    WHERE ca.class_request_id = ? AND c.status = 'TRIAL'
                    ORDER BY c.id DESC LIMIT 1
                ) AND
                """ + TrialContactLock.notRejected("tr") + """
                ORDER BY tr.created_at DESC, tr.id DESC
                LIMIT 1
                """,
                classRequestId);
        if (rows.isEmpty()) {
            return;
        }
        Map<String, Object> row = rows.get(0);
        detail.setTrialReportOutcome((String) row.get("outcome"));
        detail.setTrialReportNote((String) row.get("note"));
        Object createdAt = row.get("created_at");
        detail.setTrialReportAt(createdAt == null ? null : OffsetDateTime.ofInstant(((java.sql.Timestamp) createdAt).toInstant(), VN_ZONE));
    }

    public List<ClassApplicationResponse> findApplications(Long classRequestId) {
        return jdbcTemplate.query(APPLICATIONS_QUERY, new ApplicationRowMapper(), classRequestId);
    }

    public Map<String, Long> getTabCounts() {
        String base = "SELECT COUNT(*) FROM class_requests cr " + LATEST_CLASS_JOIN + " WHERE TRUE ";
        Map<String, Long> counts = new HashMap<>();
        for (String tab : List.of("new", "open", "trial", "matched", "rematch", "cancelled")) {
            StringBuilder where = new StringBuilder();
            applyTabFilter(where, tab);
            counts.put(tab, count(base + where, List.of()));
        }
        counts.put("total", count(base, List.of()));
        return counts;
    }

    private static final List<String> INBOX_STATUSES =
            List.of("ALL", "ACTIVE", "NEW", "WORKING", "OPEN", "REMATCH", "MATCHED", "CANCELLED");

    /** Số đếm cho 3 tab (mine, unassigned, all) x các trạng thái, tính trong một câu truy vấn. */
    public Map<String, Long> getInboxCounts(Long viewerId) {
        List<String> views = List.of("mine", "unassigned", "all");
        StringBuilder select = new StringBuilder("SELECT ");
        List<String> keys = new ArrayList<>();
        for (String view : views) {
            for (String status : INBOX_STATUSES) {
                if (!keys.isEmpty()) {
                    select.append(", ");
                }
                select.append("COUNT(*) FILTER (WHERE TRUE ")
                        .append(statusCondition(status)).append(viewCondition(view, viewerId)).append(")");
                keys.add(view + ":" + status);
            }
        }
        select.append(" FROM class_requests cr ").append(LATEST_CLASS_JOIN);
        return jdbcTemplate.query(select.toString(), rs -> {
            Map<String, Long> counts = new HashMap<>();
            if (rs.next()) {
                for (int i = 0; i < keys.size(); i++) {
                    counts.put(keys.get(i), rs.getLong(i + 1));
                }
            }
            return counts;
        });
    }

    /** Điều kiện lọc theo trạng thái hiển thị trong hộp thư (Đang dạy thử được tính là Ghép thành công). */
    private String statusCondition(String status) {
        if (status == null || status.isBlank()) {
            return "";
        }
        return switch (status.toUpperCase()) {
            case "ACTIVE" -> " AND cr.status IN ('NEW', 'WORKING', 'OPEN', 'REMATCH') ";
            case "NEW", "WORKING", "OPEN", "REMATCH" -> " AND cr.status = '" + status.toUpperCase() + "' ";
            case "MATCHED" -> " AND cr.status = 'MATCHED' AND COALESCE(c.status, '') <> 'CANCELLED' ";
            case "CANCELLED" -> " AND (cr.status = 'CANCELLED' OR (cr.status = 'MATCHED' AND c.status = 'CANCELLED')) ";
            default -> "";
        };
    }

    /** Tab Của tôi / Chưa gán / Tất cả. {@code viewerId} là Long nên nối thẳng vào SQL không có rủi ro chèn mã. */
    private String viewCondition(String view, Long viewerId) {
        if ("mine".equalsIgnoreCase(view)) {
            return viewerId == null ? " AND FALSE " : " AND cr.assigned_staff_id = " + viewerId + " ";
        }
        if ("unassigned".equalsIgnoreCase(view)) {
            return " AND cr.assigned_staff_id IS NULL AND cr.status IN ('NEW', 'WORKING') ";
        }
        return "";
    }

    public List<ClassRequestEventResponse> findEvents(Long classRequestId) {
        return jdbcTemplate.query(
                """
                SELECT e.action, e.created_at, a.full_name AS actor_name, t.full_name AS target_name
                FROM class_request_events e
                LEFT JOIN users a ON a.id = e.actor_id
                LEFT JOIN users t ON t.id = e.target_staff_id
                WHERE e.class_request_id = ?
                ORDER BY e.created_at, e.id
                """,
                (rs, i) -> new ClassRequestEventResponse(
                        rs.getString("action"),
                        rs.getString("actor_name"),
                        rs.getString("target_name"),
                        rs.getObject("created_at", OffsetDateTime.class)),
                classRequestId);
    }

    private Long count(String sql, List<Object> params) {
        Long value = jdbcTemplate.queryForObject(sql, Long.class, params.toArray());
        return value == null ? 0L : value;
    }

    private void applyTabFilter(StringBuilder where, String tab) {
        if (tab == null || tab.isBlank() || "all".equalsIgnoreCase(tab)) {
            return;
        }
        switch (tab.toLowerCase()) {
            case "new" -> where.append(" AND cr.status = 'NEW' ");
            case "open" -> where.append(" AND cr.status = 'OPEN' ");
            case "trial" -> where.append(" AND cr.status = 'MATCHED' AND c.status = 'TRIAL' ");
            case "matched" -> where.append(" AND cr.status = 'MATCHED' AND c.status IN ('ACTIVE', 'COMPLETED') ");
            case "rematch" -> where.append(" AND cr.status = 'REMATCH' ");
            case "cancelled" -> where.append(
                    " AND (cr.status = 'CANCELLED' OR (cr.status = 'MATCHED' AND c.status = 'CANCELLED')) ");
            default -> { /* không lọc với tab lạ */ }
        }
    }

    private void applyKeywordFilter(StringBuilder where, String keyword, List<Object> params) {
        if (keyword == null || keyword.isBlank()) {
            return;
        }
        String pattern = "%" + keyword.trim().toLowerCase() + "%";
        where.append("""
                 AND (LOWER(COALESCE(p.full_name, cr.contact_name, '')) LIKE ?
                      OR COALESCE(p.phone, cr.contact_phone, '') LIKE ?
                      OR LOWER(COALESCE(su.full_name, '')) LIKE ?
                      OR LOWER(COALESCE(tu.full_name, '')) LIKE ?
                      OR LOWER(COALESCE(cr.class_requirement, '')) LIKE ?
                      OR LOWER('LOP-ENG-' || LPAD(cr.id::text, 4, '0')) LIKE ?)
                """);
        for (int i = 0; i < 6; i++) {
            params.add(pattern);
        }
    }

    private String orderBy(String sort) {
        if ("applications".equalsIgnoreCase(sort)) {
            return " ORDER BY application_count DESC, cr.created_at DESC, cr.id DESC ";
        }
        if ("oldest".equalsIgnoreCase(sort)) {
            return " ORDER BY cr.created_at ASC, cr.id ASC ";
        }
        // Mặc định: Chờ xử lý, Đang xử lý, Đã đăng, Đang ghép lại, Ghép thành công (gồm đang dạy thử), Đã hủy; trong mỗi nhóm đơn mới nhất trước.
        return """
                 ORDER BY CASE
                     WHEN cr.status = 'CANCELLED' OR (cr.status = 'MATCHED' AND c.status = 'CANCELLED') THEN 6
                     WHEN cr.status = 'NEW' THEN 1
                     WHEN cr.status = 'WORKING' THEN 2
                     WHEN cr.status = 'OPEN' THEN 3
                     WHEN cr.status = 'REMATCH' THEN 4
                     ELSE 5 END,
                 cr.created_at DESC, cr.id DESC
                """;
    }

    /** Trạng thái hiển thị của lớp cần gia sư. */
    private static String resolveStatus(String requestStatus, String classStatus) {
        if (!"MATCHED".equalsIgnoreCase(requestStatus)) {
            return requestStatus;
        }
        if ("CANCELLED".equalsIgnoreCase(classStatus)) {
            return "CANCELLED";
        }
        return "TRIAL".equalsIgnoreCase(classStatus) ? "TRIAL" : "MATCHED";
    }

    private static boolean isCancellable(String status, LocalDate deadline, LocalDate today) {
        if ("CANCELLED".equals(status)) {
            return false;
        }
        return !"MATCHED".equals(status) || deadline == null || !today.isAfter(deadline);
    }

    private static String requestCode(long id) {
        return "LOP-ENG-" + String.format("%04d", id);
    }

    private static Long nullableLong(ResultSet rs, String column) throws SQLException {
        Object value = rs.getObject(column);
        return value == null ? null : ((Number) value).longValue();
    }

    private static Integer nullableInt(ResultSet rs, String column) throws SQLException {
        Object value = rs.getObject(column);
        return value == null ? null : ((Number) value).intValue();
    }

    private static class SummaryRowMapper implements RowMapper<ClassRequestSummaryResponse> {
        @Override
        public ClassRequestSummaryResponse mapRow(ResultSet rs, int rowNum) throws SQLException {
            long id = rs.getLong("id");
            OffsetDateTime createdAt = rs.getObject("created_at", OffsetDateTime.class);
            String classStatus = rs.getString("class_status");
            String status = resolveStatus(rs.getString("request_status"), classStatus);
            LocalDate activeFrom = rs.getObject("active_from", LocalDate.class);
            LocalDate deadline = "MATCHED".equals(status) ? MatchingLifecycleSupport.cancelDeadline(activeFrom) : null;
            LocalDate today = MatchingLifecycleSupport.today();
            return ClassRequestSummaryResponse.builder()
                    .id(id)
                    .requestCode(requestCode(id))
                    .status(status)
                    .tab(status.toLowerCase())
                    .source(rs.getString("source"))
                    .assignedStaffId(nullableLong(rs, "assigned_staff_id"))
                    .assignedStaffName(rs.getString("assigned_staff_name"))
                    .parentName(rs.getString("parent_name"))
                    .parentPhone(rs.getString("parent_phone"))
                    .studentName(rs.getString("student_name"))
                    .grade(rs.getString("grade"))
                    .tutorId(nullableLong(rs, "requested_tutor_id"))
                    .tutorName(rs.getString("tutor_name"))
                    .tutorAvatarUrl(rs.getString("tutor_avatar_url"))
                    .classRequirement(rs.getString("class_requirement"))
                    .teachingMode(rs.getString("teaching_mode"))
                    .pricePerSession(rs.getBigDecimal("price_per_session"))
                    .preferredSchedule(rs.getString("preferred_schedule"))
                    .applicationCount(nullableLong(rs, "application_count"))
                    .pendingApplicationCount(nullableLong(rs, "pending_application_count"))
                    .cancelReason(rs.getString("cancel_reason"))
                    .classId(nullableLong(rs, "class_id"))
                    .classStatus(classStatus)
                    .lastTutorId(nullableLong(rs, "last_tutor_id"))
                    .lastTutorName(rs.getString("last_tutor_name"))
                    .activeFrom(activeFrom)
                    .cancelDeadline(deadline)
                    .cancelDaysLeft(deadline == null ? null : ChronoUnit.DAYS.between(today, deadline))
                    .cancellable(isCancellable(status, deadline, today))
                    .createdAt(createdAt)
                    .updatedAt(rs.getObject("updated_at", OffsetDateTime.class))
                    .build();
        }
    }

    private static class DetailRowMapper implements RowMapper<ClassRequestDetailResponse> {
        @Override
        public ClassRequestDetailResponse mapRow(ResultSet rs, int rowNum) throws SQLException {
            long id = rs.getLong("id");
            OffsetDateTime createdAt = rs.getObject("created_at", OffsetDateTime.class);
            String classStatus = rs.getString("class_status");
            String status = resolveStatus(rs.getString("request_status"), classStatus);
            LocalDate activeFrom = rs.getObject("active_from", LocalDate.class);
            LocalDate deadline = "MATCHED".equals(status) ? MatchingLifecycleSupport.cancelDeadline(activeFrom) : null;
            LocalDate today = MatchingLifecycleSupport.today();
            return ClassRequestDetailResponse.builder()
                    .id(id)
                    .requestCode(requestCode(id))
                    .status(status)
                    .tab(status.toLowerCase())
                    .parentName(rs.getString("parent_name"))
                    .parentPhone(rs.getString("parent_phone"))
                    .source(rs.getString("source"))
                    .assignedStaffId(nullableLong(rs, "assigned_staff_id"))
                    .assignedStaffName(rs.getString("assigned_staff_name"))
                    .parentId(nullableLong(rs, "parent_id"))
                    .contactName(rs.getString("contact_name"))
                    .province(rs.getString("province"))
                    .ward(rs.getString("ward"))
                    .address(rs.getString("address"))
                    .genderRequirement(rs.getString("gender_requirement"))
                    .durationType(rs.getString("duration_type"))
                    .parentEmail(rs.getString("parent_email"))
                    .parentAddress(rs.getString("parent_address"))
                    .studentName(rs.getString("student_name"))
                    .grade(rs.getString("grade"))
                    .school(rs.getString("school"))
                    .learningGoal(rs.getString("learning_goal"))
                    .studentUsername(rs.getString("student_username"))
                    .studentAccountCreated(rs.getObject("student_id") != null)
                    .tutorId(nullableLong(rs, "requested_tutor_id"))
                    .tutorName(rs.getString("tutor_name"))
                    .tutorEmail(rs.getString("tutor_email"))
                    .tutorPhone(rs.getString("tutor_phone"))
                    .tutorAvatarUrl(rs.getString("tutor_avatar_url"))
                    .classRequirement(rs.getString("class_requirement"))
                    .teachingMode(rs.getString("teaching_mode"))
                    .pricePerSession(rs.getBigDecimal("price_per_session"))
                    .feePercentage(rs.getBigDecimal("fee_percentage"))
                    .sessionsPerWeek(nullableInt(rs, "sessions_per_week"))
                    .sessionDurationMinutes(nullableInt(rs, "session_duration_minutes"))
                    .classSessionsPerWeek(nullableInt(rs, "class_sessions_per_week"))
                    .classPricePerSession(rs.getBigDecimal("class_price_per_session"))
                    .preferredSchedule(rs.getString("preferred_schedule"))
                    .tutorRequirement(rs.getString("tutor_requirement"))
                    .cancelReason(rs.getString("cancel_reason"))
                    .handledByName(rs.getString("handled_by_name"))
                    .applicationCount(nullableLong(rs, "application_count"))
                    .pendingApplicationCount(nullableLong(rs, "pending_application_count"))
                    .classId(nullableLong(rs, "class_id"))
                    .classStatus(classStatus)
                    .lastTutorId(nullableLong(rs, "last_tutor_id"))
                    .lastTutorName(rs.getString("last_tutor_name"))
                    .activeFrom(activeFrom)
                    .cancelDeadline(deadline)
                    .cancelDaysLeft(deadline == null ? null : ChronoUnit.DAYS.between(today, deadline))
                    .cancellable(isCancellable(status, deadline, today))
                    .createdAt(createdAt)
                    .updatedAt(rs.getObject("updated_at", OffsetDateTime.class))
                    .build();
        }
    }

    private static class ApplicationRowMapper implements RowMapper<ClassApplicationResponse> {
        @Override
        public ClassApplicationResponse mapRow(ResultSet rs, int rowNum) throws SQLException {
            return ClassApplicationResponse.builder()
                    .applicationId(rs.getLong("application_id"))
                    .tutorId(rs.getLong("tutor_id"))
                    .tutorName(rs.getString("tutor_name"))
                    .tutorEmail(rs.getString("tutor_email"))
                    .tutorPhone(rs.getString("tutor_phone"))
                    .tutorAvatarUrl(rs.getString("tutor_avatar_url"))
                    .message(rs.getString("message"))
                    .status(rs.getString("status"))
                    .appliedAt(rs.getObject("applied_at", OffsetDateTime.class))
                    .build();
        }
    }
}
