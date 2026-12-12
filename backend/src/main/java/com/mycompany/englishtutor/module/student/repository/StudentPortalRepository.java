package com.mycompany.englishtutor.module.student.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.QuizQuestionForStudent;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.DueReviewItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.EloLeaderboardEntry;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.EloPoint;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.RecentResultItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.ReviewFeedback;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.ReviewItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.ReviewStatsResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentClassDetail;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentClassMaterialItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentClassSummary;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentLessonItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentQuizItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentQuizQuestion;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.TutorAttemptQuestion;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.QuizAttemptSummary;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentMaterialItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentScheduleSlot;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentSessionItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentTrialSession;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentTutorItem;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Truy vấn cổng Học sinh (API_DESIGN §3.6, §3.7). Các bảng chưa có entity JPA nên dùng
 * JdbcTemplate như module {@code classroom}/{@code quiz}. Sở hữu suy ra qua
 * {@code classes.student_id = students.id = users.id}.
 */
@Repository
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class StudentPortalRepository {

    /** Quiz kèm chuỗi sở hữu (V16: quiz gắn lesson), dùng cho start/answer/result.
     *  Trường cuối giữ tên {@code sessionId} cho ổn định (thực chất là lessonId). */
    public record QuizAccessRow(
            Long quizId,
            String title,
            String status,
            Integer totalQuestions,
            Long studentId,
            Long tutorId,
            Long sessionId) {}

    /** Câu hỏi đầy đủ (có đáp án) — chỉ dùng phía server để chấm. */
    public record QuestionRow(Long id, Long quizId, String correctAnswer, String explanation, String cefrLevel) {}

    /** Bài làm đã lưu của một câu (phục vụ idempotent). */
    public record StoredAnswerRow(
            String selectedAnswer, boolean correct, Integer eloBefore, Integer eloAfter, Integer eloChange) {}

    /** Trạng thái một thẻ ôn tập (snapshot review_cards) cùng các thông số SM-2. */
    public record ReviewCardStateRow(
            Long cardId,
            String correctAnswer,
            String explanation,
            OffsetDateTime nextReview,
            double easinessFactor,
            int repetitions,
            int intervalSeconds) {

        /** Khoảng cách ôn hiện tại theo ngày (0 nếu chưa ôn lần nào). */
        public int intervalDays() {
            return intervalSeconds / (24 * 60 * 60);
        }
    }

    /** Một bộ thẻ ôn tập kèm số thẻ và số câu đến hạn (đến hạn = next_review <= NOW hoặc
     *  còn lượt trả lời chưa đánh giá). */
    public record ReviewDeckRow(
            Long id,
            String name,
            boolean isDefault,
            int cardCount,
            int dueCount) {}

    /** Lớp đang mở (dạy thử / chính thức) của học sinh — nguồn để dựng lịch cố định. */
    public record ClassBrief(Long id, String className, String tutorName, String teachingMode, String status) {}

    /** Ngoại lệ dời lịch có ngày gốc ngoài tuần đang xem nhưng ngày mới rơi vào tuần đó. */
    public record IncomingReschedule(
            Long classId,
            LocalDate originalDate,
            LocalDate newDate,
            LocalTime newStart,
            LocalTime newEnd) {}

    JdbcTemplate jdbc;

    private static final String SESSION_SELECT =
            """
            SELECT t.id, t.class_id, c.class_name, u.full_name AS tutor_name,
                   c.class_name AS title,
                   t.log_date, t.start_time, t.end_time,
                   'COMPLETED' AS status, c.teaching_mode,
                   CASE WHEN c.trial_date = t.log_date AND c.trial_start_time = t.start_time
                        THEN c.trial_meeting_url END AS meeting_url,
                   CASE WHEN c.trial_date = t.log_date AND c.trial_start_time = t.start_time
                        THEN COALESCE(c.trial_location, CASE WHEN c.trial_teaching_mode = 'AT_HOME' THEN
                       (SELECT pa.address FROM students sa JOIN parents pa ON pa.id = sa.parent_id
                         WHERE sa.id = c.student_id) END) END AS location,
                   TRUE AS has_log,
                   t.knowledge AS log_knowledge, t.homework AS log_homework,
                   ROW_NUMBER() OVER (PARTITION BY t.class_id
                                      ORDER BY t.log_date, t.start_time, t.id) AS session_number,
                   (SELECT COUNT(*) FROM lesson_materials lm
                        JOIN lessons l ON l.id = lm.lesson_id
                      WHERE l.class_id = t.class_id) AS material_count
            FROM teaching_logs t
            JOIN classes c ON c.id = t.class_id
            JOIN users u ON u.id = c.tutor_id
            """;

    private static final RowMapper<StudentSessionItem> SESSION_MAPPER = (rs, rowNum) -> {
        LocalDate date = rs.getObject("log_date", LocalDate.class);
        return new StudentSessionItem(
                rs.getLong("id"),
                rs.getLong("id"),
                rs.getLong("class_id"),
                rs.getString("class_name"),
                rs.getString("tutor_name"),
                rs.getInt("session_number"),
                rs.getString("title"),
                date,
                date,
                rs.getObject("start_time", LocalTime.class),
                rs.getObject("end_time", LocalTime.class),
                rs.getString("status"),
                rs.getString("teaching_mode"),
                rs.getString("meeting_url"),
                rs.getString("location"),
                rs.getBoolean("has_log"),
                rs.getString("log_knowledge"),
                rs.getString("log_homework"),
                rs.getInt("material_count"),
                null);
    };

    // ------------------------------------------------------------------ STUDENT

    public Optional<String> findFullName(Long studentId) {
        return jdbc.query("SELECT full_name FROM users WHERE id = ?", (rs, i) -> rs.getString(1), studentId)
                .stream()
                .findFirst();
    }

    public boolean studentExists(Long studentId) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM students WHERE id = ?", Integer.class, studentId);
        return count != null && count > 0;
    }

    public Integer findElo(Long studentId) {
        return jdbc.queryForObject("SELECT elo FROM students WHERE id = ?", Integer.class, studentId);
    }

    /** Khóa dòng học sinh để cập nhật Elo an toàn khi trả lời đồng thời. */
    public Integer lockElo(Long studentId) {
        return jdbc.queryForObject("SELECT elo FROM students WHERE id = ? FOR UPDATE", Integer.class, studentId);
    }

    public void updateElo(Long studentId, int elo) {
        jdbc.update("UPDATE students SET elo = ?, updated_at = NOW() WHERE id = ?", elo, studentId);
    }

    /** Elo chỉ tính cho lần làm đầu tiên của một quiz; các lượt làm lại không đổi Elo. */
    public boolean isFirstAttempt(Long attemptId) {
        Boolean first = jdbc.queryForObject(
                """
                SELECT NOT EXISTS (
                    SELECT 1 FROM quiz_attempts a
                    JOIN quiz_attempts earlier
                      ON earlier.quiz_id = a.quiz_id AND earlier.student_id = a.student_id AND earlier.id < a.id
                    WHERE a.id = ?)
                """,
                Boolean.class,
                attemptId);
        return first == null || first;
    }

    public Integer lastEloChange(Long studentId) {
        List<Integer> rows = jdbc.query(
                "SELECT elo_change FROM quiz_answers WHERE student_id = ? AND elo_change IS NOT NULL"
                        + " ORDER BY answered_at DESC, id DESC LIMIT 1",
                (rs, i) -> rs.getObject(1, Integer.class),
                studentId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    /** Elo cuối mỗi tuần (T2 làm mốc) trong {@code weeks} tuần gần nhất; chỉ gồm tuần có làm bài. */
    public List<EloPoint> findEloHistory(Long studentId, int weeks) {
        String sql =
                """
                SELECT DISTINCT ON (date_trunc('week', answered_at))
                       date_trunc('week', answered_at)::date AS week_start, elo_after
                FROM quiz_answers
                WHERE student_id = ? AND elo_after IS NOT NULL
                  AND answered_at >= date_trunc('week', NOW()) - (? * INTERVAL '1 week')
                ORDER BY date_trunc('week', answered_at), answered_at DESC, id DESC
                """;
        return jdbc.query(
                sql,
                (rs, i) -> new EloPoint(rs.getObject("week_start", LocalDate.class), rs.getInt("elo_after")),
                studentId,
                weeks - 1);
    }

    /** {@code limit} bài quiz hoàn thành gần nhất (chỉ lần làm đầu, vì chỉ lần đó tính Elo). */
    public List<RecentResultItem> findRecentResults(Long studentId, int limit) {
        return jdbc.query(
                """
                SELECT a.quiz_id, q.title, u.full_name AS tutor_name, l.title AS lesson_title,
                       a.correct_count, a.total_questions, a.elo_change, a.completed_at,
                       (SELECT qa.elo_after FROM quiz_answers qa
                         WHERE qa.attempt_id = a.id AND qa.elo_after IS NOT NULL
                         ORDER BY qa.answered_at DESC, qa.id DESC LIMIT 1) AS elo_after
                FROM quiz_attempts a
                JOIN quizzes q ON q.id = a.quiz_id
                JOIN lessons l ON l.id = q.lesson_id
                JOIN classes c ON c.id = l.class_id
                JOIN users u ON u.id = c.tutor_id
                WHERE a.student_id = ? AND a.status = 'COMPLETED'
                  AND a.id = (SELECT MIN(f.id) FROM quiz_attempts f
                               WHERE f.quiz_id = a.quiz_id AND f.student_id = a.student_id)
                ORDER BY a.completed_at DESC, a.id DESC
                LIMIT ?
                """,
                (rs, i) -> new RecentResultItem(
                        rs.getLong("quiz_id"), rs.getString("title"), rs.getString("tutor_name"),
                        rs.getString("lesson_title"), rs.getInt("correct_count"), rs.getInt("total_questions"),
                        rs.getInt("elo_change"), rs.getObject("elo_after", Integer.class),
                        rs.getObject("completed_at", OffsetDateTime.class)),
                studentId,
                limit);
    }

    /** Top {@code limit} học sinh theo Elo giảm dần (đồng điểm cùng hạng). */
    public List<EloLeaderboardEntry> findEloTop(Long currentStudentId, int limit) {
        return jdbc.query(
                ELO_RANKED_SQL + " SELECT rk, full_name, elo, id FROM ranked ORDER BY rk, id LIMIT ?",
                (rs, i) -> new EloLeaderboardEntry(
                        rs.getInt("rk"), rs.getString("full_name"), rs.getInt("elo"),
                        rs.getLong("id") == currentStudentId),
                limit);
    }

    /** Hạng Elo của một học sinh trong toàn hệ thống. */
    public EloLeaderboardEntry findEloRank(Long studentId) {
        List<EloLeaderboardEntry> rows = jdbc.query(
                ELO_RANKED_SQL + " SELECT rk, full_name, elo, id FROM ranked WHERE id = ?",
                (rs, i) -> new EloLeaderboardEntry(
                        rs.getInt("rk"), rs.getString("full_name"), rs.getInt("elo"), true),
                studentId);
        return rows.isEmpty() ? null : rows.get(0);
    }

    public int countStudents() {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM students", Integer.class);
        return count == null ? 0 : count;
    }

    private static final String ELO_RANKED_SQL =
            """
            WITH ranked AS (
                SELECT s.id, u.full_name, s.elo, RANK() OVER (ORDER BY s.elo DESC) AS rk
                FROM students s JOIN users u ON u.id = s.id)
            """;

    public int countUnreadNotifications(Long userId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = FALSE", Integer.class, userId);
        return count == null ? 0 : count;
    }

    // ----------------------------------------------------------------- SESSIONS

    public List<ClassBrief> findOpenClasses(Long studentId) {
        return jdbc.query(
                """
                SELECT c.id, c.class_name, t.full_name AS tutor_name, c.teaching_mode, c.status
                FROM classes c
                JOIN users t ON t.id = c.tutor_id
                WHERE c.student_id = ? AND c.status IN ('TRIAL', 'ACTIVE')
                ORDER BY c.id
                """,
                (rs, i) -> new ClassBrief(
                        rs.getLong("id"),
                        rs.getString("class_name"),
                        rs.getString("tutor_name"),
                        rs.getString("teaching_mode"),
                        rs.getString("status")),
                studentId);
    }

    public List<IncomingReschedule> findIncomingReschedules(Long classId, LocalDate from, LocalDate to) {
        return jdbc.query(
                """
                SELECT e.class_id, e.exception_date, e.new_date, e.new_start_time, e.new_end_time,
                       sc.start_time, sc.end_time
                FROM schedule_exceptions e
                JOIN class_schedules sc ON sc.id = e.schedule_id
                WHERE e.class_id = ? AND e.exception_type = 'RESCHEDULED'
                  AND e.new_date >= ? AND e.new_date < ?
                  AND (e.exception_date < ? OR e.exception_date >= ?)
                """,
                (rs, i) -> new IncomingReschedule(
                        rs.getLong("class_id"),
                        rs.getObject("exception_date", LocalDate.class),
                        rs.getObject("new_date", LocalDate.class),
                        firstNonNull(rs.getObject("new_start_time", LocalTime.class), rs.getObject("start_time", LocalTime.class)),
                        firstNonNull(rs.getObject("new_end_time", LocalTime.class), rs.getObject("end_time", LocalTime.class))),
                classId,
                from,
                to,
                from,
                to);
    }

    private static <T> T firstNonNull(T first, T second) {
        return first != null ? first : second;
    }

    /** Buổi học (nhật ký dạy học) của học sinh trong [from, to) — lịch tuần. */
    public List<StudentSessionItem> findSessionsBetween(Long studentId, LocalDate from, LocalDate to) {
        return jdbc.query(
                SESSION_SELECT
                        + " WHERE c.student_id = ? AND t.log_date >= ? AND t.log_date < ?"
                        + " ORDER BY t.log_date, t.start_time, t.id",
                SESSION_MAPPER,
                studentId,
                from,
                to);
    }

    /** Lịch sử buổi học (tất cả nhật ký), mới nhất trước; lọc theo lớp nếu có. */
    public List<StudentSessionItem> findSessionHistory(Long studentId, Long classId) {
        String sql = SESSION_SELECT
                + " WHERE c.student_id = ?"
                + (classId != null ? " AND t.class_id = ?" : "")
                + " ORDER BY t.log_date DESC, t.start_time DESC, t.id DESC";
        return classId != null
                ? jdbc.query(sql, SESSION_MAPPER, studentId, classId)
                : jdbc.query(sql, SESSION_MAPPER, studentId);
    }

    /** Buổi sắp tới gần nhất: ca cố định (class_schedules) hoặc ca thử
     *  (classes.trial_*) đầu tiên chưa diễn ra, của các lớp đang mở. */
    public Optional<StudentSessionItem> findNextSession(Long studentId) {
        return jdbc.query(
                        """
                        SELECT * FROM (
                            SELECT c.id AS class_id, c.class_name, u.full_name AS tutor_name,
                                   cs.id AS schedule_id, cs.day_of_week AS day_of_week,
                                   cs.start_time, cs.end_time, 'SCHEDULED' AS status,
                                   c.teaching_mode, NULL::text AS meeting_url, NULL::text AS location,
                                   CASE
                                       WHEN cs.valid_from IS NOT NULL AND cs.valid_from > CURRENT_DATE
                                           THEN cs.valid_from + (((cs.day_of_week - FLOOR(DATE_PART('isodow', cs.valid_from)) + 7) % 7)::int)
                                       ELSE CURRENT_DATE + (((cs.day_of_week - FLOOR(DATE_PART('isodow', CURRENT_DATE)) + 7) % 7)::int)
                                   END AS next_date,
                                   2 AS kind
                            FROM classes c
                            JOIN users u ON u.id = c.tutor_id
                            JOIN class_schedules cs ON cs.class_id = c.id
                            WHERE c.student_id = ? AND c.status IN ('TRIAL', 'ACTIVE')
                            UNION ALL
                            SELECT c.id, c.class_name, u.full_name,
                                   NULL, NULL, c.trial_start_time, c.trial_end_time,
                                   CASE WHEN c.trial_date IS NULL THEN NULL
                                        WHEN c.trial_date >= CURRENT_DATE THEN 'SCHEDULED' ELSE NULL END,
                                   c.trial_teaching_mode, c.trial_meeting_url,
                                   COALESCE(c.trial_location, CASE WHEN c.trial_teaching_mode = 'AT_HOME' THEN
                       (SELECT pa.address FROM students sa JOIN parents pa ON pa.id = sa.parent_id
                         WHERE sa.id = c.student_id) END),
                                   c.trial_date, 1 AS kind
                            FROM classes c
                            JOIN users u ON u.id = c.tutor_id
                            WHERE c.student_id = ? AND c.status = 'TRIAL' AND c.trial_date IS NOT NULL
                        ) x
                        WHERE x.next_date IS NOT NULL
                          AND (x.kind = 1 OR (x.next_date > CURRENT_DATE
                               OR (x.next_date = CURRENT_DATE AND x.end_time >= CURRENT_TIME)))
                        ORDER BY x.next_date, x.start_time, x.kind
                        LIMIT 1
                        """,
                        (rs, i) -> {
                            LocalDate date = rs.getObject("next_date", LocalDate.class);
                            String status =
                                    date != null && date.isAfter(LocalDate.now()) ? "SCHEDULED" : "IN_PROGRESS";
                            return new StudentSessionItem(
                                    null,
                                    null,
                                    rs.getLong("class_id"),
                                    rs.getString("class_name"),
                                    rs.getString("tutor_name"),
                                    null,
                                    rs.getString("class_name"),
                                    date,
                                    date,
                                    rs.getObject("start_time", LocalTime.class),
                                    rs.getObject("end_time", LocalTime.class),
                                    status,
                                    rs.getString("teaching_mode"),
                                    rs.getString("meeting_url"),
                                    rs.getString("location"),
                                    false,
                                    null,
                                    null,
                                    0,
                                    null);
                        },
                        studentId,
                        studentId)
                .stream()
                .findFirst();
    }

    /** Buổi đã hoàn thành gần nhất = nhật ký dạy học mới nhất. */
    public Optional<StudentSessionItem> findLastCompletedSession(Long studentId) {
        return jdbc.query(
                        SESSION_SELECT
                                + " WHERE c.student_id = ?"
                                + " ORDER BY t.log_date DESC, t.start_time DESC, t.id DESC LIMIT 1",
                        SESSION_MAPPER,
                        studentId)
                .stream()
                .findFirst();
    }

    public List<StudentTutorItem> findTutors(Long studentId) {
        return jdbc.query(
                """
                SELECT c.id, c.class_name, c.status, c.tutor_id, t.full_name AS tutor_name, c.active_from,
                       (SELECT COUNT(*) FROM lessons l WHERE l.class_id = c.id AND l.status = 'PUBLISHED') AS done
                FROM classes c
                JOIN users t ON t.id = c.tutor_id
                WHERE c.student_id = ? AND c.status IN ('TRIAL', 'ACTIVE')
                ORDER BY c.created_at DESC
                """,
                (rs, i) -> new StudentTutorItem(
                        rs.getLong("id"),
                        rs.getString("class_name"),
                        rs.getString("status"),
                        rs.getLong("tutor_id"),
                        rs.getString("tutor_name"),
                        rs.getObject("active_from", LocalDate.class),
                        rs.getInt("done"),
                        findWeeklySlots(rs.getLong("id"))),
                studentId);
    }

    // ----------------------------------------------------------- CLASS WORKSPACE

    /** Danh sách lớp thuộc chính học sinh, gồm số liệu phục vụ thẻ tổng quan. */
    public List<StudentClassSummary> findClasses(Long studentId) {
        return jdbc.query(
                """
                SELECT c.id, c.class_name, c.status, c.teaching_mode, c.tutor_id,
                       t.full_name AS tutor_name, c.active_from,
                       (SELECT COUNT(*) FROM teaching_logs tl WHERE tl.class_id = c.id) AS completed_sessions,
                       (SELECT COUNT(*) FROM lessons l
                         WHERE l.class_id = c.id AND l.status = 'PUBLISHED') AS lesson_count,
                       (SELECT COUNT(*) FROM quizzes q JOIN lessons l ON l.id = q.lesson_id
                         WHERE l.class_id = c.id AND l.status = 'PUBLISHED' AND q.status <> 'DRAFT') AS quiz_count,
                       (SELECT COUNT(*) FROM lesson_materials lm JOIN lessons l ON l.id = lm.lesson_id
                         WHERE l.class_id = c.id AND l.status = 'PUBLISHED') AS material_count
                FROM classes c
                JOIN users t ON t.id = c.tutor_id
                WHERE c.student_id = ? AND c.status <> 'CANCELLED'
                ORDER BY CASE c.status WHEN 'ACTIVE' THEN 1 WHEN 'TRIAL' THEN 2 ELSE 3 END,
                         c.created_at DESC
                """,
                (rs, i) -> new StudentClassSummary(
                        rs.getLong("id"),
                        rs.getString("class_name"),
                        rs.getString("status"),
                        rs.getString("teaching_mode"),
                        rs.getLong("tutor_id"),
                        rs.getString("tutor_name"),
                        rs.getObject("active_from", LocalDate.class),
                        rs.getInt("completed_sessions"),
                        rs.getInt("lesson_count"),
                        rs.getInt("quiz_count"),
                        rs.getInt("material_count"),
                        findWeeklySlots(rs.getLong("id"))),
                studentId);
    }

    /** Chi tiết lớp dạng chỉ đọc; điều kiện student_id đồng thời là ownership guard. */
    /** Địa chỉ nhà phụ huynh của học sinh trong lớp (nơi học thử tại nhà mặc định). */
    public Optional<String> findHomeAddress(Long classId) {
        return jdbc.queryForList(
                        """
                        SELECT p.address FROM classes c JOIN students s ON s.id = c.student_id
                        JOIN parents p ON p.id = s.parent_id WHERE c.id = ?
                        """,
                        String.class,
                        classId)
                .stream()
                .filter(java.util.Objects::nonNull)
                .findFirst();
    }

    public Optional<StudentClassDetail> findClassDetail(Long classId, Long studentId) {
        return jdbc.query(
                        """
                        SELECT c.id, c.class_name, c.status, c.teaching_mode, c.price_per_session,
                               c.active_from, c.created_at, c.tutor_id, t.full_name AS tutor_name,
                               s.school, s.grade, s.learning_goal,
                               c.trial_date, c.trial_start_time, c.trial_end_time,
                               c.trial_teaching_mode, c.trial_meeting_url,
                               COALESCE(c.trial_location, CASE WHEN c.trial_teaching_mode = 'AT_HOME' THEN
                       (SELECT pa.address FROM students sa JOIN parents pa ON pa.id = sa.parent_id
                         WHERE sa.id = c.student_id) END) AS trial_location,
                               (SELECT COUNT(*) FROM teaching_logs tl WHERE tl.class_id = c.id) AS completed_sessions,
                               (SELECT COUNT(*) FROM lessons l
                                 WHERE l.class_id = c.id AND l.status = 'PUBLISHED') AS lesson_count,
                               (SELECT COUNT(*) FROM quizzes q JOIN lessons l ON l.id = q.lesson_id
                                 WHERE l.class_id = c.id AND l.status = 'PUBLISHED' AND q.status <> 'DRAFT') AS quiz_count,
                               (SELECT COUNT(*) FROM lesson_materials lm JOIN lessons l ON l.id = lm.lesson_id
                                 WHERE l.class_id = c.id AND l.status = 'PUBLISHED') AS material_count
                        FROM classes c
                        JOIN users t ON t.id = c.tutor_id
                        JOIN students s ON s.id = c.student_id
                        WHERE c.id = ? AND c.student_id = ?
                        """,
                        (rs, i) -> {
                            LocalDate trialDate = rs.getObject("trial_date", LocalDate.class);
                            StudentTrialSession trial = trialDate == null
                                    ? null
                                    : new StudentTrialSession(
                                            trialDate,
                                            rs.getObject("trial_start_time", LocalTime.class),
                                            rs.getObject("trial_end_time", LocalTime.class),
                                            rs.getString("trial_teaching_mode"),
                                            rs.getString("trial_meeting_url"),
                                            rs.getString("trial_location"));
                            return new StudentClassDetail(
                                    rs.getLong("id"),
                                    rs.getString("class_name"),
                                    rs.getString("status"),
                                    rs.getString("teaching_mode"),
                                    rs.getBigDecimal("price_per_session"),
                                    rs.getObject("active_from", LocalDate.class),
                                    rs.getObject("created_at", OffsetDateTime.class),
                                    rs.getLong("tutor_id"),
                                    rs.getString("tutor_name"),
                                    rs.getString("school"),
                                    rs.getString("grade"),
                                    rs.getString("learning_goal"),
                                    rs.getInt("completed_sessions"),
                                    rs.getInt("lesson_count"),
                                    rs.getInt("quiz_count"),
                                    rs.getInt("material_count"),
                                    findScheduleSlots(rs.getLong("id")),
                                    trial);
                        },
                        classId,
                        studentId)
                .stream()
                .findFirst();
    }

    private List<StudentScheduleSlot> findScheduleSlots(Long classId) {
        return jdbc.query(
                """
                SELECT day_of_week, start_time, end_time, valid_from, valid_to
                FROM class_schedules
                WHERE class_id = ?
                ORDER BY day_of_week, start_time
                """,
                (rs, i) -> new StudentScheduleSlot(
                        rs.getInt("day_of_week"),
                        rs.getObject("start_time", LocalTime.class),
                        rs.getObject("end_time", LocalTime.class),
                        rs.getObject("valid_from", LocalDate.class),
                        rs.getObject("valid_to", LocalDate.class)),
                classId);
    }

    public List<StudentLessonItem> findPublishedLessons(Long classId, Long studentId) {
        return jdbc.query(
                """
                SELECT x.lesson_id, x.lesson_number, x.title, x.created_at,
                       x.material_count, x.quiz_count
                FROM (
                    SELECT l.id AS lesson_id, l.title, l.created_at,
                           ROW_NUMBER() OVER (PARTITION BY l.class_id ORDER BY l.created_at, l.id) AS lesson_number,
                           (SELECT COUNT(*) FROM lesson_materials lm WHERE lm.lesson_id = l.id) AS material_count,
                           (SELECT COUNT(*) FROM quizzes q
                             WHERE q.lesson_id = l.id AND q.status <> 'DRAFT') AS quiz_count
                    FROM lessons l
                    JOIN classes c ON c.id = l.class_id
                    WHERE l.class_id = ? AND c.student_id = ? AND l.status = 'PUBLISHED'
                ) x
                ORDER BY x.lesson_number DESC, x.lesson_id DESC
                """,
                (rs, i) -> new StudentLessonItem(
                        rs.getLong("lesson_id"),
                        rs.getInt("lesson_number"),
                        rs.getString("title"),
                        rs.getObject("created_at", OffsetDateTime.class),
                        rs.getInt("material_count"),
                        rs.getInt("quiz_count")),
                classId,
                studentId);
    }

    public Optional<String> findQuizTutorNote(Long quizId) {
        return jdbc.queryForList("SELECT tutor_note FROM quizzes WHERE id = ?", String.class, quizId)
                .stream()
                .filter(java.util.Objects::nonNull)
                .findFirst();
    }

    public List<String> findQuizSkillNames(Long quizId) {
        return jdbc.queryForList(
                """
                SELECT DISTINCT cs.name FROM quiz_questions qq
                JOIN class_skills cs ON cs.id = qq.class_skill_id
                WHERE qq.quiz_id = ?
                ORDER BY cs.name
                """,
                String.class,
                quizId);
    }

    public List<StudentClassMaterialItem> findClassWorkspaceMaterials(Long classId, Long studentId) {
        return jdbc.query(
                """
                SELECT lm.id, lm.lesson_id, l.title AS lesson_title, lm.file_name, lm.file_type,
                       lm.file_size, u.full_name AS uploaded_by, lm.created_at
                FROM lesson_materials lm
                JOIN lessons l ON l.id = lm.lesson_id
                JOIN classes c ON c.id = l.class_id
                JOIN users u ON u.id = lm.uploaded_by
                WHERE c.id = ? AND c.student_id = ? AND l.status = 'PUBLISHED'
                ORDER BY l.created_at DESC, lm.created_at DESC, lm.id DESC
                """,
                (rs, i) -> new StudentClassMaterialItem(
                        rs.getLong("id"),
                        rs.getLong("lesson_id"),
                        rs.getString("lesson_title"),
                        rs.getString("file_name"),
                        rs.getString("file_type"),
                        rs.getObject("file_size", Long.class),
                        rs.getString("uploaded_by"),
                        rs.getObject("created_at", OffsetDateTime.class)),
                classId,
                studentId);
    }

    /** Ca cố định dạng "thứ|giờ bắt đầu|giờ kết thúc" (thứ ISO 1–7). */
    private List<String> findWeeklySlots(Long classId) {
        return jdbc.query(
                "SELECT day_of_week, start_time, end_time FROM class_schedules WHERE class_id = ?"
                        + " ORDER BY day_of_week, start_time",
                (rs, i) -> "%d|%s|%s"
                        .formatted(
                                rs.getInt("day_of_week"),
                                rs.getObject("start_time", LocalTime.class).toString().substring(0, 5),
                                rs.getObject("end_time", LocalTime.class).toString().substring(0, 5)),
                classId);
    }

    // ------------------------------------------------------------------- MATERIALS

    /** Trỏ buổi-log (id, class_id) để guard quyền truy cập tài liệu theo học sinh. */
    public record LogBrief(Long id, Long classId) {}

    public Optional<LogBrief> findTeachingLogById(Long logId) {
        return jdbc.query(
                        "SELECT id, class_id FROM teaching_logs WHERE id = ?",
                        (rs, i) -> new LogBrief(rs.getLong("id"), rs.getLong("class_id")),
                        logId)
                .stream()
                .findFirst();
    }

    public Long findClassStudentId(Long classId) {
        return jdbc.query(
                        "SELECT student_id FROM classes WHERE id = ?",
                        (rs, i) -> rs.getLong("student_id"),
                        classId)
                .stream()
                .findFirst()
                .orElse(null);
    }

    /**
     * Tài liệu của các bài giảng PUBLISHED thuộc lớp của chính học sinh (V16:
     * tài liệu nằm ở lesson của lớp, không ở buổi). Hiển thị trong chi tiết
     * buổi học khi học sinh mở buổi của lớp đó.
     */
    public List<StudentMaterialItem> findClassMaterials(Long classId, Long studentId) {
        return jdbc.query(
                """
                SELECT lm.id, lm.file_name, lm.file_type, lm.file_size,
                       u.full_name AS uploaded_by, lm.created_at
                FROM lesson_materials lm
                JOIN lessons l ON l.id = lm.lesson_id
                JOIN classes c ON c.id = l.class_id
                JOIN users u ON u.id = lm.uploaded_by
                WHERE c.id = ? AND c.student_id = ? AND l.status = 'PUBLISHED'
                ORDER BY lm.id
                """,
                (rs, i) -> new StudentMaterialItem(
                        rs.getLong("id"),
                        rs.getString("file_name"),
                        rs.getString("file_type"),
                        rs.getObject("file_size", Long.class),
                        rs.getString("uploaded_by"),
                        rs.getObject("created_at", OffsetDateTime.class)),
                classId,
                studentId);
    }

    // ------------------------------------------------------------------- QUIZZES

    /**
     * Quiz học sinh nhìn thấy (chỉ quiz ASSIGNED).
     * {@code status}, {@code lessonId} (vẫn nhận dưới tên tham số sessionId cho ổn định API) lọc tùy chọn;
     * {@code latestAttemptStatus} và {@code answeredCount} mô tả lượt làm mới nhất của chính học sinh.
     */
    public List<StudentQuizItem> findQuizzes(Long studentId, String status, Long sessionId) {
        return findQuizzes(studentId, status, sessionId, null);
    }

    public List<StudentQuizItem> findQuizzes(Long studentId, String status, Long sessionId, Long classId) {
        String sql =
                """
                SELECT * FROM (
                    SELECT q.id, q.title, q.total_questions, q.lesson_id, q.deadline,
                           l.title AS session_title, t.full_name AS tutor_name, c.id AS class_id,
                           c.class_name,
                           q.status AS eff_status,
                           (SELECT ta.status FROM quiz_attempts ta
                            WHERE ta.quiz_id = q.id AND ta.student_id = c.student_id
                            ORDER BY ta.started_at DESC, ta.id DESC LIMIT 1) AS latest_attempt_status,
                           COALESCE((SELECT COUNT(*) FROM quiz_answers a
                                      WHERE a.attempt_id = (SELECT ta.id FROM quiz_attempts ta
                                                             WHERE ta.quiz_id = q.id
                                                               AND ta.student_id = c.student_id
                                                             ORDER BY ta.started_at DESC, ta.id DESC
                                                             LIMIT 1)), 0) AS answered
                    FROM quizzes q
                    JOIN lessons l ON l.id = q.lesson_id
                    JOIN classes c ON c.id = l.class_id
                    JOIN users t ON t.id = c.tutor_id
                    WHERE c.student_id = ? AND q.status <> 'DRAFT'
                ) x
                WHERE (?::text IS NULL OR x.eff_status = ?)
                  AND (?::bigint IS NULL OR x.lesson_id = ?)
                  AND (?::bigint IS NULL OR x.class_id = ?)
                ORDER BY x.id DESC
                """;
        return jdbc.query(
                sql,
                (rs, i) -> new StudentQuizItem(
                        rs.getLong("id"),
                        rs.getString("title"),
                        rs.getString("eff_status"),
                        rs.getString("latest_attempt_status"),
                        rs.getObject("total_questions", Integer.class),
                        rs.getInt("answered"),
                        rs.getLong("lesson_id"),
                        rs.getString("session_title"),
                        rs.getString("tutor_name"),
                        rs.getLong("class_id"),
                        rs.getString("class_name"),
                        rs.getObject("deadline", OffsetDateTime.class)),
                studentId,
                status,
                status,
                sessionId,
                sessionId,
                classId,
                classId);
    }

    /** {@code lessonId} = bài giảng quiz gắn với (V16: quiz gắn lesson, không gắn buổi). */
    public Optional<QuizAccessRow> findQuizAccess(Long quizId) {
        return jdbc.query(
                        """
                        SELECT q.id, q.title, q.status, q.total_questions, c.student_id, c.tutor_id, q.lesson_id
                        FROM quizzes q
                        JOIN lessons l ON l.id = q.lesson_id
                        JOIN classes c ON c.id = l.class_id
                        WHERE q.id = ?
                        """,
                        (rs, i) -> new QuizAccessRow(
                                rs.getLong("id"),
                                rs.getString("title"),
                                rs.getString("status"),
                                rs.getObject("total_questions", Integer.class),
                                rs.getLong("student_id"),
                                rs.getLong("tutor_id"),
                                rs.getLong("lesson_id")),
                        quizId)
                .stream()
                .findFirst();
    }

    public int countQuestions(Long quizId) {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM quiz_questions WHERE quiz_id = ?", Integer.class, quizId);
        return n == null ? 0 : n;
    }

    /** Số câu đã trả lời trong một lượt. */
    public int countAttemptAnswers(Long attemptId) {
        Integer n = jdbc.queryForObject(
                "SELECT COUNT(*) FROM quiz_answers WHERE attempt_id = ?",
                Integer.class,
                attemptId);
        return n == null ? 0 : n;
    }

    /** Lượt mới nhất của một học sinh cho một quiz (không phân biệt trạng thái). */
    public Optional<Long> findLatestAttemptId(Long quizId, Long studentId) {
        return jdbc.query(
                """
                SELECT id FROM quiz_attempts
                WHERE quiz_id = ? AND student_id = ?
                ORDER BY started_at DESC, id DESC
                LIMIT 1
                """,
                (rs, i) -> rs.getLong("id"),
                quizId,
                studentId)
                .stream()
                .findFirst();
    }

    /** Tổng hợp một lượt: [số đúng, tổng thay đổi Elo, số câu đã trả lời]. */
    public int[] summarizeAttempt(Long attemptId) {
        return jdbc.queryForObject(
                """
                SELECT COALESCE(SUM(CASE WHEN is_correct THEN 1 ELSE 0 END), 0) AS correct,
                       COALESCE(SUM(elo_change), 0) AS elo,
                       COUNT(*) AS answered
                FROM quiz_answers
                WHERE attempt_id = ?
                """,
                (rs, i) -> new int[] {rs.getInt("correct"), rs.getInt("elo"), rs.getInt("answered")},
                attemptId);
    }

    public Optional<Long> findActiveAttemptId(Long quizId, Long studentId) {
        return jdbc.query(
                        "SELECT id FROM quiz_attempts WHERE quiz_id = ? AND student_id = ? AND status = 'ACTIVE'",
                        (rs, i) -> rs.getLong("id"),
                        quizId,
                        studentId)
                .stream()
                .findFirst();
    }

    public long createAttempt(Long quizId, Long studentId, int totalQuestions) {
        var created = jdbc.query(
                        """
                        INSERT INTO quiz_attempts (quiz_id, student_id, status, total_questions)
                        VALUES (?, ?, 'ACTIVE', ?)
                        ON CONFLICT (quiz_id, student_id) WHERE status = 'ACTIVE' DO NOTHING
                        RETURNING id
                        """,
                        (rs, i) -> rs.getLong("id"),
                        quizId,
                        studentId,
                        totalQuestions)
                .stream()
                .findFirst();
        return created.orElseGet(() -> findActiveAttemptId(quizId, studentId)
                .orElseThrow(() -> new IllegalStateException("Không thể tạo hoặc tìm thấy lượt quiz đang làm")));
    }

    public Optional<QuizAttemptSummary> findAttempt(Long quizId, Long attemptId, Long studentId) {
        return jdbc.query(
                """
                SELECT id, quiz_id, started_at, completed_at, status, correct_count,
                       total_questions, elo_change
                FROM quiz_attempts
                WHERE id = ? AND quiz_id = ? AND student_id = ?
                """,
                (rs, i) -> new QuizAttemptSummary(
                        rs.getLong("id"), rs.getLong("quiz_id"),
                        rs.getObject("started_at", OffsetDateTime.class),
                        rs.getObject("completed_at", OffsetDateTime.class),
                        rs.getString("status"), rs.getInt("correct_count"),
                        rs.getInt("total_questions"), rs.getInt("elo_change")),
                attemptId, quizId, studentId)
                .stream()
                .findFirst();
    }

    public List<QuizAttemptSummary> findAttempts(Long quizId, Long studentId) {
        return jdbc.query(
                """
                SELECT id, quiz_id, started_at, completed_at, status, correct_count,
                       total_questions, elo_change
                FROM quiz_attempts
                WHERE quiz_id = ? AND student_id = ?
                ORDER BY started_at DESC, id DESC
                """,
                (rs, i) -> new QuizAttemptSummary(
                        rs.getLong("id"), rs.getLong("quiz_id"),
                        rs.getObject("started_at", OffsetDateTime.class),
                        rs.getObject("completed_at", OffsetDateTime.class),
                        rs.getString("status"), rs.getInt("correct_count"),
                        rs.getInt("total_questions"), rs.getInt("elo_change")),
                quizId,
                studentId);
    }

    public void completeAttempt(Long attemptId, int correctCount, int totalQuestions, int eloChange) {
        jdbc.update(
                "UPDATE quiz_attempts SET status = 'COMPLETED', completed_at = NOW(), correct_count = ?, total_questions = ?, elo_change = ? WHERE id = ? AND status = 'ACTIVE'",
                correctCount, totalQuestions, eloChange, attemptId);
    }

    /** Câu chưa trả lời kế tiếp của một lượt (không kèm đáp án đúng). */
    public Optional<QuizQuestionForStudent> findNextQuestion(Long quizId, Long attemptId) {
        return jdbc.query(
                        """
                        SELECT qq.id, qq.question_number, qq.question_text, qq.option_a, qq.option_b,
                               qq.option_c, qq.option_d, qq.cefr_level, cs.name AS skill_name
                        FROM quiz_questions qq
                        LEFT JOIN class_skills cs ON cs.id = qq.class_skill_id
                        WHERE qq.quiz_id = ?
                          AND NOT EXISTS (SELECT 1 FROM quiz_answers a
                                           WHERE a.question_id = qq.id AND a.attempt_id = ?)
                        ORDER BY qq.question_number
                        LIMIT 1
                        """,
                        (rs, i) -> new QuizQuestionForStudent(
                                rs.getLong("id"),
                                rs.getInt("question_number"),
                                rs.getString("question_text"),
                                rs.getString("option_a"),
                                rs.getString("option_b"),
                                rs.getString("option_c"),
                                rs.getString("option_d"),
                                rs.getString("skill_name"),
                                rs.getString("cefr_level")),
                        quizId,
                        attemptId)
                .stream()
                .findFirst();
    }

    /** Toàn bộ câu của quiz kèm bài làm của một lượt; đáp án đúng/giải thích chỉ lộ ra ở câu đã trả lời. */
    public List<TutorAttemptQuestion> findQuestionsForTutor(Long quizId, Long attemptId) {
        return jdbc.query(
                """
                SELECT qq.id, qq.question_number, qq.question_text, qq.option_a, qq.option_b, qq.option_c,
                       qq.option_d, qq.cefr_level, cs.name AS skill_name, qq.correct_answer, qq.explanation,
                       a.selected_answer, a.is_correct
                FROM quiz_questions qq
                LEFT JOIN class_skills cs ON cs.id = qq.class_skill_id
                LEFT JOIN quiz_answers a ON a.question_id = qq.id AND a.attempt_id = ?
                WHERE qq.quiz_id = ?
                ORDER BY qq.question_number
                """,
                (rs, i) -> {
                    boolean answered = rs.getString("selected_answer") != null;
                    return new TutorAttemptQuestion(
                            rs.getLong("id"), rs.getInt("question_number"),
                            rs.getString("question_text"), rs.getString("option_a"),
                            rs.getString("option_b"), rs.getString("option_c"),
                            rs.getString("option_d"), rs.getString("skill_name"),
                            rs.getString("cefr_level"), answered,
                            answered ? rs.getString("selected_answer").trim() : null,
                            answered ? rs.getBoolean("is_correct") : null,
                            answered ? rs.getString("correct_answer").trim() : null,
                            answered ? rs.getString("explanation") : null);
                },
                attemptId, quizId);
    }

    public List<StudentQuizQuestion> findQuestionsForStudent(Long quizId, Long attemptId) {
        return jdbc.query(
                """
                SELECT qq.id, qq.question_number, qq.question_text, qq.option_a, qq.option_b, qq.option_c,
                       qq.option_d, qq.cefr_level, cs.name AS skill_name, qq.correct_answer, qq.explanation,
                       a.selected_answer, a.is_correct
                FROM quiz_questions qq
                LEFT JOIN class_skills cs ON cs.id = qq.class_skill_id
                LEFT JOIN quiz_answers a ON a.question_id = qq.id AND a.attempt_id = ?
                WHERE qq.quiz_id = ?
                ORDER BY qq.question_number
                """,
                (rs, i) -> {
                    boolean answered = rs.getString("selected_answer") != null;
                    return new StudentQuizQuestion(
                            rs.getLong("id"),
                            rs.getInt("question_number"),
                            rs.getString("question_text"),
                            rs.getString("option_a"),
                            rs.getString("option_b"),
                            rs.getString("option_c"),
                            rs.getString("option_d"),
                            rs.getString("skill_name"),
                            rs.getString("cefr_level"),
                            answered,
                            answered ? rs.getString("selected_answer").trim() : null,
                            answered ? rs.getBoolean("is_correct") : null,
                            answered ? rs.getString("correct_answer").trim() : null,
                            answered ? rs.getString("explanation") : null);
                },
                attemptId,
                quizId);
    }

    public Optional<QuestionRow> findQuestion(Long quizId, Long questionId) {
        return jdbc.query(
                        "SELECT id, quiz_id, correct_answer, explanation, cefr_level FROM quiz_questions"
                                + " WHERE id = ? AND quiz_id = ?",
                        (rs, i) -> new QuestionRow(
                                rs.getLong("id"),
                                rs.getLong("quiz_id"),
                                rs.getString("correct_answer").trim(),
                                rs.getString("explanation"),
                                rs.getString("cefr_level")),
                        questionId,
                        quizId)
                .stream()
                .findFirst();
    }

    public Optional<StoredAnswerRow> findStoredAnswer(Long attemptId, Long questionId) {
        return jdbc.query(
                        "SELECT selected_answer, is_correct, elo_before, elo_after, elo_change FROM quiz_answers"
                                + " WHERE attempt_id = ? AND question_id = ?",
                        (rs, i) -> new StoredAnswerRow(
                                rs.getString("selected_answer").trim(),
                                rs.getBoolean("is_correct"),
                                rs.getObject("elo_before", Integer.class),
                                rs.getObject("elo_after", Integer.class),
                                rs.getObject("elo_change", Integer.class)),
                        attemptId,
                        questionId)
                .stream()
                .findFirst();
    }

    /** Ghi bài làm trong một lượt; UNIQUE (attempt, question) chống ghi trùng. */
    public int insertAnswer(
            Long attemptId, Long studentId, Long questionId, String selected, boolean correct,
            Integer before, Integer after, Integer change) {
        return jdbc.update(
                """
                INSERT INTO quiz_answers (attempt_id, question_id, student_id, selected_answer, is_correct,
                                          elo_before, elo_after, elo_change)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT (attempt_id, question_id) DO NOTHING
                """,
                attemptId,
                questionId,
                studentId,
                selected,
                correct,
                before,
                after,
                change);
    }

    /**
     * Sinh thẻ ôn tập: snapshot nội dung câu hỏi vào review_cards (không giữ FK
     * với quiz) và đến hạn ôn ngay để học sinh ôn lại ngay sau bài làm. Dùng khi học sinh trả lời
     * sai (auto) hoặc chủ động thêm câu (thủ công). Trùng nội dung (cùng học sinh
     * + câu + CEFR) thì bỏ qua — thẻ đã có lịch riêng.
     * @return id thẻ nếu chèn mới, null nếu thẻ đã tồn tại.
     */
    // ---------------------------------------------------------------- DECKS (V26)

    /** Toàn bộ deck của học sinh: deck mặc định trước, rồi theo ngày tạo. */
    public List<ReviewDeckRow> findReviewDecks(Long studentId) {
        return jdbc.query(
                        """
                        SELECT d.id, d.name, d.is_default,
                               (SELECT COUNT(*) FROM review_cards c
                                 WHERE c.student_id = ? AND c.deck_id = d.id) AS card_count,
                               (SELECT COUNT(*) FROM review_cards c
                                  LEFT JOIN spaced_repetition_reviews rr
                                     ON rr.student_id = c.student_id
                                    AND rr.card_id = c.id
                                    AND rr.rating IS NULL
                                 WHERE c.student_id = ? AND c.deck_id = d.id
                                   AND c.next_review IS NOT NULL
                                   AND (c.next_review <= NOW() OR rr.id IS NOT NULL)) AS due_count
                        FROM review_decks d
                        WHERE d.student_id = ?
                        ORDER BY d.is_default DESC, d.created_at, d.id
                        """,
                        (rs, i) -> new ReviewDeckRow(
                                rs.getLong("id"),
                                rs.getString("name"),
                                rs.getBoolean("is_default"),
                                rs.getInt("card_count"),
                                rs.getInt("due_count")),
                        studentId,
                        studentId,
                        studentId);
    }

    /** Ownership guard: deck phải tồn tại và thuộc chính học sinh; kèm số thẻ / số câu đến hạn. */
    public Optional<ReviewDeckRow> findReviewDeck(Long studentId, Long deckId) {
        return jdbc.query(
                        """
                        SELECT d.id, d.name, d.is_default,
                               (SELECT COUNT(*) FROM review_cards c
                                 WHERE c.student_id = ? AND c.deck_id = d.id) AS card_count,
                               (SELECT COUNT(*) FROM review_cards c
                                  LEFT JOIN spaced_repetition_reviews rr
                                     ON rr.student_id = c.student_id
                                    AND rr.card_id = c.id
                                    AND rr.rating IS NULL
                                 WHERE c.student_id = ? AND c.deck_id = d.id
                                   AND c.next_review IS NOT NULL
                                   AND (c.next_review <= NOW() OR rr.id IS NOT NULL)) AS due_count
                        FROM review_decks d
                        WHERE d.student_id = ? AND d.id = ?
                        """,
                        (rs, i) -> new ReviewDeckRow(
                                rs.getLong("id"),
                                rs.getString("name"),
                                rs.getBoolean("is_default"),
                                rs.getInt("card_count"),
                                rs.getInt("due_count")),
                        studentId,
                        studentId,
                        studentId,
                        deckId)
                .stream()
                .findFirst();
    }

    public Optional<Long> findDefaultDeckId(Long studentId) {
        return jdbc.query(
                        "SELECT id FROM review_decks WHERE student_id = ? AND is_default",
                        (rs, i) -> rs.getLong(1),
                        studentId)
                .stream()
                .findFirst();
    }

    public Optional<Long> insertReviewDeck(Long studentId, String name) {
        return jdbc.query(
                        "INSERT INTO review_decks (student_id, name) VALUES (?, ?) RETURNING id",
                        (rs, i) -> rs.getLong(1),
                        studentId,
                        name.trim())
                .stream()
                .findFirst();
    }

    public int countReviewDecks(Long studentId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM review_decks WHERE student_id = ?",
                Integer.class,
                studentId);
        return count == null ? 0 : count;
    }

    public void updateReviewDeckName(Long studentId, Long deckId, String name) {
        jdbc.update(
                "UPDATE review_decks SET name = ? WHERE student_id = ? AND id = ?",
                name.trim(),
                studentId,
                deckId);
    }

    /** Chỉ xóa được deck thường; {@code is_default} chặn → 0 dòng xóa. */
    public int deleteReviewDeck(Long studentId, Long deckId) {
        return jdbc.update(
                "DELETE FROM review_decks WHERE student_id = ? AND id = ? AND is_default = FALSE",
                studentId,
                deckId);
    }

    public boolean reviewDeckNameTaken(Long studentId, String name) {
        Long id = jdbc.query(
                        "SELECT id FROM review_decks WHERE student_id = ? AND name = ?",
                        (rs, i) -> rs.getLong(1),
                        studentId,
                        name.trim())
                .stream()
                .findFirst()
                .orElse(null);
        return id != null;
    }

    /**
     * Sinh thẻ ôn tập: snapshot nội dung câu hỏi vào review_cards (không giữ FK
     * với quiz) và đến hạn ôn ngay để học sinh ôn lại ngay sau bài làm. Dùng khi học sinh trả lời
     * sai (auto, vào deck mặc định) hoặc chủ động thêm câu (thủ công, chọn deck).
     * Trùng nội dung trong cùng deck (cùng học sinh + câu + CEFR) thì bỏ qua —
     * thẻ đã có lịch riêng; cùng nội dung trong deck khác được phép, lịch độc lập.
     * @return id thẻ nếu chèn mới, null nếu thẻ đã tồn tại trong deck.
     */
    public Long insertReviewCardSnapshot(Long studentId, Long questionId, Long deckId) {
        return jdbc.query(
                        """
                        INSERT INTO review_cards (
                            student_id, deck_id, question_text, option_a, option_b, option_c, option_d,
                            correct_answer, explanation, skill_name, cefr_level, next_review
                        )
                        SELECT ? AS student_id, ? AS deck_id,
                               qq.question_text, qq.option_a, qq.option_b, qq.option_c, qq.option_d,
                               qq.correct_answer, qq.explanation, cs.name, qq.cefr_level,
                               NOW()
                        FROM quiz_questions qq
                        LEFT JOIN class_skills cs ON cs.id = qq.class_skill_id
                        WHERE qq.id = ?
                          AND NOT EXISTS (
                              SELECT 1 FROM review_cards c
                              WHERE c.student_id = ?
                                AND c.deck_id = ?
                                AND c.question_text = qq.question_text
                                -- IS NOT DISTINCT FROM: cefr_level có thể NULL (không có câu
                                -- nào cả hai NULL vẫn là cùng nội dung, khớp unique index).
                                AND c.cefr_level IS NOT DISTINCT FROM qq.cefr_level)
                        RETURNING id
                        """,
                        (rs, i) -> rs.getLong(1),
                        studentId,
                        deckId,
                        questionId,
                        studentId,
                        deckId)
                .stream()
                .findFirst()
                .orElse(null);
    }

    /** Bỏ lưu: xoá thẻ khớp nội dung câu hỏi này ở mọi deck của học sinh; trả số thẻ đã xoá. */
    public int deleteReviewCardsForQuestion(Long studentId, Long questionId) {
        return jdbc.update(
                """
                DELETE FROM review_cards c
                USING quiz_questions qq
                WHERE qq.id = ? AND c.student_id = ?
                  AND c.question_text = qq.question_text
                  AND c.cefr_level IS NOT DISTINCT FROM qq.cefr_level
                """,
                questionId,
                studentId);
    }

    /** Thẻ ôn tập đã tồn tại cho câu hỏi này của học sinh ở BẤT KỲ deck nào. */
    public boolean existsReviewCardForQuestion(Long studentId, Long questionId) {
        Boolean found = jdbc.query(
                        """
                        SELECT EXISTS (
                            SELECT 1 FROM review_cards c
                            JOIN quiz_questions qq ON qq.id = ?
                            WHERE c.student_id = ?
                              AND c.question_text = qq.question_text
                              AND c.cefr_level IS NOT DISTINCT FROM qq.cefr_level)
                        """,
                        rs -> rs.next() && rs.getBoolean(1),
                        questionId,
                        studentId);
        return found != null && found;
    }

    /** Câu hỏi đã có thẻ trong đúng deck này (khớp unique key (học sinh, deck, nội dung)). */
    public boolean existsReviewCardInDeck(Long studentId, Long questionId, Long deckId) {
        Boolean found = jdbc.query(
                        """
                        SELECT EXISTS (
                            SELECT 1 FROM review_cards c
                            JOIN quiz_questions qq ON qq.id = ?
                            WHERE c.student_id = ?
                              AND c.deck_id = ?
                              AND c.question_text = qq.question_text
                              AND c.cefr_level IS NOT DISTINCT FROM qq.cefr_level)
                        """,
                        rs -> rs.next() && rs.getBoolean(1),
                        questionId,
                        studentId,
                        deckId);
        return found != null && found;
    }

    /** Tổng hợp kết quả: [số đúng, tổng thay đổi Elo]. */
    public int[] summarize(Long quizId, Long studentId) {
        return jdbc.queryForObject(
                """
                SELECT COALESCE(SUM(CASE WHEN a.is_correct THEN 1 ELSE 0 END), 0) AS correct,
                       COALESCE(SUM(a.elo_change), 0) AS elo
                FROM quiz_answers a JOIN quiz_questions qq ON qq.id = a.question_id
                WHERE qq.quiz_id = ? AND a.student_id = ?
                """,
                (ResultSet rs, int i) -> new int[] {rs.getInt("correct"), rs.getInt("elo")},
                quizId,
                studentId);
    }

    /** Thẻ đến hạn (next_review <= NOW), quá hạn lâu nhất trước. */
    public List<DueReviewItem> findDueReviews(Long studentId, int limit) {
        return jdbc.query(
                        """
                SELECT c.id AS card_id, c.question_text,
                       c.option_a, c.option_b, c.option_c, c.option_d,
                       c.skill_name, c.cefr_level, c.next_review, c.review_count,
                       c.review_interval_seconds
                FROM review_cards c
                WHERE c.student_id = ?
                  AND c.next_review IS NOT NULL
                  AND c.next_review <= NOW()
                ORDER BY c.next_review, c.id
                LIMIT ?
                """,
                        (rs, i) -> new DueReviewItem(
                                rs.getLong("card_id"),
                                rs.getString("question_text"),
                                rs.getString("option_a"),
                                rs.getString("option_b"),
                                rs.getString("option_c"),
                                rs.getString("option_d"),
                                rs.getString("skill_name"),
                                rs.getString("cefr_level"),
                                rs.getObject("next_review", OffsetDateTime.class),
                                rs.getInt("review_count")),
                        studentId,
                        limit);
    }

    public ReviewStatsResponse findReviewStats(Long studentId) {
        return jdbc.queryForObject(
                        """
                SELECT
                    (SELECT COUNT(*) FROM review_cards c
                      WHERE c.student_id = ? AND c.next_review <= NOW()) AS due_count,
                    (SELECT COUNT(*) FROM review_cards c
                      WHERE c.student_id = ?) AS total_count,
                    (SELECT COUNT(*) FROM spaced_repetition_reviews rr
                      WHERE rr.student_id = ?
                        AND rr.rated_at >= (date_trunc('day', NOW() AT TIME ZONE 'Asia/Ho_Chi_Minh')
                                            AT TIME ZONE 'Asia/Ho_Chi_Minh')) AS reviewed_today,
                    (SELECT MIN(c.next_review) FROM review_cards c
                      WHERE c.student_id = ? AND c.next_review > NOW()) AS next_review
                """,
                        (rs, i) -> new ReviewStatsResponse(
                                rs.getInt("due_count"),
                                rs.getInt("total_count"),
                                rs.getInt("reviewed_today"),
                                rs.getObject("next_review", OffsetDateTime.class)),
                        studentId,
                        studentId,
                        studentId,
                        studentId);
    }

    private static final String REVIEW_CARD_STATE_SELECT =
            """
            SELECT c.id AS card_id, c.correct_answer, c.explanation, c.next_review,
                   c.easiness_factor, c.repetitions, COALESCE(c.review_interval_seconds, 0) AS interval_seconds
            FROM review_cards c
            """;

    private static ReviewCardStateRow mapReviewCardState(ResultSet rs) throws SQLException {
        return new ReviewCardStateRow(
                rs.getLong("card_id"),
                rs.getString("correct_answer").trim(),
                rs.getString("explanation"),
                rs.getObject("next_review", OffsetDateTime.class),
                rs.getBigDecimal("easiness_factor").doubleValue(),
                rs.getInt("repetitions"),
                rs.getInt("interval_seconds"));
    }

    /** Khoá dòng thẻ để hai lần trả lời đồng thời không cùng lên lịch. */
    public Optional<ReviewCardStateRow> lockReviewCard(Long studentId, Long cardId) {
        return jdbc.query(
                        REVIEW_CARD_STATE_SELECT + " WHERE c.student_id = ? AND c.id = ? FOR UPDATE OF c",
                        (rs, i) -> mapReviewCardState(rs),
                        studentId,
                        cardId)
                .stream()
                .findFirst();
    }

    /** Thẻ của học sinh có nội dung trùng câu hỏi này (ở bất kỳ deck nào). */
    public Optional<ReviewCardStateRow> lockReviewCardForQuestion(Long studentId, Long questionId) {
        return jdbc.query(
                        REVIEW_CARD_STATE_SELECT
                                + """
                                  JOIN quiz_questions qq ON qq.id = ?
                                  WHERE c.student_id = ?
                                    AND c.question_text = qq.question_text
                                    AND c.cefr_level IS NOT DISTINCT FROM qq.cefr_level
                                  ORDER BY c.id
                                  LIMIT 1
                                  FOR UPDATE OF c
                                  """,
                        (rs, i) -> mapReviewCardState(rs),
                        questionId,
                        studentId)
                .stream()
                .findFirst();
    }

    /** Ghi lịch sử một lần ôn (đã chấm và lên lịch xong). */
    public void insertReviewLog(Long cardId, Long studentId, String selected, boolean correct, int quality,
            Integer responseMs, OffsetDateTime ratedAt, OffsetDateTime nextReview, int intervalSeconds) {
        jdbc.update(
                """
                INSERT INTO spaced_repetition_reviews
                    (card_id, student_id, selected_answer, is_correct, quality, response_ms,
                     answered_at, rated_at, next_review, interval_seconds)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                cardId,
                studentId,
                selected,
                correct,
                quality,
                responseMs,
                ratedAt,
                ratedAt,
                nextReview,
                intervalSeconds);
    }

    /** Cập nhật thông số SM-2 của thẻ; trả về review_count mới. */
    public int updateReviewCardSm2(Long cardId, OffsetDateTime reviewedAt, double easinessFactor, int repetitions,
            boolean lapsed, OffsetDateTime nextReview, int intervalSeconds) {
        return jdbc.queryForObject(
                """
                UPDATE review_cards
                SET next_review = ?, review_interval_seconds = ?, easiness_factor = ?, repetitions = ?,
                    lapses = lapses + ?, review_count = review_count + 1, last_reviewed_at = ?
                WHERE id = ?
                RETURNING review_count
                """,
                Integer.class,
                nextReview,
                intervalSeconds,
                easinessFactor,
                repetitions,
                lapsed ? 1 : 0,
                reviewedAt,
                cardId);
    }

    /** Toàn bộ thẻ (mới nhất trước); {@code deckId} null = tất cả deck. */
    public List<ReviewItem> findReviewList(Long studentId, Long deckId) {
        return jdbc.query(
                        """
                SELECT c.id AS card_id, c.question_text, c.option_a, c.option_b, c.option_c, c.option_d,
                       c.last_rating, c.correct_answer, c.explanation, c.skill_name, c.created_at
                FROM review_cards c
                WHERE c.student_id = ?
                  AND (?::bigint IS NULL OR c.deck_id = ?)
                ORDER BY c.created_at DESC, c.id
                """,
                        (rs, i) -> mapReview(rs),
                        studentId,
                        deckId,
                        deckId);
    }

    private static ReviewItem mapReview(ResultSet rs) throws SQLException {
        return new ReviewItem(
                rs.getLong("card_id"),
                rs.getString("question_text"),
                rs.getString("option_a"),
                rs.getString("option_b"),
                rs.getString("option_c"),
                rs.getString("option_d"),
                rs.getString("last_rating"),
                rs.getString("correct_answer").trim(),
                rs.getString("explanation"),
                rs.getString("skill_name"),
                rs.getObject("created_at", OffsetDateTime.class));
    }
}
