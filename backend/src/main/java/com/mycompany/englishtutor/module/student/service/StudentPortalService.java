package com.mycompany.englishtutor.module.student.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Supplier;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.classroom.api.response.OccurrenceResponse;
import com.mycompany.englishtutor.module.classroom.service.ClassOccurrenceService;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.AnswerResultResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.AddReviewCardResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.AttemptStateResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.EloLeaderboardResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.EloPoint;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.RecentResultItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.DashboardResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.DueReviewItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.EloInfo;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.QuizAttemptSummary;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.QuizResultResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.ReviewFeedback;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.ReviewDeckResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.ReviewItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.ReviewStatsResponse;
import com.mycompany.englishtutor.module.student.api.AddReviewCardRequest;
import com.mycompany.englishtutor.module.student.api.CreateReviewDeckRequest;
import com.mycompany.englishtutor.module.student.api.RenameReviewDeckRequest;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentInfo;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentClassDetail;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentClassMaterialItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentClassSummary;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentLessonItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentMaterialItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentQuizItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentQuizDetailResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.TutorAttemptDetail;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentScheduleResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentSessionItem;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentTutorItem;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.ClassBrief;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.LogBrief;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.IncomingReschedule;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.QuizAccessRow;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.ReviewCardStateRow;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.ReviewDeckRow;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.StoredAnswerRow;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

/**
 * Nghiệp vụ cổng Học sinh: lịch, buổi học, dashboard, quiz từng câu và Elo
 * (API_DESIGN §3.6, §3.7; FR-17, FR-19 → FR-22).
 */
