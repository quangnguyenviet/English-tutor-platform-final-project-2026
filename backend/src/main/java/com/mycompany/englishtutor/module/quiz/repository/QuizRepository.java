package com.mycompany.englishtutor.module.quiz.repository;

import java.sql.ResultSet;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.mycompany.englishtutor.module.quiz.api.request.QuizQuestionRequest;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Truy vấn đọc/ghi cho module quiz (API_DESIGN §3.7, FR-13 — lát cắt gia sư
 * nhập thủ công). V16: quiz gắn bài giảng (quizzes.lesson_id), không gắn buổi
 * học — sở hữu suy qua chuỗi {@code quizzes → lessons → classes.tutor_id}
 * (mỗi lớp 1 gia sư + 1 học sinh, FK thẳng trên {@code classes}).
 *
 * <p>Bảng {@code quizzes}, {@code quiz_questions}, {@code skills} chưa có
 * entity JPA nên dùng JdbcTemplate, tương tự module {@code classroom}.
 */
@Repository
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class QuizRepository {

    /** Chủ sở hữu bài giảng (guard tạo/đọc quiz theo lesson). */
    public record LessonOwnershipRow(Long lessonId, Long classId, Long tutorId, Long studentId) {}

    /** Dòng quiz kèm chuỗi sở hữu (guard cập nhật/giao bài theo quiz). */
    public record QuizOwnershipRow(
            Long quizId,
            Long lessonId,
            Long classId,
            Long tutorId,
            Long studentId,
            String status,
            String title,
            Integer totalQuestions) {}

    /** Chi tiết quiz kèm câu hỏi (gia sư view). */
    public record QuizRow(
            Long quizId,
            String title,
            String status,
            Long lessonId,
            Integer totalQuestions) {}

    /** Một câu hỏi kèm tên kỹ năng (JOIN LEFT, skill null = câu không gắn kỹ năng). */
    public record QuizQuestionRow(
            Long questionId,
            Integer questionNumber,
            String questionText,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            String correctAnswer,
            String explanation,
            String cefrLevel,
            Long classSkillId,
            String skillCode) {
        public QuizQuestionRow(
                Integer questionNumber,
                String questionText,
                String optionA,
                String optionB,
                String optionC,
                String optionD,
                String correctAnswer,
                String explanation,
                String cefrLevel,
                String skillCode) {
            this(null, questionNumber, questionText, optionA, optionB, optionC, optionD,
                    correctAnswer, explanation, cefrLevel, null, skillCode);
        }

        public QuizQuestionRow(
                Long questionId,
                Integer questionNumber,
                String questionText,
                String optionA,
                String optionB,
                String optionC,
                String optionD,
                String correctAnswer,
                String explanation,
                String cefrLevel,
                String skillCode) {
            this(questionId, questionNumber, questionText, optionA, optionB, optionC, optionD,
                    correctAnswer, explanation, cefrLevel, null, skillCode);
        }

    }

    /** Kỹ năng catalog (ô chọn khi soạn quiz). */
    public record SkillRow(String skillCode, String skillName, String category) {}

    public record ClassSkillRow(Long classSkillId, String name, String description, String status) {}

    JdbcTemplate jdbcTemplate;

    // ------------------------------------------------------------------- OWNERSHIP

    /** Chủ sở hữu bài giảng (không khóa — đủ để guard tạo/đọc quiz theo lesson). */
    public Optional<LessonOwnershipRow> findLessonOwnership(Long lessonId) {
        return jdbcTemplate.query(
                        """
                        SELECT l.id, l.class_id, c.tutor_id, c.student_id
                        FROM lessons l
                        JOIN classes c ON c.id = l.class_id
                        WHERE l.id = ?
                        """,
                        (ResultSet rs, int rowNum) ->
                                new LessonOwnershipRow(
                                        rs.getLong("id"),
                                        rs.getLong("class_id"),
                                        rs.getLong("tutor_id"),
                                        rs.getLong("student_id")),
                        lessonId)
                .stream()
                .findFirst();
    }

    /** Quiz kèm chuỗi sở hữu (khóa FOR UPDATE cho thao tác sửa/giao bài). */
    public Optional<QuizOwnershipRow> lockQuiz(Long quizId) {
        return jdbcTemplate.query(
                        """
                        SELECT q.id, q.lesson_id, q.status, q.title, q.total_questions,
                               l.class_id, c.tutor_id, c.student_id
                        FROM quizzes q
                        JOIN lessons l ON l.id = q.lesson_id
                        JOIN classes c ON c.id = l.class_id
                        WHERE q.id = ?
                        FOR UPDATE OF q
                        """,
                        (ResultSet rs, int rowNum) ->
                                new QuizOwnershipRow(
                                        rs.getLong("id"),
                                        rs.getLong("lesson_id"),
                                        rs.getLong("class_id"),
                                        rs.getLong("tutor_id"),
                                        rs.getLong("student_id"),
                                        rs.getString("status"),
                                        rs.getString("title"),
                                        rs.getObject("total_questions", Integer.class)),
                        quizId)
                .stream()
                .findFirst();
    }

    /** Quiz không khóa (đọc chi tiết — guard bằng ownership query khác khi cần). */
    public Optional<QuizRow> findQuiz(Long quizId) {
        return jdbcTemplate.query(
                        """
                        SELECT id, title, status, lesson_id, total_questions
                        FROM quizzes
                        WHERE id = ?
                        """,
                        (ResultSet rs, int rowNum) ->
                                new QuizRow(
                                        rs.getLong("id"),
                                        rs.getString("title"),
                                        rs.getString("status"),
                                        rs.getLong("lesson_id"),
                                        rs.getObject("total_questions", Integer.class)),
                        quizId)
                .stream()
                .findFirst();
    }

    // ------------------------------------------------------------------- READ

    /** Danh sách quiz của 1 bài giảng (card "Quiz bài giảng"). */
    public List<QuizRow> findLessonQuizzes(Long lessonId) {
        return jdbcTemplate.query(
                        """
                        SELECT id, title, status, lesson_id, total_questions, created_at
                        FROM quizzes
                        WHERE lesson_id = ?
                        ORDER BY id
                        """,
                        (ResultSet rs, int rowNum) ->
                                new QuizRow(
                                        rs.getLong("id"),
                                        rs.getString("title"),
                                        rs.getString("status"),
                                        rs.getLong("lesson_id"),
                                        rs.getObject("total_questions", Integer.class)),
                        lessonId)
                .stream()
                .toList();
    }

    /** Toàn bộ câu hỏi của quiz theo số thứ tự (skill JOIN để trả skill_code). */
    public List<QuizQuestionRow> findQuizQuestions(Long quizId) {
        return jdbcTemplate.query(
                        """
                        SELECT qq.id, qq.question_number, qq.question_text, qq.option_a, qq.option_b,
                               qq.option_c, qq.option_d, qq.correct_answer, qq.explanation,
                               qq.cefr_level, cs.id AS class_skill_id,
                               'class_' || cs.id::text AS skill_code
                        FROM quiz_questions qq
                        LEFT JOIN class_skills cs ON cs.id = qq.class_skill_id
                        WHERE qq.quiz_id = ?
                        ORDER BY qq.question_number
                        """,
                        (ResultSet rs, int rowNum) ->
                                new QuizQuestionRow(
                                        rs.getLong("id"),
                                        rs.getInt("question_number"),
                                        rs.getString("question_text"),
                                        rs.getString("option_a"),
                                        rs.getString("option_b"),
                                        rs.getString("option_c"),
                                        rs.getString("option_d"),
                                        rs.getString("correct_answer"),
                                        rs.getString("explanation"),
                                        rs.getString("cefr_level"),
                                        rs.getLong("class_skill_id"),
                                        rs.getString("skill_code")),
                        quizId)
                .stream()
                .toList();
    }

    /** Skills đang active trong các class; giữ tên method để tương thích service cũ. */
    public List<SkillRow> findSkills() {
        return jdbcTemplate.query(
                        "SELECT id, name FROM class_skills WHERE status = 'ACTIVE' ORDER BY lower(name), id",
                        (ResultSet rs, int rowNum) ->
                                new SkillRow(
                                        "class_" + rs.getLong("id"),
                                        rs.getString("name"),
                                        null))
                .stream()
                .toList();
    }

    public Optional<Long> findSkillIdByCode(String skillCode) {
        if (skillCode == null || !skillCode.startsWith("class_")) {
            return Optional.empty();
        }
        try {
            return Optional.of(Long.parseLong(skillCode.substring("class_".length())));
        } catch (NumberFormatException ex) {
            return Optional.empty();
        }
    }

    public List<ClassSkillRow> findClassSkills(Long classId) {
        return jdbcTemplate.query(
                """
                SELECT cs.id, cs.name, cs.description, cs.status
                FROM class_skills cs
                WHERE cs.class_id = ? AND cs.status = 'ACTIVE'
                ORDER BY lower(cs.name)
                """,
                (rs, n) -> new ClassSkillRow(rs.getLong("id"), rs.getString("name"), rs.getString("description"), rs.getString("status")), classId).stream().toList();
    }

    public boolean classOwnedBy(Long classId, Long tutorId) {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM classes WHERE id = ? AND tutor_id = ?", Integer.class, classId, tutorId);
        return count != null && count > 0;
    }

    public Optional<Long> insertCustomClassSkill(Long classId, Long creatorId, String name, String description) {
        return Optional.ofNullable(jdbcTemplate.queryForObject(
                "INSERT INTO class_skills (class_id, name, description, created_by) VALUES (?, ?, ?, ?) RETURNING id",
                Long.class, classId, name.trim(), trimToNull(description), creatorId));
    }

    public Optional<Long> addSystemClassSkill(Long classId, String skillCode) {
        return Optional.empty();
    }

    public boolean classSkillBelongsTo(Long classSkillId, Long classId) {
        Integer count = jdbcTemplate.queryForObject("SELECT COUNT(*) FROM class_skills WHERE id = ? AND class_id = ? AND status = 'ACTIVE'", Integer.class, classSkillId, classId);
        return count != null && count > 0;
    }

    public List<Long> findClassSkillIdsByCodes(Long classId, List<String> codes) {
        if (codes == null || codes.isEmpty()) return List.of();
        return jdbcTemplate.queryForList("SELECT cs.id FROM class_skills cs WHERE cs.class_id = ? AND cs.status = 'ACTIVE' AND lower(trim(cs.name)) IN (" + String.join(",", codes.stream().map(c -> "?").toList()) + ")", Long.class, concat(classId, codes.stream().map(String::toLowerCase).map(String::trim).toList(), List.of()));
    }

    private static Object[] concat(Long classId, List<String> a, List<String> b) {
        Object[] args = new Object[1 + a.size() + b.size()]; args[0] = classId;
        int i = 1; for (String x : a) args[i++] = x; for (String x : b) args[i++] = x; return args;
    }

    // ------------------------------------------------------------------- WRITE

    /** Tạo quiz bản nháp. {@code source} do service quyết định: 'IMPORTED'
     *  (nhập tay/import) hoặc 'AI_DIRECT' (do trợ lý AI sinh) — CHK V5 chỉ cho
     *  phép 2 giá trị này. */
    public Long insertQuiz(Long lessonId, String title, String source, int totalQuestions) {
        return jdbcTemplate.queryForObject(
                """
                INSERT INTO quizzes (lesson_id, title, status, source, total_questions)
                VALUES (?, ?, 'DRAFT', ?, ?)
                RETURNING id
                """,
                Long.class,
                lessonId,
                title,
                source,
                totalQuestions);
    }

    public void insertQuizQuestion(
            Long quizId,
            int questionNumber,
            QuizQuestionRequest question,
            Long skillId) {
        // Mức CEFR là trường tuỳ chọn: gia sư để "Không xác định" thì lưu NULL.
        String cefrLevel = trimToNull(question.getCefrLevel());
        jdbcTemplate.update(
                """
                INSERT INTO quiz_questions (
                    quiz_id, question_number, question_text, option_a, option_b,
                    option_c, option_d, correct_answer, explanation, cefr_level, class_skill_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                quizId,
                questionNumber,
                question.getQuestionText().trim(),
                question.getOptionA().trim(),
                question.getOptionB().trim(),
                question.getOptionC().trim(),
                question.getOptionD().trim(),
                question.getCorrectAnswer().trim().toUpperCase(),
                trimToNull(question.getExplanation()),
                cefrLevel == null ? null : cefrLevel.toUpperCase(),
                skillId);
    }

    public void updateExistingQuizQuestion(Long quizId, int questionNumber, QuizQuestionRequest question, Long skillId) {
        String cefrLevel = trimToNull(question.getCefrLevel());
        jdbcTemplate.update(
                """
                UPDATE quiz_questions
                SET question_text = ?, option_a = ?, option_b = ?, option_c = ?, option_d = ?,
                    correct_answer = ?, explanation = ?, cefr_level = ?, class_skill_id = ?
                WHERE quiz_id = ? AND question_number = ?
                """,
                question.getQuestionText().trim(), question.getOptionA().trim(), question.getOptionB().trim(),
                question.getOptionC().trim(), question.getOptionD().trim(),
                question.getCorrectAnswer().trim().toUpperCase(), trimToNull(question.getExplanation()),
                cefrLevel == null ? null : cefrLevel.toUpperCase(), skillId, quizId, questionNumber);
    }

    /** Xoá toàn bộ câu hỏi của quiz (bước 1 của cập nhật DRAFT: ghi đè danh sách). */
    public void deleteQuizQuestions(Long quizId) {
        jdbcTemplate.update("DELETE FROM quiz_questions WHERE quiz_id = ?", quizId);
    }

    public void updateQuizTitle(Long quizId, String title, int totalQuestions) {
        jdbcTemplate.update(
                """
                UPDATE quizzes
                SET title = ?, total_questions = ?, updated_at = NOW()
                WHERE id = ?
                """,
                title,
                totalQuestions,
                quizId);
    }

    /** DRAFT → ASSIGNED (gọi trong transaction, sau khi lock). */
    public void markQuizAssigned(Long quizId) {
        jdbcTemplate.update(
                "UPDATE quizzes SET status = 'ASSIGNED', updated_at = NOW() WHERE id = ?",
                quizId);
    }

    public void updateAnsweredResults(Long quizId, Long studentId) {
        jdbcTemplate.update(
                """
                UPDATE quiz_answers a
                SET is_correct = a.selected_answer = qq.correct_answer
                FROM quiz_questions qq
                WHERE a.question_id = qq.id AND qq.quiz_id = ? AND a.student_id = ?
                """,
                quizId, studentId);
    }

    public void deleteQuizAnswers(Long quizId, Long studentId) {
        jdbcTemplate.update(
                "DELETE FROM quiz_answers WHERE student_id = ? AND question_id IN "
                        + "(SELECT id FROM quiz_questions WHERE quiz_id = ?)",
                studentId, quizId);
    }

    /** Xoá toàn bộ lượt làm của quiz (cascade xoá quiz_answers kèm theo). */
    public void deleteQuizAttempts(Long quizId, Long studentId) {
        jdbcTemplate.update(
                "DELETE FROM quiz_attempts WHERE quiz_id = ? AND student_id = ?",
                quizId, studentId);
    }

    /**
     * Xoá thẻ ôn tập (snapshot, không có quiz_id) truy nguyên được từ quiz:
     * khớp nội dung ({@code question_text}, {@code cefr_level}) với các câu hiện
     * tại của quiz trong cùng học sinh. Không xoá thẻ của học sinh khác, của
     * quiz khác hay thẻ nội dung đã bị thay đổi không còn khớp.
     *
     * @return số thẻ đã xoá (ghi audit).
     */
    public int deleteQuizReviewCards(Long quizId, Long studentId) {
        return jdbcTemplate.update(
                """
                DELETE FROM review_cards c
                WHERE c.student_id = ?
                  AND EXISTS (
                      SELECT 1 FROM quiz_questions qq
                      WHERE qq.quiz_id = ?
                        AND c.question_text = qq.question_text
                        AND c.cefr_level IS NOT DISTINCT FROM qq.cefr_level
                  )
                """,
                studentId, quizId);
    }

    public void revokeQuiz(Long quizId) {
        jdbcTemplate.update(
                "UPDATE quizzes SET status = 'DRAFT', updated_at = NOW() WHERE id = ?",
                quizId);
    }

    /** Thông báo học sinh khi gia sư giao quiz. */
    public void insertQuizAssignedNotification(
            Long studentId, String quizTitle, Long classId) {
        jdbcTemplate.update(
                """
                INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
                VALUES (?, ?, ?, 'CLASS', ?)
                """,
                studentId,
                "Quiz mới được giao",
                "Quiz " + quizTitle + " đã được giao",
                classId);
    }

    public static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}