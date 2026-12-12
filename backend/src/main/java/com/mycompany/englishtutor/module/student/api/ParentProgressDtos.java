package com.mycompany.englishtutor.module.student.api;

import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;

/** Dữ liệu trang "Tiến độ của con": nhật ký dạy học và bài kiểm tra của từng con. */
public final class ParentProgressDtos {
    private ParentProgressDtos() {}

    public record Child(Long id, String fullName, String grade, List<Session> sessions, List<Quiz> quizzes) {}

    /** Một dòng teaching_logs; {@code number} là thứ tự buổi trong lớp. */
    public record Session(Long id, int number, Long classId, String className, String tutorName,
            LocalDate date, LocalTime startTime, LocalTime endTime, String knowledge, String homework) {}

    /** Bài đã giao; điểm lấy theo lần làm đầu tiên, null khi chưa nộp. */
    public record Quiz(Long id, Long classId, String className, String title, OffsetDateTime deadline,
            OffsetDateTime completedAt, Integer correctCount, Integer totalQuestions) {}
}