@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class StudentPortalService {

    StudentPortalRepository repository;
    UserRepository userRepository;
    ClassOccurrenceService occurrenceService;
    EloCalculator eloCalculator;
    SpacedRepetitionScheduler spacedRepetitionScheduler;

    private static final DateTimeFormatter DAY_MONTH = DateTimeFormatter.ofPattern("dd/MM");
    private static final int MAX_REVIEW_DECKS = 50;
    private static final int MAX_DECK_NAME_LENGTH = 60;

    // ---------------------------------------------------------------- LỊCH & BUỔI

    @Transactional(readOnly = true)
    public StudentScheduleResponse getSchedule(LocalDate weekStart) {
        return getSchedule(weekStart, null);
    }

    @Transactional(readOnly = true)
    public StudentScheduleResponse getSchedule(LocalDate weekStart, Long classId) {
        Long studentId = currentUserId();
        if (classId != null) {
            requireOwnedClass(classId, studentId);
        }
        LocalDate monday = (weekStart != null ? weekStart : LocalDate.now()).with(DayOfWeek.MONDAY);
        LocalDate end = monday.plusDays(7);

        // Buổi học thật (đã tạo, gồm cả buổi dạy thử) + các ca lịch cố định gia sư đã đặt nhưng chưa tạo buổi.
        List<StudentSessionItem> items = new ArrayList<>(repository.findSessionsBetween(studentId, monday, end)
                .stream()
                .filter(item -> classId == null || classId.equals(item.classId()))
                .toList());
        for (ClassBrief cls : repository.findOpenClasses(studentId).stream()
                .filter(item -> classId == null || classId.equals(item.id()))
                .toList()) {
            for (OccurrenceResponse occurrence :
                    occurrenceService.listOccurrences(cls.id(), monday).getOccurrences()) {
                StudentSessionItem virtual = toVirtualItem(cls, occurrence, monday, end);
                if (virtual != null) {
                    items.add(virtual);
                }
            }
            for (IncomingReschedule moved : repository.findIncomingReschedules(cls.id(), monday, end)) {
                items.add(virtualItem(cls, moved.newDate(), moved.newStart(), moved.newEnd(),
                        null, null, null,
                        "Dời từ " + moved.originalDate().format(DAY_MONTH)));
            }
        }
        dropLoggedSlots(items);
        items.sort(Comparator.comparing(StudentSessionItem::date).thenComparing(StudentSessionItem::startTime));
        return new StudentScheduleResponse(monday, items);
    }

    /** Ca đã ghi nhật ký chỉ hiện một lần (bản đã hoàn thành): bỏ ô lịch cùng lớp, ngày, giờ, kể cả ca thử và ca dời. */
    private static void dropLoggedSlots(List<StudentSessionItem> items) {
        var logged = items.stream()
                .filter(StudentSessionItem::hasLog)
                .map(StudentPortalService::slotKey)
                .collect(java.util.stream.Collectors.toSet());
        items.removeIf(item -> !item.hasLog() && !"CANCELLED".equals(item.status()) && logged.contains(slotKey(item)));
    }

    private static String slotKey(StudentSessionItem item) {
        return item.classId() + "_" + item.date() + "_" + item.startTime();
    }

    /** Buổi sắp tới gần nhất trong 4 tuần tới, tính cả ca lịch cố định gia sư đã đặt nhưng chưa tạo buổi. */
    private StudentSessionItem findNextScheduledSession() {
        LocalDate today = LocalDate.now();
        java.time.LocalTime now = java.time.LocalTime.now();
        LocalDate monday = today.with(DayOfWeek.MONDAY);
        for (int week = 0; week < 4; week++) {
            var next = getSchedule(monday.plusWeeks(week)).items().stream()
                    .filter(item -> "SCHEDULED".equals(item.status()) || "IN_PROGRESS".equals(item.status()))
                    .filter(item -> item.date().isAfter(today)
                            || (item.date().equals(today) && !item.endTime().isBefore(now)))
                    .findFirst();
            if (next.isPresent()) {
                return next.get();
            }
        }
        return null;
    }

    /**
     * Ô lịch V16 chưa có nhật ký (OCCURRENCE), ca thử (TRIAL) hoặc có ngoại lệ
     * (EXCEPTION) → hiển thị cho học sinh đúng như gia sư đã đặt: ca thường, hủy,
     * dời (sang ngày khác), điều chỉnh. Ô đã có log thật nằm trong danh sách
     * nhật ký (findSessionsBetween) nên bỏ qua ở đây để không trùng.
     */
    private StudentSessionItem toVirtualItem(
            ClassBrief cls, OccurrenceResponse occurrence, LocalDate weekStart, LocalDate weekEnd) {
        String source = occurrence.getSource();
        switch (source) {
            case "OCCURRENCE":
                // Ô đã có log (nhật ký thật) đã nằm trong danh sách buổi học → không thêm duplicate.
                if (occurrence.getLog() != null) {
                    return null;
                }
                return virtualItem(cls, occurrence.getDate(), occurrence.getStartTime(), occurrence.getEndTime(),
                        null, null, null, null);
            case "TRIAL":
                return virtualItem(cls, occurrence.getDate(), occurrence.getStartTime(), occurrence.getEndTime(),
                        occurrence.getTeachingMode(), occurrence.getMeetingUrl(), trialLocation(cls, occurrence),
                        "Buổi dạy thử");
            case "EXCEPTION":
                return exceptionItem(cls, occurrence, weekStart, weekEnd);
            default:
                return null;
        }
    }

    /** Ca thử tại nhà không ghi địa chỉ riêng thì học tại nhà của học sinh. */
    private String trialLocation(ClassBrief cls, OccurrenceResponse occurrence) {
        if (occurrence.getLocation() != null || !"AT_HOME".equals(occurrence.getTeachingMode())) {
            return occurrence.getLocation();
        }
        return repository.findHomeAddress(cls.id()).orElse(null);
    }

    private StudentSessionItem exceptionItem(
            ClassBrief cls, OccurrenceResponse occurrence, LocalDate weekStart, LocalDate weekEnd) {
        var exception = occurrence.getException();
        if (exception == null) {
            return virtualItem(cls, occurrence.getDate(), occurrence.getStartTime(), occurrence.getEndTime(),
                    null, null, null, null);
        }
        return switch (exception.getType()) {
            case "CANCELLED" -> cancelledItem(cls, occurrence, "Buổi học đã hủy");
            case "RESCHEDULED" -> {
                LocalDate newDate = exception.getNewDate();
                if (newDate != null && !newDate.isBefore(weekStart) && newDate.isBefore(weekEnd)) {
                    yield virtualItem(cls, newDate,
                            exception.getNewStartTime() != null ? exception.getNewStartTime() : occurrence.getStartTime(),
                            exception.getNewEndTime() != null ? exception.getNewEndTime() : occurrence.getEndTime(),
                            null, null, null,
                            "Dời từ " + occurrence.getDate().format(DAY_MONTH));
                }
                yield cancelledItem(cls, occurrence,
                        newDate != null ? "Đã dời sang " + newDate.format(DAY_MONTH) : "Đã dời lịch");
            }
            default -> virtualItem(cls, occurrence.getDate(), occurrence.getStartTime(), occurrence.getEndTime(),
                    null, null, null, null);
        };
    }

    private StudentSessionItem cancelledItem(ClassBrief cls, OccurrenceResponse occurrence, String note) {
        return new StudentSessionItem(null, null, cls.id(), cls.className(), cls.tutorName(), null,
                cls.className(), occurrence.getDate(), occurrence.getDate(), occurrence.getStartTime(),
                occurrence.getEndTime(), "CANCELLED", cls.teachingMode(), null, null, false, null, null, 0, note);
    }

    /** Buổi chưa tạo: ngày tương lai là "Đã lên lịch", ngày đã qua không gắn trạng thái để khỏi gây hiểu nhầm. */
    private StudentSessionItem virtualItem(
            ClassBrief cls, LocalDate date, java.time.LocalTime start, java.time.LocalTime end,
            String mode, String meetingUrl, String location, String note) {
        String status = date.isBefore(LocalDate.now()) ? null : "SCHEDULED";
        return new StudentSessionItem(null, null, cls.id(), cls.className(), cls.tutorName(), null,
                cls.className(), date, date, start, end, status,
                mode != null ? mode : cls.teachingMode(), meetingUrl, location, false, null, null, 0, note);
    }

    @Transactional(readOnly = true)
    public List<StudentSessionItem> getSessionHistory(Long classId) {
        return repository.findSessionHistory(currentUserId(), classId);
    }

    @Transactional(readOnly = true)
    public List<StudentTutorItem> getTutors() {
        return repository.findTutors(currentUserId());
    }

    // ----------------------------------------------------------- CLASS WORKSPACE

    @Transactional(readOnly = true)
    public List<StudentClassSummary> getClasses() {
        return repository.findClasses(currentUserId());
    }

    @Transactional(readOnly = true)
    public StudentClassDetail getClassDetail(Long classId) {
        Long studentId = currentUserId();
        return repository.findClassDetail(classId, studentId)
                .orElseThrow(() -> new AppException(ErrorCode.CLASS_NOT_FOUND));
    }

    @Transactional(readOnly = true)
    public List<StudentLessonItem> getClassLessons(Long classId) {
        Long studentId = currentUserId();
        requireOwnedClass(classId, studentId);
        return repository.findPublishedLessons(classId, studentId);
    }

    @Transactional(readOnly = true)
    public List<StudentClassMaterialItem> getClassWorkspaceMaterials(Long classId) {
        Long studentId = currentUserId();
        requireOwnedClass(classId, studentId);
        return repository.findClassWorkspaceMaterials(classId, studentId);
    }

    // ------------------------------------------------------------------- DASHBOARD

    /** Mỗi khu vực chạy độc lập: lỗi một khu → {@code null} + {@code errors[key]}, khu khác vẫn trả bình thường. */
    @Transactional(readOnly = true)
    public DashboardResponse getDashboard() {
        Long studentId = currentUserId();
        Map<String, String> errors = new LinkedHashMap<>();

        StudentInfo student = area(errors, "student", () -> new StudentInfo(
                studentId, repository.findFullName(studentId).orElse(null)));
        EloInfo elo = area(errors, "elo", () -> new EloInfo(repository.findElo(studentId), repository.lastEloChange(studentId)));
        StudentSessionItem next = area(errors, "nextSession", this::findNextScheduledSession);
        StudentSessionItem last =
                area(errors, "lastSession", () -> repository.findLastCompletedSession(studentId).orElse(null));
        List<StudentQuizItem> pending =
                area(errors, "pendingQuizzes", () -> repository.findQuizzes(studentId, "ASSIGNED", null).stream()
                        // Bài đã nộp (lượt gần nhất COMPLETED) không còn là "cần làm".
                        .filter(quiz -> !"COMPLETED".equals(quiz.latestAttemptStatus()))
                        .toList());
        Integer unread = area(errors, "unreadNotifications", () -> repository.countUnreadNotifications(studentId));

        return new DashboardResponse(student, elo, next, last, pending, unread, errors);
    }

    /** Elo cuối mỗi tuần trong N tuần gần nhất (1–12, mặc định 6) cho biểu đồ nhỏ. */
    @Transactional(readOnly = true)
    public List<EloPoint> getEloHistory(Integer weeks) {
        int n = weeks == null ? 6 : Math.max(1, Math.min(weeks, 12));
        return repository.findEloHistory(currentUserId(), n);
    }

    /** Các bài quiz hoàn thành gần nhất (1–20, mặc định 8) kèm điểm và Elo. */
    @Transactional(readOnly = true)
    public List<RecentResultItem> getRecentResults(Integer limit) {
        int n = limit == null ? 8 : Math.max(1, Math.min(limit, 20));
        return repository.findRecentResults(currentUserId(), n);
    }

    /** Bảng xếp hạng Elo toàn bộ học sinh: top 5 kèm hạng của người đang đăng nhập. */
    @Transactional(readOnly = true)
    public EloLeaderboardResponse getEloLeaderboard() {
        Long studentId = currentUserId();
        return new EloLeaderboardResponse(
                repository.findEloTop(studentId, 5), repository.findEloRank(studentId), repository.countStudents());
    }

    private <T> T area(Map<String, String> errors, String key, Supplier<T> loader) {
        try {
            return loader.get();
        } catch (RuntimeException ex) {
            log.warn("Dashboard học sinh: khu vực {} lỗi", key, ex);
            errors.put(key, "Không tải được khu vực này");
            return null;
        }
    }

    // ------------------------------------------------- MATERIALS THEO BUỔI (V16)

    /**
     * Tài liệu lớp khi học sinh mở chi tiết buổi (log). Guard: log phải tồn tại
     * và lớp của log phải thuộc chính học sinh đăng nhập.
     */
    @Transactional(readOnly = true)
    public List<StudentMaterialItem> getClassMaterials(Long logId) {
        Long studentId = currentUserId();
        LogBrief log =
                repository
                        .findTeachingLogById(logId)
                        .orElseThrow(() -> new AppException(ErrorCode.SESSION_NOT_FOUND));
        Long classStudentId = repository.findClassStudentId(log.classId());
        if (classStudentId == null || !classStudentId.equals(studentId)) {
            throw new AppException(ErrorCode.SESSION_NOT_OWNED);
        }
        return repository.findClassMaterials(log.classId(), studentId);
    }

    // ----------------------------------------------------------------------- QUIZ

    @Transactional(readOnly = true)
    public List<StudentQuizItem> getQuizzes(String status, Long sessionId) {
        return getQuizzes(status, sessionId, null);
    }

    @Transactional(readOnly = true)
    public List<StudentQuizItem> getQuizzes(String status, Long sessionId, Long classId) {
        Long studentId = currentUserId();
        if (classId != null) {
            requireOwnedClass(classId, studentId);
        }
        String normalized = (status == null || status.isBlank()) ? null : status.trim().toUpperCase();
        return repository.findQuizzes(studentId, normalized, sessionId, classId);
    }

    /** Chi tiết quiz cho học sinh sở hữu: đáp án đúng và giải thích chỉ có ở câu đã trả lời (lượt mới nhất). */
    @Transactional(readOnly = true)
    public StudentQuizDetailResponse getQuizDetail(Long quizId) {
        Long studentId = currentUserId();
        QuizAccessRow quiz = requireOwnedQuiz(quizId, studentId);
        Long attemptId = repository.findLatestAttemptId(quizId, studentId).orElse(null);
        var questions = repository.findQuestionsForStudent(quizId, attemptId);
        int answered = (int) questions.stream().filter(q -> Boolean.TRUE.equals(q.answered())).count();
        return new StudentQuizDetailResponse(
                quizId, quiz.title(), quiz.status(), quiz.sessionId(), questions.size(), answered,
                questions);
    }

    /**
     * Bắt đầu hoặc làm tiếp một lượt: có active thì resume; chưa có hoặc đã COMPLETED
     * thì tạo lượt mới (retake), giữ nguyên lịch sử các lượt trước. {@code attemptId}
     * trong phản hồi để các thao tác sau (answer/detail) gắn đúng lượt.
     */
    @Transactional
    public AttemptStateResponse startAttempt(Long quizId) {
        Long studentId = currentUserId();
        QuizAccessRow quiz = requireOwnedQuiz(quizId, studentId);
        int total = repository.countQuestions(quizId);

        var active = repository.findActiveAttemptId(quizId, studentId);
        if (active.isPresent()) {
            return buildAttemptState(quiz, total, active.get());
        }

        if ("ASSIGNED".equals(quiz.status())) {
            // Quiz luôn giữ ASSIGNED; tiến độ thuộc về attempt ACTIVE/COMPLETED.
            return buildAttemptState(quiz, total, repository.createAttempt(quizId, studentId, total));
        }
        throw new AppException(ErrorCode.QUIZ_NOT_AVAILABLE);
    }

    /** State của một attempt (active vừa resume hoặc vừa tạo): câu kế tiếp hoặc đã xong. */
    private AttemptStateResponse buildAttemptState(QuizAccessRow quiz, int total, Long attemptId) {
        int answered = repository.countAttemptAnswers(attemptId);
        var next = repository.findNextQuestion(quiz.quizId(), attemptId);
        if (next.isEmpty()) {
            // Đã trả lời đủ nhưng vẫn chờ học sinh bấm “Nộp bài”.
            return new AttemptStateResponse(quiz.quizId(), attemptId, quiz.title(), total, answered, false, null);
        }
        return new AttemptStateResponse(quiz.quizId(), attemptId, quiz.title(), total, answered, false, next.get());
    }

    /** Chốt lượt ACTIVE khi học sinh chủ động bấm “Nộp bài”. */
    @Transactional
    public AttemptStateResponse submitAttempt(Long quizId) {
        Long studentId = currentUserId();
        QuizAccessRow quiz = requireOwnedQuiz(quizId, studentId);
        Long attemptId = repository.findActiveAttemptId(quizId, studentId)
                .orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_AVAILABLE));
        int total = repository.countQuestions(quizId);
        int[] summary = repository.summarizeAttempt(attemptId);
        repository.completeAttempt(attemptId, summary[0], total, summary[1]);
        return new AttemptStateResponse(quizId, attemptId, quiz.title(), total, summary[2], true, null);
    }

    /** Chấm ngay trong lượt ACTIVE; gọi lại cùng câu trong cùng lượt vẫn idempotent. */
    @Transactional
    public AnswerResultResponse answer(Long quizId, Long questionId, String selectedAnswer) {
        Long studentId = currentUserId();
        String selected = selectedAnswer == null ? "" : selectedAnswer.trim().toUpperCase();
        if (!selected.matches("[A-D]")) {
            throw new AppException(ErrorCode.QUIZ_ANSWER_INVALID);
        }

        QuizAccessRow quiz = requireOwnedQuiz(quizId, studentId);
        Long attemptId = repository.findActiveAttemptId(quizId, studentId)
                .orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_AVAILABLE));
        var question = repository.findQuestion(quizId, questionId)
                .orElseThrow(() -> new AppException(ErrorCode.QUESTION_NOT_FOUND));
        int total = repository.countQuestions(quizId);

        var stored = repository.findStoredAnswer(attemptId, questionId);
        if (stored.isPresent()) {
            int[] summary = repository.summarizeAttempt(attemptId);
            return replay(stored.get(), question.correctAnswer(), question.explanation(), summary[2], total, studentId, questionId);
        }
        boolean correct = selected.equals(question.correctAnswer());
        // Elo chỉ tính cho lần làm đầu tiên; làm lại là luyện tập, không đổi Elo.
        boolean countsForElo = repository.isFirstAttempt(attemptId);
        EloCalculator.Result elo = null;
        if (countsForElo) {
            elo = eloCalculator.apply(repository.lockElo(studentId), question.cefrLevel(), correct);
        }

        int inserted = repository.insertAnswer(
                attemptId, studentId, questionId, selected, correct,
                elo == null ? null : elo.before(), elo == null ? null : elo.after(), elo == null ? null : elo.change());
        if (inserted == 0) {
            var again = repository.findStoredAnswer(attemptId, questionId).orElseThrow();
            int[] summary = repository.summarizeAttempt(attemptId);
            return replay(again, question.correctAnswer(), question.explanation(), summary[2], total, studentId, questionId);
        }
        if (elo != null) {
            repository.updateElo(studentId, elo.after());
        }
        // Câu sai luôn được thêm vào danh sách ôn tập; câu đúng chỉ thêm khi học sinh tự chọn.
        if (!correct) {
            Long defaultDeckId = repository.findDefaultDeckId(studentId)
                    .orElseThrow(() -> new AppException(ErrorCode.REVIEW_DECK_NOT_FOUND));
            Long newCardId = repository.insertReviewCardSnapshot(studentId, questionId, defaultDeckId);
            if (newCardId == null) {
                // Câu đã có thẻ mà sai lại: tính như quên, ôn lại từ đầu.
                repository.lockReviewCardForQuestion(studentId, questionId).ifPresent(card -> {
                    OffsetDateTime now = OffsetDateTime.now();
                    var lapse = spacedRepetitionScheduler.lapse(toSm2State(card), now);
                    repository.updateReviewCardSm2(card.cardId(), now, lapse.easinessFactor(),
                            lapse.repetitions(), true, lapse.nextReview(), lapse.intervalSeconds());
                });
            }
        }

        int[] summary = repository.summarizeAttempt(attemptId);
        boolean completed = false;
        boolean inReview = repository.existsReviewCardForQuestion(studentId, questionId);
        return new AnswerResultResponse(
                correct, selected, question.correctAnswer(), question.explanation(),
                elo == null ? null : elo.before(), elo == null ? null : elo.after(), elo == null ? null : elo.change(),
                summary[2], total, completed, inReview);
    }

    @Transactional(readOnly = true)
    public com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentQuizIntro getQuizIntro(
            Long quizId) {
        Long studentId = currentUserId();
        // findQuizzes chỉ trả bài đã giao của chính học sinh nên cũng là bước kiểm tra quyền.
        var quiz = repository.findQuizzes(studentId, null, null, null).stream()
                .filter(item -> item.id().equals(quizId))
                .findFirst()
                .orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_AVAILABLE));
        var materials = repository.findClassWorkspaceMaterials(quiz.classId(), studentId).stream()
                .filter(material -> material.lessonId().equals(quiz.sessionId()))
                .toList();
        return new com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentQuizIntro(
                quiz, repository.findQuizTutorNote(quizId).orElse(null), repository.findQuizSkillNames(quizId), materials);
    }

    @Transactional(readOnly = true)
    public List<QuizAttemptSummary> getAttempts(Long quizId) {
        Long studentId = currentUserId();
        requireOwnedQuiz(quizId, studentId);
        return repository.findAttempts(quizId, studentId);
    }

    @Transactional(readOnly = true)
    public List<QuizAttemptSummary> getTutorAttempts(Long quizId) {
        Long tutorId = currentUserId();
        QuizAccessRow quiz = repository.findQuizAccess(quizId)
                .orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_FOUND));
        if (!tutorId.equals(quiz.tutorId()) || "DRAFT".equals(quiz.status())) {
            throw new AppException(ErrorCode.QUIZ_NOT_OWNED);
        }
        return repository.findAttempts(quizId, quiz.studentId());
    }

    @Transactional(readOnly = true)
    public TutorAttemptDetail getTutorAttemptDetail(Long quizId, Long attemptId) {
        Long tutorId = currentUserId();
        QuizAccessRow quiz = repository.findQuizAccess(quizId)
                .orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_FOUND));
        if (!tutorId.equals(quiz.tutorId()) || "DRAFT".equals(quiz.status())) {
            throw new AppException(ErrorCode.QUIZ_NOT_OWNED);
        }
        QuizAttemptSummary attempt = repository.findAttempt(quizId, attemptId, quiz.studentId())
                .orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_OWNED));
        return new TutorAttemptDetail(
                quizId, attempt.id(), quiz.title(), attempt.status(), attempt.startedAt(), attempt.completedAt(),
                attempt.correctCount(), attempt.totalQuestions(), attempt.eloChange(),
                repository.findQuestionsForTutor(quizId, attemptId));
    }

    /** Tổng kết của lượt mới nhất: học sinh làm bài hoặc gia sư sở hữu lớp. */
    @Transactional(readOnly = true)
    public QuizResultResponse getResult(Long quizId) {
        Long userId = currentUserId();
        QuizAccessRow quiz = repository.findQuizAccess(quizId)
                .orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_FOUND));
        if (!userId.equals(quiz.studentId()) && !userId.equals(quiz.tutorId())) {
            throw new AppException(ErrorCode.QUIZ_NOT_OWNED);
        }
        int total = repository.countQuestions(quizId);
        Long attemptId = repository.findLatestAttemptId(quizId, quiz.studentId()).orElse(null);
        int[] summary = attemptId == null ? new int[] {0, 0, 0} : repository.summarizeAttempt(attemptId);
        return new QuizResultResponse(
                quizId, quiz.title(), total, summary[0], Math.max(0, summary[2] - summary[0]), summary[1],
                repository.findElo(quiz.studentId()));
    }

    /** {@code deckId} null = xem tất cả deck. */
    @Transactional(readOnly = true)
    public List<ReviewItem> getReviewList(Long deckId) {
        return repository.findReviewList(currentUserId(), ownedDeckIdOrNull(deckId));
    }

    @Transactional(readOnly = true)
    public List<DueReviewItem> getDueReviews(Integer requestedLimit) {
        int limit = requestedLimit == null ? 20 : Math.max(1, Math.min(requestedLimit, 50));
        return repository.findDueReviews(currentUserId(), limit);
    }

    @Transactional(readOnly = true)
    public ReviewStatsResponse getReviewStats() {
        return repository.findReviewStats(currentUserId());
    }

    /** Chỉ guard ownership khi học sinh thực sự lọc theo deck. */
    private Long ownedDeckIdOrNull(Long deckId) {
        if (deckId == null) {
            return null;
        }
        requireOwnedDeck(currentUserId(), deckId);
        return deckId;
    }

    // ------------------------------------------------------------- DECKS ÔN TẬP

    /** Danh sách bộ thẻ ôn tập: deck mặc định trước, kèm số thẻ và số câu đến hạn. */
    @Transactional(readOnly = true)
    public List<ReviewDeckResponse> getReviewDecks() {
        return repository.findReviewDecks(currentUserId()).stream()
                .map(this::toDeckResponse)
                .toList();
    }

    /** Tạo bộ thẻ mới (tên 1–60 ký tự, không trùng trong học sinh, tối đa 50 bộ). */
    @Transactional
    public ReviewDeckResponse createReviewDeck(CreateReviewDeckRequest request) {
        Long studentId = currentUserId();
        validateDeckName(request.name());
        if (repository.countReviewDecks(studentId) >= MAX_REVIEW_DECKS) {
            throw new AppException(ErrorCode.REVIEW_DECK_LIMIT_REACHED);
        }
        if (repository.reviewDeckNameTaken(studentId, request.name())) {
            throw new AppException(ErrorCode.REVIEW_DECK_NAME_TAKEN);
        }
        Long deckId =
                repository.insertReviewDeck(studentId, request.name())
                        .orElseThrow(() -> new AppException(ErrorCode.REVIEW_DECK_NAME_TAKEN));
        return toDeckResponse(requireOwnedDeck(studentId, deckId));
    }

    /** Đổi tên bộ thẻ (kể cả deck mặc định); không được trùng tên bộ thẻ khác. */
    @Transactional
    public ReviewDeckResponse renameReviewDeck(Long deckId, RenameReviewDeckRequest request) {
        Long studentId = currentUserId();
        validateDeckName(request.name());
        ReviewDeckRow deck = requireOwnedDeck(studentId, deckId);
        if (!deck.name().equals(request.name().trim())
                && repository.reviewDeckNameTaken(studentId, request.name())) {
            throw new AppException(ErrorCode.REVIEW_DECK_NAME_TAKEN);
        }
        if (!deck.name().equals(request.name().trim())) {
            repository.updateReviewDeckName(studentId, deckId, request.name());
        }
        return toDeckResponse(requireOwnedDeck(studentId, deckId));
    }

    /** Xóa bộ thẻ thường (cascades xóa thẻ + lịch sử ôn); deck mặc định không xóa được. */
    @Transactional
    public void deleteReviewDeck(Long deckId) {
        Long studentId = currentUserId();
        requireOwnedDeck(studentId, deckId);
        int deleted = repository.deleteReviewDeck(studentId, deckId);
        if (deleted == 0) {
            throw new AppException(ErrorCode.REVIEW_DECK_DELETE_FORBIDDEN);
        }
    }

    private void validateDeckName(String name) {
        String trimmed = name == null ? "" : name.trim();
        if (trimmed.isEmpty() || trimmed.length() > MAX_DECK_NAME_LENGTH) {
            throw new AppException(ErrorCode.REVIEW_DECK_NAME_INVALID);
        }
    }

    /** Guard quyền sở hữu; trả về deck (kèm số liệu) hoặc ném {@code REVIEW_DECK_NOT_FOUND}. */
    private ReviewDeckRow requireOwnedDeck(Long studentId, Long deckId) {
        return repository.findReviewDeck(studentId, deckId)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_DECK_NOT_FOUND));
    }

    private ReviewDeckResponse toDeckResponse(ReviewDeckRow deck) {
        return new ReviewDeckResponse(
                deck.id(), deck.name(), deck.isDefault(), deck.cardCount(), deck.dueCount());
    }

    /**
     * Thêm thủ công một câu đã trả lời vào danh sách ôn (đặc biệt câu đúng vì
     * đoán). Thẻ đã tồn tại (do sai trước đó) thì không đụng lại lịch ôn.
     */
    @Transactional
    public AddReviewCardResponse addReviewCard(AddReviewCardRequest request) {
        Long studentId = currentUserId();
        requireOwnedQuiz(request.quizId(), studentId);
        repository.findQuestion(request.quizId(), request.questionId())
                .orElseThrow(() -> new AppException(ErrorCode.QUESTION_NOT_FOUND));
        Long attemptId = repository.findLatestAttemptId(request.quizId(), studentId)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_CARD_ANSWER_REQUIRED));
        repository.findStoredAnswer(attemptId, request.questionId())
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_CARD_ANSWER_REQUIRED));

        // deckId trống = deck mặc định; có deckId thì phải là deck của chính học sinh.
        Long deckId = request.deckId() == null
                ? repository.findDefaultDeckId(studentId)
                        .orElseThrow(() -> new AppException(ErrorCode.REVIEW_DECK_NOT_FOUND))
                : requireOwnedDeck(studentId, request.deckId()).id();

        if (repository.existsReviewCardInDeck(studentId, request.questionId(), deckId)) {
            return new AddReviewCardResponse(null, false);
        }
        Long cardId = repository.insertReviewCardSnapshot(studentId, request.questionId(), deckId);
        return new AddReviewCardResponse(cardId, true);
    }

    /** Bỏ lưu một câu khỏi danh sách ôn (câu sai hay câu đúng đều được); không có thẻ thì bỏ qua. */
    @Transactional
    public void removeReviewCard(Long quizId, Long questionId) {
        Long studentId = currentUserId();
        requireOwnedQuiz(quizId, studentId);
        repository.findQuestion(quizId, questionId)
                .orElseThrow(() -> new AppException(ErrorCode.QUESTION_NOT_FOUND));
        repository.deleteReviewCardsForQuestion(studentId, questionId);
    }

    /**
     * Trả lời một thẻ đến hạn: chấm đúng/sai, suy ra điểm chất lượng q từ thời gian trả lời
     * rồi lên lịch kế tiếp theo SM-2 ngay trong một lần gọi. Không tác động kết quả quiz hoặc Elo.
     */
    @Transactional
    public ReviewFeedback answerReview(Long cardId, String selectedAnswer, Integer responseMs) {
        Long studentId = currentUserId();
        String selected = selectedAnswer == null ? "" : selectedAnswer.trim().toUpperCase();
        if (!selected.matches("[A-D]")) {
            throw new AppException(ErrorCode.QUIZ_ANSWER_INVALID);
        }
        Integer elapsedMs = responseMs == null ? null : Math.max(0, Math.min(responseMs, 120_000));

        ReviewCardStateRow card = repository.lockReviewCard(studentId, cardId)
                .orElseThrow(() -> new AppException(ErrorCode.REVIEW_NOT_AVAILABLE));
        OffsetDateTime now = OffsetDateTime.now();
        if (card.nextReview() == null || card.nextReview().isAfter(now)) {
            throw new AppException(ErrorCode.REVIEW_NOT_DUE);
        }

        boolean correct = selected.equals(card.correctAnswer());
        int quality = spacedRepetitionScheduler.quality(correct, elapsedMs);
        var schedule = spacedRepetitionScheduler.schedule(toSm2State(card), quality, now);
        repository.insertReviewLog(card.cardId(), studentId, selected, correct, quality, elapsedMs,
                now, schedule.nextReview(), schedule.intervalSeconds());
        repository.updateReviewCardSm2(card.cardId(), now, schedule.easinessFactor(), schedule.repetitions(),
                schedule.lapsed(), schedule.nextReview(), schedule.intervalSeconds());
        return new ReviewFeedback(
                correct, selected, card.correctAnswer(), card.explanation(),
                schedule.nextReview(), schedule.intervalSeconds());
    }

    private static SpacedRepetitionScheduler.State toSm2State(ReviewCardStateRow card) {
        return new SpacedRepetitionScheduler.State(card.easinessFactor(), card.repetitions(), card.intervalSeconds());
    }

    // --------------------------------------------------------------------- HELPERS

    private void requireOwnedClass(Long classId, Long studentId) {
        if (repository.findClassDetail(classId, studentId).isEmpty()) {
            throw new AppException(ErrorCode.CLASS_NOT_FOUND);
        }
    }

    private QuizAccessRow requireOwnedQuiz(Long quizId, Long studentId) {
        QuizAccessRow quiz =
                repository.findQuizAccess(quizId).orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_AVAILABLE));
        if (!studentId.equals(quiz.studentId()) || "DRAFT".equals(quiz.status())) {
            throw new AppException(ErrorCode.QUIZ_NOT_AVAILABLE);
        }
        return quiz;
    }

    private AnswerResultResponse replay(
            StoredAnswerRow stored, String correctAnswer, String explanation, int answered, int total,
            Long studentId, Long questionId) {
        boolean inReview = repository.existsReviewCardForQuestion(studentId, questionId);
        return new AnswerResultResponse(
                stored.correct(), stored.selectedAnswer(), correctAnswer, explanation,
                stored.eloBefore(), stored.eloAfter(), stored.eloChange(), answered, total,
                total > 0 && answered >= total, inReview);
    }

    private Long currentUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return userRepository
                .findByUsername(authentication.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED))
                .getId();
    }
}
