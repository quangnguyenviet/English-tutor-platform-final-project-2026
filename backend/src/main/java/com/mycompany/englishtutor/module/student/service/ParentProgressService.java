package com.mycompany.englishtutor.module.student.service;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.messaging.service.MessagingActor;
import com.mycompany.englishtutor.module.student.api.ParentProgressDtos.Child;
import com.mycompany.englishtutor.module.student.api.ParentProgressDtos.Quiz;
import com.mycompany.englishtutor.module.student.api.ParentProgressDtos.Session;

import lombok.RequiredArgsConstructor;

/** Tiến độ học của các con, chỉ trong phạm vi phụ huynh đang đăng nhập. */
@Service
@RequiredArgsConstructor
public class ParentProgressService {
    private final JdbcTemplate jdbcTemplate;
    private final MessagingActor actor;

    @Transactional(readOnly = true)
    public List<Child> listProgress() {
        return jdbcTemplate.query(
                """
                SELECT s.id, u.full_name, s.grade FROM students s JOIN users u ON u.id = s.id
                WHERE s.parent_id = ? ORDER BY s.id
                """,
                (rs, i) -> new Child(rs.getLong("id"), rs.getString("full_name"), rs.getString("grade"),
                        sessions(rs.getLong("id")), quizzes(rs.getLong("id"))),
                actor.requireParent().parentId());
    }

    private List<Session> sessions(Long studentId) {
        return jdbcTemplate.query(
                """
                SELECT t.id, ROW_NUMBER() OVER (PARTITION BY t.class_id ORDER BY t.log_date, t.start_time, t.id) AS number,
                       c.id AS class_id, c.class_name, u.full_name AS tutor_name,
                       t.log_date, t.start_time, t.end_time, t.knowledge, t.homework
                FROM teaching_logs t
                JOIN classes c ON c.id = t.class_id
                JOIN users u ON u.id = c.tutor_id
                WHERE c.student_id = ? AND t.log_date <= CURRENT_DATE
                ORDER BY t.log_date DESC, t.start_time DESC, t.id DESC
                """,
                (rs, i) -> new Session(rs.getLong("id"), rs.getInt("number"), rs.getLong("class_id"),
                        rs.getString("class_name"), rs.getString("tutor_name"),
                        rs.getObject("log_date", LocalDate.class), rs.getObject("start_time", LocalTime.class),
                        rs.getObject("end_time", LocalTime.class), rs.getString("knowledge"), rs.getString("homework")),
                studentId);
    }

    private List<Quiz> quizzes(Long studentId) {
        return jdbcTemplate.query(
                """
                SELECT q.id, c.id AS class_id, c.class_name, q.title, q.deadline,
                       a.completed_at, a.correct_count, a.total_questions
                FROM quizzes q
                JOIN lessons l ON l.id = q.lesson_id
                JOIN classes c ON c.id = l.class_id
                LEFT JOIN quiz_attempts a ON a.id = (SELECT MIN(f.id) FROM quiz_attempts f
                        WHERE f.quiz_id = q.id AND f.student_id = c.student_id AND f.status = 'COMPLETED')
                WHERE c.student_id = ? AND q.status <> 'DRAFT'
                ORDER BY q.id DESC
                """,
                (rs, i) -> new Quiz(rs.getLong("id"), rs.getLong("class_id"), rs.getString("class_name"),
                        rs.getString("title"), rs.getObject("deadline", OffsetDateTime.class),
                        rs.getObject("completed_at", OffsetDateTime.class),
                        rs.getObject("correct_count", Integer.class), rs.getObject("total_questions", Integer.class)),
                studentId);
    }
}
