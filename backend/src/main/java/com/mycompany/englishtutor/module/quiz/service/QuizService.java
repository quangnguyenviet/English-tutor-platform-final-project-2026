package com.mycompany.englishtutor.module.quiz.service;

import java.util.List;
import java.util.Map;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.quiz.api.request.CreateQuizRequest;
import com.mycompany.englishtutor.module.quiz.api.request.QuizQuestionRequest;
import com.mycompany.englishtutor.module.quiz.api.request.UpdateQuizRequest;
import com.mycompany.englishtutor.module.quiz.api.response.QuizDetailResponse;
import com.mycompany.englishtutor.module.quiz.api.response.QuizListItemResponse;
import com.mycompany.englishtutor.module.quiz.api.response.QuizQuestionResponse;
import com.mycompany.englishtutor.module.quiz.api.response.SkillOptionResponse;
import com.mycompany.englishtutor.module.quiz.repository.QuizRepository;
import com.mycompany.englishtutor.module.quiz.repository.QuizRepository.QuizOwnershipRow;
import com.mycompany.englishtutor.module.quiz.repository.QuizRepository.QuizQuestionRow;
import com.mycompany.englishtutor.module.quiz.repository.QuizRepository.QuizRow;
import com.mycompany.englishtutor.module.quiz.repository.QuizRepository.LessonOwnershipRow;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import jakarta.servlet.http.HttpServletRequest;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

