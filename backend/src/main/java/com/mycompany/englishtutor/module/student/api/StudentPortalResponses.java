package com.mycompany.englishtutor.module.student.api;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

/** Các response của cổng Học sinh (API_DESIGN §3.6, §3.7). */
public final class StudentPortalResponses {

    private StudentPortalResponses() {}

    /** Một buổi học trong lịch tuần / lịch sử. {@code id} = {@code sessionId} để frontend dùng chung. */
    public record StudentSessionItem(
            Long id,
            Long sessionId,
            Long classId,
            String className,
            String tutorName,
            Integer sessionNumber,
            String title,
            LocalDate date,
            LocalDate sessionDate,
            LocalTime startTime,
            LocalTime endTime,
            String status,
            String teachingMode,
            String meetingUrl,
            String location,
            Boolean hasLog,
            String logKnowledge,
            String logHomework,
            Integer materialCount,
            String note) {}

    public record StudentScheduleResponse(LocalDate weekStart, List<StudentSessionItem> items) {}

    public record StudentTutorItem(
            Long classId,
            String className,
            String classStatus,
            Long tutorId,
            String tutorName,
            LocalDate activeFrom,
            Integer completedSessions,
            List<String> weeklySlots) {}

    /** Một lớp của chính học sinh trong màn "Lớp học của tôi". */
    public record StudentClassSummary(
            Long classId,
            String className,
            String status,
            String teachingMode,
            Long tutorId,
            String tutorName,
            LocalDate activeFrom,
            Integer completedSessions,
            Integer lessonCount,
            Integer quizCount,
            Integer materialCount,
            List<String> weeklySlots) {}

    public record StudentScheduleSlot(
            Integer dayOfWeek,
            LocalTime startTime,
            LocalTime endTime,
            LocalDate validFrom,
            LocalDate validTo) {}

    public record StudentTrialSession(
            LocalDate sessionDate,
            LocalTime startTime,
            LocalTime endTime,
            String teachingMode,
            String meetingUrl,
            String location) {}

    /** Chi tiết lớp dạng chỉ đọc dành cho học sinh sở hữu lớp. */
    public record StudentClassDetail(
            Long classId,
            String className,
            String status,
            String teachingMode,
            BigDecimal pricePerSession,
            LocalDate activeFrom,
            OffsetDateTime createdAt,
            Long tutorId,
            String tutorName,
            String school,
            String grade,
            String learningGoal,
            Integer completedSessions,
            Integer lessonCount,
            Integer quizCount,
            Integer materialCount,
            List<StudentScheduleSlot> schedules,
            StudentTrialSession trialSession) {}

    /** Bài giảng học sinh được phép xem — chỉ lấy trạng thái PUBLISHED. */
    public record StudentLessonItem(
            Long lessonId,
            Integer lessonNumber,
            String title,
            OffsetDateTime createdAt,
            Integer materialCount,
            Integer quizCount) {}

    /** Tài liệu trong workspace lớp, kèm bài giảng chứa tài liệu. */
    public record StudentClassMaterialItem(
            Long materialId,
            Long lessonId,
            String lessonTitle,
            String fileName,
            String fileType,
            Long fileSize,
            String uploadedBy,
            OffsetDateTime createdAt) {}

    /** Trang giới thiệu bài tập: đọc thôi, không tạo lượt làm. */
    public record StudentQuizIntro(
            StudentQuizItem quiz,
            String tutorNote,
            java.util.List<String> skills,
            java.util.List<StudentClassMaterialItem> materials) {}

    public record StudentQuizItem(
            Long id,
            String title,
            String status,
            String latestAttemptStatus,
            Integer totalQuestions,
            Integer answeredCount,
            Long sessionId,
            String sessionTitle,
            String tutorName,
            Long classId,
            String className,
            OffsetDateTime deadline) {}

    /** Một điểm Elo cuối tuần (dùng vẽ biểu đồ nhỏ ở trang tổng quan). */
    public record EloPoint(LocalDate weekStart, Integer elo) {}

    /** Kết quả một bài quiz đã hoàn thành (lần làm đầu), kèm Elo sau bài để vẽ biểu đồ. */
    public record RecentResultItem(
            Long quizId,
            String title,
            String tutorName,
            String lessonTitle,
            Integer correctCount,
            Integer totalQuestions,
            Integer eloChange,
            Integer eloAfter,
            OffsetDateTime completedAt) {}

    /** Một dòng bảng xếp hạng Elo; {@code me} đánh dấu chính học sinh đang đăng nhập. */
    public record EloLeaderboardEntry(Integer rank, String name, Integer elo, boolean me) {}

    /** Bảng xếp hạng Elo toàn hệ thống: top N, hạng của tôi và tổng số học sinh. */
    public record EloLeaderboardResponse(
            List<EloLeaderboardEntry> top, EloLeaderboardEntry me, Integer totalStudents) {}

