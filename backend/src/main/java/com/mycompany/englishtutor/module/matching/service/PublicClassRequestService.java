package com.mycompany.englishtutor.module.matching.service;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.matching.api.response.PublicClassRequestResponse;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;
import com.mycompany.englishtutor.shared.util.PublicSearchSupport;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PublicClassRequestService {

    /**
     * Học sinh của lớp mới nhất của đơn (nếu đã từng ghép) — class_requests.student_id đã bỏ (dư thừa).
     * Suy ra qua chuỗi quan hệ thật: classes.contract_id -> contracts.room_id ->
     * chat_rooms.class_application_id -> class_applications.class_request_id.
     */
    private static final String LATEST_CLASS_STUDENT_JOIN = """
            LEFT JOIN LATERAL (
                SELECT lc.student_id
                FROM classes lc
                JOIN contracts lctr ON lctr.id = lc.contract_id
                JOIN chat_rooms lcroom ON lcroom.id = lctr.room_id
                JOIN class_applications lca ON lca.id = lcroom.class_application_id
                WHERE lca.class_request_id = cr.id
                ORDER BY lc.id DESC LIMIT 1
            ) matched ON TRUE
            """;

    private static final String BASE_QUERY = """
            SELECT cr.id,
                   cr.class_requirement,
                   cr.teaching_mode,
                   cr.price_per_session,
                   cr.preferred_schedule,
                   cr.tutor_requirement,
                   cr.created_at,
                   COALESCE(s.grade, cr.student_grade) AS grade,
                   COALESCE(s.school, cr.student_school) AS school,
                   COALESCE(cr.purpose, s.learning_goal, cr.student_learning_goal) AS learning_goal,
                   cr.sessions_per_week,
                   cr.gender_requirement,
                   cr.duration_type,
                   u.gender,
                   CASE WHEN cr.province IS NOT NULL THEN cr.ward ELSE p.ward END AS area_ward,
                   COALESCE(cr.province, p.province) AS area_province,
                   p.address
            FROM class_requests cr
            """ + LATEST_CLASS_STUDENT_JOIN + """
            LEFT JOIN students s ON s.id = matched.student_id
            LEFT JOIN users u ON u.id = matched.student_id
            JOIN parents p ON p.id = cr.parent_id
            WHERE cr.status IN ('OPEN', 'REMATCH')
            """;

    JdbcTemplate jdbcTemplate;

    private static final String COUNT_QUERY = """
            SELECT COUNT(*)
            FROM class_requests cr
            """ + LATEST_CLASS_STUDENT_JOIN + """
            LEFT JOIN students s ON s.id = matched.student_id
            WHERE cr.status IN ('OPEN', 'REMATCH')
            """;

    /** Chỉ cho phép sắp xếp theo danh sách trắng để tránh SQL injection qua tham số sort. */
    private static String orderBy(String sort) {
        if ("fee_asc".equals(sort)) {
            return " ORDER BY cr.price_per_session ASC, cr.id DESC";
        }
        if ("fee_desc".equals(sort)) {
            return " ORDER BY cr.price_per_session DESC, cr.id DESC";
        }
        return " ORDER BY cr.created_at DESC, cr.id DESC";
    }

    @Transactional(readOnly = true)
    public PageResponse<PublicClassRequestResponse> getOpenClassRequests(
            String teachingMode, String gradeGroup, String sort, Integer page, Integer size) {
        int pageIndex = PublicSearchSupport.clampPage(page);
        int pageSize = PublicSearchSupport.clampSize(size);

        StringBuilder where = new StringBuilder();
        List<Object> params = new ArrayList<>();

        if ("ONLINE".equalsIgnoreCase(teachingMode) || "AT_HOME".equalsIgnoreCase(teachingMode)) {
            where.append(" AND cr.teaching_mode = ?");
            params.add(teachingMode.toUpperCase());
        }

        List<String> gradePatterns = PublicSearchSupport.gradePatterns(gradeGroup);
        if (!gradePatterns.isEmpty()) {
            where.append(" AND (")
                    .append(gradePatterns.stream()
                            .map(pattern -> "unaccent(lower(COALESCE(s.grade, cr.student_grade))) LIKE ? ESCAPE '\\'")
                            .collect(Collectors.joining(" OR ")))
                    .append(")");
            gradePatterns.forEach(pattern -> params.add(PublicSearchSupport.likeContains(pattern)));
        }

        Long total = jdbcTemplate.queryForObject(COUNT_QUERY + where, Long.class, params.toArray());

        List<Object> pageParams = new ArrayList<>(params);
        pageParams.add(pageSize);
        pageParams.add((long) pageIndex * pageSize);
        List<PublicClassRequestResponse> items = jdbcTemplate.query(
                BASE_QUERY + where + orderBy(sort) + " LIMIT ? OFFSET ?",
                new PublicClassRowMapper(),
                pageParams.toArray());

        return PageResponse.of(items, pageIndex, pageSize, total == null ? 0 : total);
    }

    @Transactional(readOnly = true)
    public PublicClassRequestResponse getOpenClassRequest(Long classRequestId) {
        return jdbcTemplate.query(
                        BASE_QUERY + " AND cr.id = ?",
                        new PublicClassRowMapper(),
                        classRequestId)
                .stream()
                .findFirst()
                .orElseThrow(() -> new AppException(ErrorCode.CLASS_REQUEST_NOT_FOUND));
    }

    private static class PublicClassRowMapper implements RowMapper<PublicClassRequestResponse> {
        @Override
        public PublicClassRequestResponse mapRow(ResultSet resultSet, int rowNum) throws SQLException {
            long id = resultSet.getLong("id");
            return PublicClassRequestResponse.builder()
                    .id(id)
                    .requestCode("LOP-ENG-" + String.format("%04d", id))
                    .classRequirement(resultSet.getString("class_requirement"))
                    .gradeLevel(resultSet.getString("grade"))
                    .studentGender(resultSet.getString("gender"))
                    .teachingMode(resultSet.getString("teaching_mode"))
                    .generalLocation(PublicSearchSupport.toGeneralLocation(resultSet.getString("area_ward"),
                            resultSet.getString("area_province"), resultSet.getString("address")))
                    .pricePerSession(resultSet.getBigDecimal("price_per_session"))
                    .preferredSchedule(resultSet.getString("preferred_schedule"))
                    .tutorRequirement(resultSet.getString("tutor_requirement"))
                    .learningGoal(resultSet.getString("learning_goal"))
                    .sessionsPerWeek((Integer) (resultSet.getObject("sessions_per_week") == null
                            ? null : ((Number) resultSet.getObject("sessions_per_week")).intValue()))
                    .genderRequirement(resultSet.getString("gender_requirement"))
                    .durationType(resultSet.getString("duration_type"))
                    .school(resultSet.getString("school"))
                    .createdAt(resultSet.getObject("created_at", OffsetDateTime.class))
                    .build();
        }
    }
}