/**
 * Nghiệp vụ quiz cho gia sư — lát cắt nhập THỦ CÔNG (API_DESIGN §3.7, FR-13):
 * tạo bản nháp, sửa, giao bài (thông báo học sinh), xem chi tiết,
 * đọc catalog kỹ năng.
 *
 * <p>V16: quiz gắn bài giảng (quizzes.lesson_id), không gắn buổi học. Sở hữu
 * suy qua {@code quizzes → lessons → classes.tutor_id}.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class QuizService {

    /**
     * Giá trị {@code source} mặc định khi quiz không do trợ lý AI sinh (CHK V5 chỉ có
     * 2 giá trị: IMPORTED và AI_DIRECT). {@code createQuizForSession} dùng giá trị này khi
     * request không truyền {@code source} (hành vi nhập tay/import cũ).
     */
    private static final String SOURCE_MANUAL = "IMPORTED";

    /** Trạng thái cho phép sửa / giao (DRAFT). */
    private static final String STATUS_DRAFT = "DRAFT";

    QuizRepository quizRepository;
    UserRepository userRepository;
    AuditLogService auditLogService;

    // ============================================================= CREATE (DRAFT)

    /**
     * Tạo quiz bản nháp cho bài giảng. Kiểm tra quyền (gia sư sở hữu bài giảng) →
     * validate toàn bộ câu hỏi (để lỗi về đúng từng câu, không tạo quiz dở dang
     * — AC: "Import thất bại không tạo quiz dở dang") → insert quiz + câu hỏi
     * trong 1 transaction.
     */
    @Transactional
    public QuizDetailResponse createQuizForLesson(
            Long lessonId, CreateQuizRequest request, HttpServletRequest httpRequest) {
        LessonOwnershipRow lesson =
                quizRepository
                        .findLessonOwnership(lessonId)
                        .orElseThrow(() -> new AppException(ErrorCode.SESSION_NOT_FOUND));
        requireOwnedLesson(lesson);

        List<Long> skillIds = resolveSkillIds(request.getQuestions(), lesson.classId());

        // Nguồn tạo: FE truyền "AI_DIRECT" (gộp câu do trợ lý AI đề xuất) hoặc "IMPORTED"
        // (nhập tay). Mặc định IMPORTED giữ hành vi cũ khi FE không truyền.
        String source =
                request.getSource() == null || request.getSource().isBlank()
                        ? SOURCE_MANUAL
                        : request.getSource().trim().toUpperCase(java.util.Locale.ROOT);

        Long quizId =
                quizRepository.insertQuiz(
                        lessonId, request.getTitle().trim(), source, request.getQuestions().size());

        for (int i = 0; i < request.getQuestions().size(); i++) {
            quizRepository.insertQuizQuestion(quizId, i + 1, request.getQuestions().get(i), skillIds.get(i));
        }

        auditLogService.log(
                getCurrentUserId(),
                "CREATE_QUIZ",
                "QUIZ",
                quizId,
                Map.of("lessonId", lessonId, "title", request.getTitle().trim(), "totalQuestions", request.getQuestions().size()),
                httpRequest);

        return findDetail(quizId);
    }

    // ============================================================= READ

    @Transactional(readOnly = true)
    public List<QuizListItemResponse> listLessonQuizzes(Long lessonId, HttpServletRequest httpRequest) {
        LessonOwnershipRow lesson =
                quizRepository
                        .findLessonOwnership(lessonId)
                        .orElseThrow(() -> new AppException(ErrorCode.SESSION_NOT_FOUND));
        requireOwnedLesson(lesson);

        return quizRepository.findLessonQuizzes(lessonId).stream()
                .map(this::toListItem)
                .toList();
    }

    @Transactional(readOnly = true)
    public QuizDetailResponse getQuizDetail(Long quizId, HttpServletRequest httpRequest) {
        QuizRow quiz =
                quizRepository
                        .findQuiz(quizId)
                        .orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_FOUND));
        LessonOwnershipRow lesson =
                quizRepository
                        .findLessonOwnership(quiz.lessonId())
                        .orElseThrow(() -> new AppException(ErrorCode.SESSION_NOT_FOUND));
        requireOwnedLesson(lesson);
        return findDetail(quizId);
    }

    @Transactional(readOnly = true)
    public List<SkillOptionResponse> listSkills() {
        return quizRepository.findSkills().stream()
                .map(s -> SkillOptionResponse.builder().skillCode(s.skillCode()).skillName(s.skillName()).category(s.category()).build())
                .toList();
    }

    @Transactional(readOnly = true)
    public List<com.mycompany.englishtutor.module.quiz.api.response.ClassSkillResponse> listClassSkills(Long classId) {
        requireOwnedClass(classId);
        return quizRepository.findClassSkills(classId).stream()
                .map(s -> com.mycompany.englishtutor.module.quiz.api.response.ClassSkillResponse.builder()
                        .classSkillId(s.classSkillId()).name(s.name()).description(s.description())
                        .status(s.status()).build()).toList();
    }

    @Transactional
    public com.mycompany.englishtutor.module.quiz.api.response.ClassSkillResponse createClassSkill(Long classId, com.mycompany.englishtutor.module.quiz.api.request.CreateClassSkillRequest request) {
        requireOwnedClass(classId);
        Long id = quizRepository.insertCustomClassSkill(classId, getCurrentUserId(), request.getName(), request.getDescription())
                .orElseThrow(() -> new AppException(ErrorCode.SKILL_CODE_NOT_FOUND, "Không thể tạo skill riêng cho lớp"));
        return listClassSkills(classId).stream().filter(s -> s.getClassSkillId().equals(id)).findFirst().orElseThrow();
    }

    @Transactional
    public com.mycompany.englishtutor.module.quiz.api.response.ClassSkillResponse addSystemClassSkill(Long classId, com.mycompany.englishtutor.module.quiz.api.request.AddSystemSkillRequest request) {
        requireOwnedClass(classId);
        Long id = quizRepository.addSystemClassSkill(classId, request.getSkillCode().trim())
                .orElseThrow(() -> new AppException(ErrorCode.SKILL_CODE_NOT_FOUND));
        return listClassSkills(classId).stream().filter(s -> s.getClassSkillId().equals(id)).findFirst().orElseThrow();
    }

    private void requireOwnedClass(Long classId) {
        if (!quizRepository.classOwnedBy(classId, getCurrentUserId())) throw new AppException(ErrorCode.CLASS_NOT_OWNED);
    }

    // ============================================================= UPDATE (DRAFT)

    @Transactional
    public QuizDetailResponse updateQuiz(
            Long quizId, UpdateQuizRequest request, HttpServletRequest httpRequest) {
        QuizOwnershipRow quiz =
                quizRepository
                        .lockQuiz(quizId)
                        .orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_FOUND));
        requireOwnedQuiz(quiz);
        List<Long> skillIds = resolveSkillIds(request.getQuestions(), quiz.classId());

        if (!STATUS_DRAFT.equals(quiz.status())) {
            if (!"ASSIGNED".equals(quiz.status())
                    || !Integer.valueOf(request.getQuestions().size()).equals(quiz.totalQuestions())) {
                throw new AppException(ErrorCode.QUIZ_INVALID_STATE);
            }
            List<QuizQuestionRow> currentQuestions = quizRepository.findQuizQuestions(quizId);
            if (currentQuestions.size() != request.getQuestions().size()) {
                throw new AppException(ErrorCode.QUIZ_INVALID_STATE);
            }
            for (int i = 0; i < request.getQuestions().size(); i++) {
                QuizQuestionRequest question = request.getQuestions().get(i);
                QuizQuestionRow current = currentQuestions.get(i);
                if (question.getQuestionId() == null || !question.getQuestionId().equals(current.questionId())) {
                    throw new AppException(ErrorCode.QUIZ_INVALID_STATE);
                }
                quizRepository.updateExistingQuizQuestion(quizId, i + 1, question, skillIds.get(i));
            }
            quizRepository.updateQuizTitle(quizId, request.getTitle().trim(), request.getQuestions().size());
            quizRepository.updateAnsweredResults(quizId, quiz.studentId());
            auditLogService.log(getCurrentUserId(), "UPDATE_ASSIGNED_QUIZ", "QUIZ", quizId,
                    Map.of("lessonId", quiz.lessonId(), "totalQuestions", request.getQuestions().size(), "status", quiz.status()), httpRequest);
            return findDetail(quizId);
        }

        List<Long> draftSkillIds = skillIds;

        quizRepository.deleteQuizQuestions(quizId);
        quizRepository.updateQuizTitle(quizId, request.getTitle().trim(), request.getQuestions().size());

        for (int i = 0; i < request.getQuestions().size(); i++) {
            quizRepository.insertQuizQuestion(quizId, i + 1, request.getQuestions().get(i), draftSkillIds.get(i));
        }

        auditLogService.log(
                getCurrentUserId(),
                "UPDATE_QUIZ",
                "QUIZ",
                quizId,
                Map.of("lessonId", quiz.lessonId(), "totalQuestions", request.getQuestions().size()),
                httpRequest);

        return findDetail(quizId);
    }

    // ============================================================= LIFECYCLE

    @Transactional
    public QuizDetailResponse revokeQuiz(Long quizId, HttpServletRequest httpRequest) {
        QuizOwnershipRow quiz = quizRepository.lockQuiz(quizId)
                .orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_FOUND));
        requireOwnedQuiz(quiz);
        if (STATUS_DRAFT.equals(quiz.status())) {
            throw new AppException(ErrorCode.QUIZ_INVALID_STATE);
        }
        quizRepository.deleteQuizAnswers(quizId, quiz.studentId());
        quizRepository.deleteQuizAttempts(quizId, quiz.studentId());
        int removedReviewCards = quizRepository.deleteQuizReviewCards(quizId, quiz.studentId());
        quizRepository.revokeQuiz(quizId);
        auditLogService.log(getCurrentUserId(), "REVOKE_QUIZ", "QUIZ", quizId,
                Map.of("previousStatus", quiz.status(), "removedReviewCards", removedReviewCards),
                httpRequest);
        return findDetail(quizId);
    }

    // ============================================================= ASSIGN (giao bài)

    @Transactional
    public QuizDetailResponse assignQuiz(
            Long quizId, com.mycompany.englishtutor.module.quiz.api.request.AssignQuizRequest request,
            HttpServletRequest httpRequest) {
        QuizOwnershipRow quiz =
                quizRepository
                        .lockQuiz(quizId)
                        .orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_FOUND));
        requireOwnedQuiz(quiz);
        requireDraft(quiz);

        java.time.OffsetDateTime deadline = request == null ? null : request.deadline();
        if (deadline != null && !deadline.isAfter(java.time.OffsetDateTime.now())) {
            throw new AppException(ErrorCode.QUIZ_DEADLINE_IN_PAST);
        }
        quizRepository.markQuizAssigned(
                quizId, deadline, request == null ? null : QuizRepository.trimToNull(request.tutorNote()));
        quizRepository.insertQuizAssignedNotification(
                quiz.studentId(), assignedNotice(quiz.title(), deadline), quizId);

        auditLogService.log(
                getCurrentUserId(),
                "ASSIGN_QUIZ",
                "QUIZ",
                quizId,
                Map.of("lessonId", quiz.lessonId(), "classId", quiz.classId()),
                httpRequest);

        return findDetail(quizId);
    }

    // ============================================================= GUARDS & HELPERS

    private static String assignedNotice(String title, java.time.OffsetDateTime deadline) {
        if (deadline == null) return title;
        return title + " · hạn " + deadline.atZoneSameInstant(java.time.ZoneId.of("Asia/Ho_Chi_Minh"))
                .format(java.time.format.DateTimeFormatter.ofPattern("dd/MM"));
    }

    private void requireOwnedLesson(LessonOwnershipRow lesson) {
        if (!getCurrentUserId().equals(lesson.tutorId())) {
            throw new AppException(ErrorCode.SESSION_NOT_OWNED);
        }
    }

    private void requireOwnedQuiz(QuizOwnershipRow quiz) {
        if (!getCurrentUserId().equals(quiz.tutorId())) {
            throw new AppException(ErrorCode.QUIZ_NOT_OWNED);
        }
    }

    private void requireDraft(QuizOwnershipRow quiz) {
        if (!STATUS_DRAFT.equals(quiz.status())) {
            throw new AppException(ErrorCode.QUIZ_INVALID_STATE);
        }
    }

    /** Map từng câu → class_skill_id (null nếu câu không gắn kỹ năng). */
    private List<Long> resolveSkillIds(List<QuizQuestionRequest> questions, Long classId) {
        return questions.stream().map(q -> {
            Long skillId = q.getClassSkillId();
            if (skillId != null) {
                if (!quizRepository.classSkillBelongsTo(skillId, classId)) {
                    throw new AppException(ErrorCode.SKILL_CODE_NOT_FOUND, "Skill không thuộc lớp của bài giảng");
                }
                return skillId;
            }
            String legacyCode = q.getSkillCode();
            if (legacyCode == null || legacyCode.isBlank()) return null;
            return quizRepository.findClassSkillIdsByCodes(classId, List.of(legacyCode.trim())).stream()
                    .findFirst()
                    .orElseThrow(() -> new AppException(ErrorCode.SKILL_CODE_NOT_FOUND));
        }).toList();
    }

    private QuizDetailResponse findDetail(Long quizId) {
        QuizRow quiz =
                quizRepository
                        .findQuiz(quizId)
                        .orElseThrow(() -> new AppException(ErrorCode.QUIZ_NOT_FOUND));
        List<QuizQuestionResponse> questions =
                quizRepository.findQuizQuestions(quizId).stream().map(this::toQuestion).toList();
        return QuizDetailResponse.builder()
                .quizId(quiz.quizId())
                .title(quiz.title())
                .status(quiz.status())
                .lessonId(quiz.lessonId())
                .questions(questions)
                .build();
    }

    private QuizListItemResponse toListItem(QuizRow quiz) {
        return QuizListItemResponse.builder()
                .quizId(quiz.quizId())
                .title(quiz.title())
                .status(quiz.status())
                .totalQuestions(quiz.totalQuestions())
                .build();
    }

    private QuizQuestionResponse toQuestion(QuizQuestionRow row) {
        return QuizQuestionResponse.builder()
                .questionId(row.questionId())
                .questionNumber(row.questionNumber())
                .questionText(row.questionText())
                .optionA(row.optionA())
                .optionB(row.optionB())
                .optionC(row.optionC())
                .optionD(row.optionD())
                .correctAnswer(row.correctAnswer())
                .explanation(row.explanation())
                .cefrLevel(row.cefrLevel())
                .classSkillId(row.classSkillId())
                .skillCode(row.skillCode())
                .build();
    }

    private User getCurrentUser() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return userRepository
                .findByUsername(authentication.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private Long getCurrentUserId() {
        return getCurrentUser().getId();
    }
}