    /** Tài liệu lớp hiển thị trong chi tiết buổi (V16: tài liệu nằm ở lesson của lớp). */
    public record StudentMaterialItem(
            Long materialId,
            String fileName,
            String fileType,
            Long fileSize,
            String uploadedBy,
            OffsetDateTime createdAt) {}

    /** Câu hỏi gửi cho học sinh: KHÔNG có đáp án đúng và giải thích. */
    public record QuizQuestionForStudent(
            Long id,
            Integer orderNo,
            String content,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            String skillName,
            String cefrLevel) {}

    public record AttemptStateResponse(
            Long quizId,
            Long attemptId,
            String title,
            Integer totalQuestions,
            Integer answeredCount,
            Boolean completed,
            QuizQuestionForStudent nextQuestion) {}

    /** Tóm tắt một lượt làm bài để hiển thị lịch sử (không kèm đáp án từng câu). */
    public record QuizAttemptSummary(
            Long id,
            Long quizId,
            OffsetDateTime startedAt,
            OffsetDateTime completedAt,
            String status,
            Integer correctCount,
            Integer totalQuestions,
            Integer eloChange) {}

    public record AnswerResultResponse(
            Boolean isCorrect,
            String selectedAnswer,
            String correctAnswer,
            String explanation,
            Integer eloBefore,
            Integer eloAfter,
            Integer eloChange,
            Integer answeredCount,
            Integer totalQuestions,
            Boolean completed,
            Boolean inReview) {}

    public record QuizResultResponse(
            Long quizId,
            String title,
            Integer totalQuestions,
            Integer correctCount,
            Integer wrongCount,
            Integer totalEloChange,
            Integer currentElo) {}

    public record TutorAttemptQuestion(
            Long id,
            Integer orderNo,
            String content,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            String skillName,
            String cefrLevel,
            Boolean answered,
            String selectedAnswer,
            Boolean isCorrect,
            String correctAnswer,
            String explanation) {}

    public record TutorAttemptDetail(
            Long quizId,
            Long attemptId,
            String title,
            String status,
            OffsetDateTime startedAt,
            OffsetDateTime completedAt,
            Integer correctCount,
            Integer totalQuestions,
            Integer eloChange,
            List<TutorAttemptQuestion> questions) {}

    public record ReviewItem(
            Long cardId,
            String content,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            String selectedAnswer,
            String correctAnswer,
            String explanation,
            String skillName,
            OffsetDateTime answeredAt) {}

    /** Kết quả một lượt ôn: chấm đúng/sai và lịch ôn lại tính theo SM-2. */
    public record ReviewFeedback(
            Boolean isCorrect,
            String selectedAnswer,
            String correctAnswer,
            String explanation,
            OffsetDateTime nextReview,
            Integer intervalSeconds) {}

    /** Một thẻ đã đến hạn trong phiên ôn tập; đáp án chỉ có sau khi trả lời. */
    public record DueReviewItem(
            Long cardId,
            String content,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            String skillName,
            String cefrLevel,
            OffsetDateTime nextReview,
            Integer reviewCount) {}

    public record ReviewStatsResponse(
            Integer dueCount,
            Integer totalCount,
            Integer reviewedToday,
            OffsetDateTime nextReview) {}

    /** Kết quả thêm thủ công câu hỏi vào danh sách ôn tập; {@code created=false} khi thẻ đã tồn tại. */
    public record AddReviewCardResponse(Long cardId, Boolean created) {}

    /** Bộ thẻ ôn tập (deck) của học sinh; cardCount/dueCount phục vụ quản lý và chọn phiên ôn. */
    public record ReviewDeckResponse(
            Long id,
            String name,
            Boolean isDefault,
            Integer cardCount,
            Integer dueCount) {}

    /** Câu trong chi tiết quiz của học sinh: đáp án đúng và giải thích chỉ có khi đã trả lời câu đó. */
    public record StudentQuizQuestion(
            Long id,
            Integer orderNo,
            String content,
            String optionA,
            String optionB,
            String optionC,
            String optionD,
            String skillName,
            String cefrLevel,
            Boolean answered,
            String selectedAnswer,
            Boolean isCorrect,
            String correctAnswer,
            String explanation) {}

    public record StudentQuizDetailResponse(
            Long quizId,
            String title,
            String status,
            Long sessionId,
            Integer totalQuestions,
            Integer answeredCount,
            List<StudentQuizQuestion> questions) {}

    public record EloInfo(Integer current, Integer lastChange) {}

    public record StudentInfo(Long id, String fullName) {}

    /**
     * Dashboard gộp: mỗi khu vực lỗi độc lập — khu lỗi là {@code null} và có thông báo ở {@code errors[key]},
     * không làm hỏng cả phản hồi.
     */
    public record DashboardResponse(
            StudentInfo student,
            EloInfo elo,
            StudentSessionItem nextSession,
            StudentSessionItem lastSession,
            List<StudentQuizItem> pendingQuizzes,
            Integer unreadNotifications,
            Map<String, String> errors) {}
}
