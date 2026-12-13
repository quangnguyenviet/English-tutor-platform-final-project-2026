package com.mycompany.englishtutor.module.student.service;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.student.api.StaffStudentDtos.StudentClassItem;
import com.mycompany.englishtutor.module.student.api.StaffStudentDtos.StudentDetail;
import com.mycompany.englishtutor.module.student.api.StaffStudentDtos.StudentListItem;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

/**
 * Danh sách / chi tiết / khóa-mở tài khoản học sinh cho nhân viên hỗ trợ và admin.
 * Tài khoản học sinh do hệ thống tạo ({@code StudentAccountService}); ở đây chỉ đổi {@code users.status}.
 */
@Service
@RequiredArgsConstructor
public class StaffStudentService {

    /** Cấp học suy từ số đầu tiên trong {@code students.grade} ("Lớp 8", "Lop 10"...). */
    private static final String BASE_SQL = """
            WITH base AS (
                SELECT s.id, u.full_name, s.grade, s.school, s.learning_goal, u.status, u.created_at,
                       p.full_name AS parent_name, p.phone AS parent_phone, p.province, p.district,
                       CASE
                           WHEN substring(s.grade FROM '[0-9]+') IS NULL THEN 'KHAC'
                           WHEN substring(s.grade FROM '[0-9]+')::int BETWEEN 1 AND 5 THEN 'TIEU_HOC'
                           WHEN substring(s.grade FROM '[0-9]+')::int BETWEEN 6 AND 9 THEN 'THCS'
                           WHEN substring(s.grade FROM '[0-9]+')::int BETWEEN 10 AND 12 THEN 'THPT'
                           ELSE 'KHAC'
                       END AS level,
                       (SELECT string_agg(DISTINCT tu.full_name, ', ')
                          FROM classes c JOIN users tu ON tu.id = c.tutor_id
                         WHERE c.student_id = s.id AND c.status IN ('TRIAL', 'ACTIVE')) AS tutor_names
                  FROM students s
                  JOIN users u ON u.id = s.id
                  LEFT JOIN parents p ON p.id = s.parent_id
            )
            """;

    private static final String FILTER_SQL = """
             WHERE (CAST(:keyword AS text) IS NULL
                    OR LOWER(full_name) LIKE :keyword
                    OR LOWER(COALESCE(parent_name, '')) LIKE :keyword
                    OR COALESCE(parent_phone, '') LIKE :keyword
                    OR CAST(id AS text) LIKE :keyword)
               AND (CAST(:level AS text) IS NULL OR level = :level)
               AND (CAST(:hasTutor AS boolean) IS NULL OR (tutor_names IS NOT NULL) = CAST(:hasTutor AS boolean))
            """;

    private final NamedParameterJdbcTemplate jdbc;
    private final UserRepository userRepository;
    private final AuditLogService auditLogService;

    @Transactional(readOnly = true)
    public PageResponse<StudentListItem> list(String keyword, String level, Boolean hasTutor, int page, int size) {
        int clampedSize = Math.max(1, Math.min(size, 100));
        int clampedPage = Math.max(0, page);
        String kw = keyword == null || keyword.isBlank() ? null : "%" + keyword.trim().toLowerCase() + "%";
        String lv = level == null || level.isBlank() ? null : level.trim().toUpperCase();

        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("keyword", kw)
                .addValue("level", lv)
                .addValue("hasTutor", hasTutor)
                .addValue("limit", clampedSize)
                .addValue("offset", clampedPage * clampedSize);

        Long total = jdbc.queryForObject(BASE_SQL + "SELECT COUNT(*) FROM base" + FILTER_SQL, params, Long.class);
        List<StudentListItem> items = jdbc.query(
                BASE_SQL + "SELECT * FROM base" + FILTER_SQL + " ORDER BY created_at DESC, id DESC LIMIT :limit OFFSET :offset",
                params, (rs, i) -> mapItem(rs));
        return PageResponse.of(items, clampedPage, clampedSize, total == null ? 0 : total);
    }

    @Transactional(readOnly = true)
    public StudentDetail detail(Long studentId) {
        List<StudentListItem> found = jdbc.query(
                BASE_SQL + "SELECT * FROM base WHERE id = :id", Map.of("id", studentId), (rs, i) -> mapItem(rs));
        if (found.isEmpty()) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        List<StudentClassItem> classes = jdbc.query(
                """
                SELECT c.id, c.class_name, c.tutor_id, u.full_name, c.status,
                       COALESCE(c.active_from, c.trial_date) AS start_date
                  FROM classes c JOIN users u ON u.id = c.tutor_id
                 WHERE c.student_id = :id AND c.status IN ('TRIAL', 'ACTIVE')
                 ORDER BY c.created_at DESC
                """,
                Map.of("id", studentId),
                (rs, i) -> new StudentClassItem(
                        rs.getLong("id"), rs.getString("class_name"), rs.getLong("tutor_id"),
                        rs.getString("full_name"), rs.getString("status"),
                        rs.getObject("start_date", LocalDate.class)));
        return new StudentDetail(found.get(0), classes);
    }

    @Transactional
    public void updateStatus(Long studentId, String status, HttpServletRequest request) {
        User student = userRepository.findById(studentId)
                .filter(u -> "STUDENT".equals(u.getRole()))
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        String oldStatus = student.getStatus();
        if (status.equals(oldStatus)) {
            return;
        }
        student.setStatus(status);
        userRepository.save(student);
        auditLogService.log(currentUserId(), "UPDATE_STUDENT_STATUS", "STUDENT", studentId,
                Map.of("oldStatus", String.valueOf(oldStatus), "newStatus", status), request);
    }

    private Long currentUserId() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username)
                .map(User::getId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private static StudentListItem mapItem(ResultSet rs) throws SQLException {
        return new StudentListItem(
                rs.getLong("id"),
                rs.getString("full_name"),
                rs.getString("grade"),
                rs.getString("level"),
                rs.getString("school"),
                rs.getString("learning_goal"),
                rs.getString("parent_name"),
                rs.getString("parent_phone"),
                rs.getString("province"),
                rs.getString("district"),
                rs.getString("tutor_names"),
                rs.getString("status"),
                rs.getObject("created_at", OffsetDateTime.class));
    }
}
