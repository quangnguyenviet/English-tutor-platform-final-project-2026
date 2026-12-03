package com.mycompany.englishtutor.module.student;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import com.mycompany.englishtutor.module.classroom.service.ClassOccurrenceService;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.AnswerResultResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.AddReviewCardResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.ReviewFeedback;
import com.mycompany.englishtutor.module.student.api.AddReviewCardRequest;
import com.mycompany.englishtutor.module.student.api.CreateReviewDeckRequest;
import com.mycompany.englishtutor.module.student.api.RenameReviewDeckRequest;
import com.mycompany.englishtutor.module.student.api.ReviewRateRequest;
import com.mycompany.englishtutor.module.student.api.ReviewRating;
import com.mycompany.englishtutor.module.student.api.ReviewSettingsRequest;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentQuizDetailResponse;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.StudentQuizQuestion;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.QuizQuestionForStudent;
import com.mycompany.englishtutor.module.student.api.StudentPortalResponses.QuizAttemptSummary;
import com.mycompany.englishtutor.module.student.config.EloProperties;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.QuestionRow;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.QuizAccessRow;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.ReviewAttemptRow;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.ReviewCardStateRow;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.ReviewDeckRow;
import com.mycompany.englishtutor.module.student.repository.StudentPortalRepository.StoredAnswerRow;
import com.mycompany.englishtutor.module.student.service.EloCalculator;
import com.mycompany.englishtutor.module.student.service.QuizExpiryService;
import com.mycompany.englishtutor.module.student.service.SpacedRepetitionScheduler;
import com.mycompany.englishtutor.module.student.service.StudentPortalService;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

/** Nghiệp vụ làm quiz và Elo của học sinh (Mockito, không Spring/DB). */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class StudentPortalQuizServiceTest {

    private static final Long STUDENT_ID = 20L;
    private static final Long QUIZ_ID = 7L;
    private static final Long QUESTION_ID = 100L;
    private static final Long CARD_ID = 55L;
    private static final Long DECK_ID = 90L;
    private static final Long OTHER_DECK_ID = 91L;
    private static final Long ATTEMPT_ID = 500L;

    @Mock
    StudentPortalRepository repository;

    @Mock
    UserRepository userRepository;

    @Mock
    ClassOccurrenceService occurrenceService;

    @Mock
    QuizExpiryService quizExpiryService;

    @Spy
    EloCalculator eloCalculator = new EloCalculator(new EloProperties());

    @Spy
    SpacedRepetitionScheduler spacedRepetitionScheduler = new SpacedRepetitionScheduler();

    @InjectMocks
    StudentPortalService service;

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext()
                .setAuthentication(new UsernamePasswordAuthenticationToken("hs1", "x", List.of()));
        when(userRepository.findByUsername("hs1"))
                .thenReturn(Optional.of(User.builder().id(STUDENT_ID).username("hs1").build()));
        when(repository.findQuizAccess(QUIZ_ID)).thenReturn(Optional.of(quiz("ASSIGNED", STUDENT_ID, 1)));
        when(repository.findQuestion(QUIZ_ID, QUESTION_ID))
                .thenReturn(Optional.of(new QuestionRow(QUESTION_ID, QUIZ_ID, "C", "Giải thích", "A2")));
        when(repository.countQuestions(QUIZ_ID)).thenReturn(2);
        // Mặc định: học sinh BẬT tự động thêm câu sai vào ôn tập (chưa có row setting).
        when(repository.findAutoReviewWrongSetting(STUDENT_ID)).thenReturn(true);
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private static QuizAccessRow quiz(String status, Long studentId, int days) {
        return new QuizAccessRow(
                QUIZ_ID, "Quiz A", status, OffsetDateTime.now().plusDays(days), 2, studentId, 10L, 42L);
    }

    @Test
    void answer_correct_updatesEloAndStoresAnswer() {
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID)).thenReturn(Optional.empty());
        when(repository.lockElo(STUDENT_ID)).thenReturn(1000);
        when(repository.insertAnswer(eq(ATTEMPT_ID), eq(STUDENT_ID), eq(QUESTION_ID), eq("C"), eq(true),
                eq(1000), eq(1016), eq(16))).thenReturn(1);
        when(repository.summarizeAttempt(ATTEMPT_ID)).thenReturn(new int[] {1, 16, 1});
        when(repository.existsReviewCardForQuestion(STUDENT_ID, QUESTION_ID)).thenReturn(false);

        AnswerResultResponse result = service.answer(QUIZ_ID, QUESTION_ID, "c");

        assertTrue(result.isCorrect());
        assertEquals(16, result.eloChange());
        assertEquals(1016, result.eloAfter());
        assertFalse(result.completed());
        assertFalse(result.inReview());
        verify(repository).updateElo(STUDENT_ID, 1016);
        // Chưa đủ 2 câu → không đóng attempt, không đổi trạng thái quiz.
        verify(repository, never()).completeAttempt(anyLong(), anyInt(), anyInt(), anyInt());
        verify(repository, never()).markQuizCompleted(anyLong());
        // Trả lời đúng không sinh thẻ ôn tập
        verify(repository, never()).insertReviewCardSnapshot(anyLong(), anyLong(), anyLong());
    }

    @Test
    void answer_wrong_generatesReviewCardSnapshot() {
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID)).thenReturn(Optional.empty());
        when(repository.lockElo(STUDENT_ID)).thenReturn(1000);
        when(repository.insertAnswer(anyLong(), anyLong(), anyLong(), anyString(), anyBoolean(),
                anyInt(), anyInt(), anyInt())).thenReturn(1);
        when(repository.summarizeAttempt(ATTEMPT_ID)).thenReturn(new int[] {0, -16, 1});
        when(repository.findDefaultDeckId(STUDENT_ID)).thenReturn(Optional.of(DECK_ID));
        when(repository.existsReviewCardForQuestion(STUDENT_ID, QUESTION_ID)).thenReturn(true);

        AnswerResultResponse result = service.answer(QUIZ_ID, QUESTION_ID, "A");

        assertFalse(result.isCorrect());
        assertTrue(result.inReview());
        // Trả lời sai + setting bật → sinh thẻ snapshot vào deck mặc định; trùng nội dung
        // trong cùng deck (kể cả từ quiz khác) bị unique index (student, deck, question_text, cefr) gộp lại.
        verify(repository).insertReviewCardSnapshot(STUDENT_ID, QUESTION_ID, DECK_ID);
    }

    @Test
    void answer_wrong_settingDisabled_noReviewCardGenerated() {
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID)).thenReturn(Optional.empty());
        when(repository.lockElo(STUDENT_ID)).thenReturn(1000);
        when(repository.insertAnswer(anyLong(), anyLong(), anyLong(), anyString(), anyBoolean(),
                anyInt(), anyInt(), anyInt())).thenReturn(1);
        when(repository.summarizeAttempt(ATTEMPT_ID)).thenReturn(new int[] {0, -16, 1});
        when(repository.findAutoReviewWrongSetting(STUDENT_ID)).thenReturn(false);
        when(repository.existsReviewCardForQuestion(STUDENT_ID, QUESTION_ID)).thenReturn(false);

        AnswerResultResponse result = service.answer(QUIZ_ID, QUESTION_ID, "A");

        assertFalse(result.isCorrect());
        assertFalse(result.inReview());
        // Tắt tự động → không sinh thẻ; học sinh có thể thêm thủ công sau đó.
        verify(repository, never()).insertReviewCardSnapshot(anyLong(), anyLong(), anyLong());
    }

    @Test
    void answer_lastQuestion_waitsForManualSubmit() {
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID)).thenReturn(Optional.empty());
        when(repository.lockElo(STUDENT_ID)).thenReturn(1000);
        when(repository.insertAnswer(anyLong(), anyLong(), anyLong(), anyString(), anyBoolean(),
                anyInt(), anyInt(), anyInt())).thenReturn(1);
        when(repository.summarizeAttempt(ATTEMPT_ID)).thenReturn(new int[] {0, -16, 2});
        when(repository.findDefaultDeckId(STUDENT_ID)).thenReturn(Optional.of(DECK_ID));

        AnswerResultResponse result = service.answer(QUIZ_ID, QUESTION_ID, "A");

        assertFalse(result.isCorrect());
        assertFalse(result.completed());
        verify(repository, never()).completeAttempt(anyLong(), anyInt(), anyInt(), anyInt());
        verify(repository, never()).markQuizCompleted(anyLong());
    }

    @Test
    void submitAttempt_completesActiveAttempt() {
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.countQuestions(QUIZ_ID)).thenReturn(2);
        when(repository.summarizeAttempt(ATTEMPT_ID)).thenReturn(new int[] {1, 16, 1});

        var result = service.submitAttempt(QUIZ_ID);

        assertTrue(result.completed());
        assertEquals(1, result.answeredCount());
        verify(repository).completeAttempt(eq(ATTEMPT_ID), eq(1), eq(2), eq(16));
        verify(repository).markQuizCompleted(QUIZ_ID);
    }

    @Test
    void answer_alreadyAnswered_replaysWithoutChangingElo() {
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID))
                .thenReturn(Optional.of(new StoredAnswerRow("C", true, 1000, 1016, 16)));
        when(repository.summarizeAttempt(ATTEMPT_ID)).thenReturn(new int[] {1, 16, 1});

        AnswerResultResponse result = service.answer(QUIZ_ID, QUESTION_ID, "D");

        assertEquals("C", result.selectedAnswer());
        assertEquals(16, result.eloChange());
        verify(repository, never()).lockElo(anyLong());
        verify(repository, never())
                .insertAnswer(anyLong(), anyLong(), anyLong(), anyString(), anyBoolean(),
                        anyInt(), anyInt(), anyInt());
        verify(repository, never()).updateElo(anyLong(), anyInt());
    }

    @Test
    void answer_concurrentInsertLost_replaysWinnerAndKeepsEloUntouched() {
        // Request song song đã ghi trước trong cùng attempt: insert không thêm dòng nào (ON CONFLICT DO NOTHING).
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID))
                .thenReturn(Optional.empty())
                .thenReturn(Optional.of(new StoredAnswerRow("C", true, 1000, 1016, 16)));
        when(repository.lockElo(STUDENT_ID)).thenReturn(1016);
        when(repository.insertAnswer(anyLong(), anyLong(), anyLong(), anyString(), anyBoolean(),
                anyInt(), anyInt(), anyInt())).thenReturn(0);
        when(repository.summarizeAttempt(ATTEMPT_ID)).thenReturn(new int[] {1, 16, 1});

        AnswerResultResponse result = service.answer(QUIZ_ID, QUESTION_ID, "C");

        assertEquals(16, result.eloChange());
        verify(repository, never()).updateElo(anyLong(), anyInt());
    }

    @Test
    void answer_invalidOption_rejected() {
        AppException ex = assertThrows(AppException.class, () -> service.answer(QUIZ_ID, QUESTION_ID, "E"));
        assertEquals(ErrorCode.QUIZ_ANSWER_INVALID, ex.getErrorCode());
    }

    @Test
    void answer_pastDeadline_marksExpiredAndThrows() {
        when(repository.findQuizAccess(QUIZ_ID)).thenReturn(Optional.of(quiz("ASSIGNED", STUDENT_ID, -1)));
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID)).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () -> service.answer(QUIZ_ID, QUESTION_ID, "C"));

        assertEquals(ErrorCode.QUIZ_EXPIRED, ex.getErrorCode());
        verify(quizExpiryService).markExpired(QUIZ_ID);
        verify(repository, never()).updateElo(anyLong(), anyInt());
    }

    @Test
    void startAttempt_assigned_createsActiveAttemptAndMarksInProgress() {
        var next = new QuizQuestionForStudent(QUESTION_ID, 1, "Q1", "a", "b", "c", "d", null, "A2");
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.empty());
        when(repository.createAttempt(QUIZ_ID, STUDENT_ID, 2)).thenReturn(ATTEMPT_ID);
        when(repository.countAttemptAnswers(ATTEMPT_ID)).thenReturn(0);
        when(repository.findNextQuestion(QUIZ_ID, ATTEMPT_ID)).thenReturn(Optional.of(next));

        var result = service.startAttempt(QUIZ_ID);

        verify(repository).markQuizInProgress(QUIZ_ID);
        assertFalse(result.completed());
        assertEquals(ATTEMPT_ID, result.attemptId());
        assertEquals(QUESTION_ID, result.nextQuestion().id());
    }

    @Test
    void startAttempt_existingActiveAttempt_resumesWithoutCreatingNew() {
        var next = new QuizQuestionForStudent(QUESTION_ID, 1, "Q1", "a", "b", "c", "d", null, "A2");
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.countAttemptAnswers(ATTEMPT_ID)).thenReturn(0);
        when(repository.findNextQuestion(QUIZ_ID, ATTEMPT_ID)).thenReturn(Optional.of(next));

        var result = service.startAttempt(QUIZ_ID);

        assertEquals(ATTEMPT_ID, result.attemptId());
        // Resume lượt cũ (quiz đã IN_PROGRESS): không tạo lượt mới, không gọi lại markQuizInProgress.
        verify(repository, never()).createAttempt(anyLong(), anyLong(), anyInt());
        verify(repository, never()).markQuizInProgress(anyLong());
    }

    @Test
    void startAttempt_allAnswered_waitsForManualSubmit() {
        when(repository.findQuizAccess(QUIZ_ID)).thenReturn(Optional.of(quiz("IN_PROGRESS", STUDENT_ID, 1)));
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.countAttemptAnswers(ATTEMPT_ID)).thenReturn(2);
        when(repository.findNextQuestion(QUIZ_ID, ATTEMPT_ID)).thenReturn(Optional.empty());
        when(repository.summarizeAttempt(ATTEMPT_ID)).thenReturn(new int[] {2, 32, 2});

        var result = service.startAttempt(QUIZ_ID);

        assertFalse(result.completed());
        assertEquals(2, result.answeredCount());
        verify(repository, never()).completeAttempt(anyLong(), anyInt(), anyInt(), anyInt());
        verify(repository, never()).markQuizCompleted(anyLong());
        verify(repository, never()).markQuizInProgress(anyLong());
    }

    @Test
    void startAttempt_afterCompleted_createsRetake() {
        // Quiz COMPLETED còn hạn: tạo lượt mới, lịch sử lượt trước vẫn giữ.
        when(repository.findQuizAccess(QUIZ_ID)).thenReturn(Optional.of(quiz("COMPLETED", STUDENT_ID, 1)));
        var next = new QuizQuestionForStudent(QUESTION_ID, 1, "Q1", "a", "b", "c", "d", null, "A2");
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.empty());
        when(repository.createAttempt(QUIZ_ID, STUDENT_ID, 2)).thenReturn(ATTEMPT_ID + 1);
        when(repository.countAttemptAnswers(ATTEMPT_ID + 1)).thenReturn(0);
        when(repository.findNextQuestion(QUIZ_ID, ATTEMPT_ID + 1)).thenReturn(Optional.of(next));

        var result = service.startAttempt(QUIZ_ID);

        assertEquals(ATTEMPT_ID + 1, result.attemptId());
        verify(repository, never()).completeAttempt(anyLong(), anyInt(), anyInt(), anyInt());
        verify(repository, never()).markQuizInProgress(anyLong());
    }

    @Test
    void answer_lastQuestion_fromInProgress_waitsForManualSubmit() {
        when(repository.findQuizAccess(QUIZ_ID)).thenReturn(Optional.of(quiz("IN_PROGRESS", STUDENT_ID, 1)));
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID)).thenReturn(Optional.empty());
        when(repository.lockElo(STUDENT_ID)).thenReturn(1000);
        when(repository.insertAnswer(anyLong(), anyLong(), anyLong(), anyString(), anyBoolean(),
                anyInt(), anyInt(), anyInt())).thenReturn(1);
        when(repository.summarizeAttempt(ATTEMPT_ID)).thenReturn(new int[] {2, 32, 2});

        AnswerResultResponse result = service.answer(QUIZ_ID, QUESTION_ID, "C");

        assertTrue(result.isCorrect());
        assertFalse(result.completed());
        verify(repository, never()).completeAttempt(anyLong(), anyInt(), anyInt(), anyInt());
        verify(repository, never()).markQuizCompleted(anyLong());
    }

    @Test
    void startAttempt_pastDeadline_marksExpiredAndThrows() {
        when(repository.findQuizAccess(QUIZ_ID)).thenReturn(Optional.of(quiz("ASSIGNED", STUDENT_ID, -1)));
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));

        AppException ex = assertThrows(AppException.class, () -> service.startAttempt(QUIZ_ID));

        assertEquals(ErrorCode.QUIZ_EXPIRED, ex.getErrorCode());
        verify(quizExpiryService).markExpired(QUIZ_ID);
        verify(repository, never()).createAttempt(anyLong(), anyLong(), anyInt());
    }

    @Test
    void startAttempt_completedPastDeadline_marksExpiredAndDoesNotCreateRetake() {
        when(repository.findQuizAccess(QUIZ_ID)).thenReturn(Optional.of(quiz("COMPLETED", STUDENT_ID, -1)));
        when(repository.findActiveAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.empty());

        AppException ex = assertThrows(AppException.class, () -> service.startAttempt(QUIZ_ID));

        assertEquals(ErrorCode.QUIZ_EXPIRED, ex.getErrorCode());
        verify(quizExpiryService).markExpired(QUIZ_ID);
        verify(repository, never()).createAttempt(anyLong(), anyLong(), anyInt());
    }

    @Test
    void quizOfAnotherStudent_isHidden() {
        when(repository.findQuizAccess(QUIZ_ID)).thenReturn(Optional.of(quiz("ASSIGNED", 99L, 1)));

        assertEquals(ErrorCode.QUIZ_NOT_AVAILABLE,
                assertThrows(AppException.class, () -> service.startAttempt(QUIZ_ID)).getErrorCode());
        assertEquals(ErrorCode.QUIZ_NOT_AVAILABLE,
                assertThrows(AppException.class, () -> service.answer(QUIZ_ID, QUESTION_ID, "C")).getErrorCode());
        assertEquals(ErrorCode.QUIZ_NOT_AVAILABLE,
                assertThrows(AppException.class, () -> service.getQuizDetail(QUIZ_ID)).getErrorCode());
    }

    @Test
    void draftQuiz_isHiddenFromStudent() {
        when(repository.findQuizAccess(QUIZ_ID)).thenReturn(Optional.of(quiz("DRAFT", STUDENT_ID, 1)));

        assertEquals(ErrorCode.QUIZ_NOT_AVAILABLE,
                assertThrows(AppException.class, () -> service.getQuizDetail(QUIZ_ID)).getErrorCode());
    }

    @Test
    void quizDetail_countsAnsweredAndKeepsPendingAnswersHidden() {
        var answered = new StudentQuizQuestion(
                1L, 1, "Q1", "a", "b", "c", "d", null, "A2", true, "A", false, "C", "Giải thích");
        var pending = new StudentQuizQuestion(
                2L, 2, "Q2", "a", "b", "c", "d", null, "A2", false, null, null, null, null);
        // Chi tiết luôn gắn với lượt mới nhất (lượt đang làm, chưa phải lượt COMPLETED cũ).
        when(repository.findLatestAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findQuestionsForStudent(QUIZ_ID, ATTEMPT_ID)).thenReturn(List.of(answered, pending));

        StudentQuizDetailResponse detail = service.getQuizDetail(QUIZ_ID);

        assertEquals(2, detail.totalQuestions());
        assertEquals(1, detail.answeredCount());
        assertNull(detail.questions().get(1).correctAnswer());
        assertNull(detail.questions().get(1).explanation());
        assertEquals("C", detail.questions().get(0).correctAnswer());
    }

    @Test
    void getAttempts_returnsHistoryNewestFirst() {
        var first = new QuizAttemptSummary(
                501L, QUIZ_ID, OffsetDateTime.now().minusDays(1), OffsetDateTime.now().minusDays(1),
                "COMPLETED", 1, 2, 16);
        var second = new QuizAttemptSummary(
                502L, QUIZ_ID, OffsetDateTime.now().minusMinutes(1), OffsetDateTime.now(),
                "COMPLETED", 2, 2, 32);
        when(repository.findAttempts(QUIZ_ID, STUDENT_ID)).thenReturn(List.of(second, first));

        List<QuizAttemptSummary> attempts = service.getAttempts(QUIZ_ID);

        assertEquals(List.of(second, first), attempts);
        verify(repository).findAttempts(QUIZ_ID, STUDENT_ID);
    }

    @Test
    void getAttempts_otherStudentQuiz_isRejected() {
        when(repository.findQuizAccess(QUIZ_ID)).thenReturn(Optional.of(quiz("ASSIGNED", 99L, 1)));

        AppException ex = assertThrows(AppException.class, () -> service.getAttempts(QUIZ_ID));

        assertEquals(ErrorCode.QUIZ_NOT_AVAILABLE, ex.getErrorCode());
        verify(repository, never()).findAttempts(anyLong(), anyLong());
    }

    @Test
    void answerReview_dueCardCreatesPendingAttemptWithoutChangingElo() {
        when(repository.findPendingReviewAttempt(STUDENT_ID, CARD_ID)).thenReturn(Optional.empty());
        when(repository.findReviewCard(STUDENT_ID, CARD_ID))
                .thenReturn(Optional.of(new ReviewCardStateRow(
                        CARD_ID, "C", "Giải thích", OffsetDateTime.now().minusMinutes(1))));
        when(repository.insertReviewAttempt(CARD_ID, STUDENT_ID, "B", false))
                .thenReturn(Optional.of(77L));

        ReviewFeedback result = service.answerReview(CARD_ID, "b");

        assertEquals(77L, result.reviewAttemptId());
        assertFalse(result.isCorrect());
        assertEquals("C", result.correctAnswer());
        verify(repository, never()).updateElo(anyLong(), anyInt());
    }

    @Test
    void answerReview_notDueIsRejected() {
        when(repository.findPendingReviewAttempt(STUDENT_ID, CARD_ID)).thenReturn(Optional.empty());
        when(repository.findReviewCard(STUDENT_ID, CARD_ID))
                .thenReturn(Optional.of(new ReviewCardStateRow(
                        CARD_ID, "C", null, OffsetDateTime.now().plusMinutes(1))));

        AppException ex = assertThrows(AppException.class, () -> service.answerReview(CARD_ID, "A"));

        assertEquals(ErrorCode.REVIEW_NOT_DUE, ex.getErrorCode());
        verify(repository, never()).insertReviewAttempt(anyLong(), anyLong(), anyString(), anyBoolean());
    }

    @Test
    void rateReview_easySchedulesFiveDaysAndIncrementsCard() {
        var attempt = new ReviewAttemptRow(
                77L, CARD_ID, "B", false, "C", "Giải thích", null, null, null, 2);
        when(repository.lockReviewAttempt(STUDENT_ID, CARD_ID, 77L)).thenReturn(Optional.of(attempt));
        when(repository.updateReviewCardSchedule(
                        eq(CARD_ID), eq("EASY"), any(OffsetDateTime.class), any(OffsetDateTime.class), eq(432_000)))
                .thenReturn(3);

        var result = service.rateReview(CARD_ID, new ReviewRateRequest(77L, ReviewRating.EASY));

        assertEquals(432_000, result.intervalSeconds());
        assertEquals(3, result.reviewCount());
        verify(repository).rateReviewAttempt(
                eq(77L), eq("EASY"), any(OffsetDateTime.class), any(OffsetDateTime.class), eq(432_000));
        verify(repository, never()).updateElo(anyLong(), anyInt());
    }

    @Test
    void rateReview_alreadyRatedReplaysStoredSchedule() {
        OffsetDateTime next = OffsetDateTime.now().plusMinutes(10);
        var attempt = new ReviewAttemptRow(
                77L, CARD_ID, "C", true, "C", null, "GOOD", next, 600, 4);
        when(repository.lockReviewAttempt(STUDENT_ID, CARD_ID, 77L)).thenReturn(Optional.of(attempt));

        var result = service.rateReview(CARD_ID, new ReviewRateRequest(77L, ReviewRating.AGAIN));

        assertEquals("GOOD", result.rating());
        assertEquals(next, result.nextReview());
        verify(repository, never()).rateReviewAttempt(anyLong(), anyString(), any(), any(), anyInt());
        verify(repository, never()).updateReviewCardSchedule(anyLong(), anyString(), any(), any(), anyInt());
    }

    @Test
    void reviewSettings_defaultsToAutoWhenNoRow() {
        when(repository.findAutoReviewWrongSetting(STUDENT_ID)).thenReturn(true);

        assertTrue(service.getReviewSettings().autoReviewWrong());
    }

    @Test
    void updateReviewSettings_persistsToggle() {
        var result = service.updateReviewSettings(new ReviewSettingsRequest(false));

        assertFalse(result.autoReviewWrong());
        verify(repository).upsertReviewSetting(STUDENT_ID, false);
    }

    // ----------------------------------------------------------- DECK ÔN TẬP

    @Test
    void createReviewDeck_blankName_isRejected() {
        AppException ex = assertThrows(
                AppException.class,
                () -> service.createReviewDeck(new CreateReviewDeckRequest("   ")));

        assertEquals(ErrorCode.REVIEW_DECK_NAME_INVALID, ex.getErrorCode());
    }

    @Test
    void createReviewDeck_duplicateName_isRejected() {
        when(repository.countReviewDecks(STUDENT_ID)).thenReturn(1);
        when(repository.reviewDeckNameTaken(STUDENT_ID, "Từ vựng")).thenReturn(true);

        AppException ex = assertThrows(
                AppException.class,
                () -> service.createReviewDeck(new CreateReviewDeckRequest("Từ vựng")));

        assertEquals(ErrorCode.REVIEW_DECK_NAME_TAKEN, ex.getErrorCode());
    }

    @Test
    void createReviewDeck_limitReached_isRejected() {
        when(repository.countReviewDecks(STUDENT_ID)).thenReturn(50);
        when(repository.reviewDeckNameTaken(STUDENT_ID, "Mới")).thenReturn(false);

        AppException ex = assertThrows(
                AppException.class, () -> service.createReviewDeck(new CreateReviewDeckRequest("Mới")));

        assertEquals(ErrorCode.REVIEW_DECK_LIMIT_REACHED, ex.getErrorCode());
    }

    @Test
    void createReviewDeck_valid_insertsAndReturnsRow() {
        when(repository.countReviewDecks(STUDENT_ID)).thenReturn(1);
        when(repository.reviewDeckNameTaken(STUDENT_ID, "Mới")).thenReturn(false);
        when(repository.insertReviewDeck(STUDENT_ID, "Mới")).thenReturn(Optional.of(OTHER_DECK_ID));
        when(repository.findReviewDeck(STUDENT_ID, OTHER_DECK_ID))
                .thenReturn(Optional.of(new ReviewDeckRow(OTHER_DECK_ID, "Mới", false, 0, 0)));

        var result = service.createReviewDeck(new CreateReviewDeckRequest("Mới"));

        assertEquals(OTHER_DECK_ID, result.id());
        assertEquals("Mới", result.name());
        assertFalse(result.isDefault());
        verify(repository).insertReviewDeck(STUDENT_ID, "Mới");
    }

    @Test
    void renameReviewDeck_defaultDeck_isAllowed() {
        when(repository.findReviewDeck(STUDENT_ID, DECK_ID))
                .thenReturn(
                        Optional.of(new ReviewDeckRow(DECK_ID, "Câu sai tự động", true, 3, 1)),
                        Optional.of(new ReviewDeckRow(DECK_ID, "Sai & khó", true, 3, 1)));
        when(repository.reviewDeckNameTaken(STUDENT_ID, "Sai & khó")).thenReturn(false);

        var result = service.renameReviewDeck(DECK_ID, new RenameReviewDeckRequest("Sai & khó"));

        assertEquals("Sai & khó", result.name());
        assertTrue(result.isDefault());
        verify(repository).updateReviewDeckName(STUDENT_ID, DECK_ID, "Sai & khó");
    }

    @Test
    void renameReviewDeck_foreignDeck_isRejected() {
        when(repository.findReviewDeck(STUDENT_ID, OTHER_DECK_ID)).thenReturn(Optional.empty());

        AppException ex = assertThrows(
                AppException.class,
                () -> service.renameReviewDeck(OTHER_DECK_ID, new RenameReviewDeckRequest("X")));

        assertEquals(ErrorCode.REVIEW_DECK_NOT_FOUND, ex.getErrorCode());
    }

    @Test
    void deleteReviewDeck_defaultDeck_isForbidden() {
        when(repository.findReviewDeck(STUDENT_ID, DECK_ID))
                .thenReturn(Optional.of(new ReviewDeckRow(DECK_ID, "Câu sai tự động", true, 5, 2)));
        when(repository.deleteReviewDeck(STUDENT_ID, DECK_ID)).thenReturn(0);

        AppException ex = assertThrows(
                AppException.class, () -> service.deleteReviewDeck(DECK_ID));

        assertEquals(ErrorCode.REVIEW_DECK_DELETE_FORBIDDEN, ex.getErrorCode());
    }

    @Test
    void deleteReviewDeck_regularDeck_deletes() {
        when(repository.findReviewDeck(STUDENT_ID, OTHER_DECK_ID))
                .thenReturn(Optional.of(new ReviewDeckRow(OTHER_DECK_ID, "Mới", false, 0, 0)));
        when(repository.deleteReviewDeck(STUDENT_ID, OTHER_DECK_ID)).thenReturn(1);

        service.deleteReviewDeck(OTHER_DECK_ID);

        verify(repository).deleteReviewDeck(STUDENT_ID, OTHER_DECK_ID);
    }

    @Test
    void addReviewCard_answeredQuestionCreatesSnapshot() {
        when(repository.findLatestAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID))
                .thenReturn(Optional.of(new StoredAnswerRow("C", true, 1000, 1016, 16)));
        when(repository.findDefaultDeckId(STUDENT_ID)).thenReturn(Optional.of(DECK_ID));
        when(repository.existsReviewCardInDeck(STUDENT_ID, QUESTION_ID, DECK_ID)).thenReturn(false);
        when(repository.insertReviewCardSnapshot(STUDENT_ID, QUESTION_ID, DECK_ID)).thenReturn(CARD_ID);

        AddReviewCardResponse result =
                service.addReviewCard(new AddReviewCardRequest(QUIZ_ID, QUESTION_ID, null));

        assertTrue(result.created());
        assertEquals(CARD_ID, result.cardId());
    }

    @Test
    void addReviewCard_explicitDeck_usesThatDeck() {
        when(repository.findLatestAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID))
                .thenReturn(Optional.of(new StoredAnswerRow("C", true, 1000, 1016, 16)));
        when(repository.findReviewDeck(STUDENT_ID, OTHER_DECK_ID))
                .thenReturn(Optional.of(new ReviewDeckRow(OTHER_DECK_ID, "Từ vựng", false, 0, 0)));
        when(repository.existsReviewCardInDeck(STUDENT_ID, QUESTION_ID, OTHER_DECK_ID)).thenReturn(false);
        when(repository.insertReviewCardSnapshot(STUDENT_ID, QUESTION_ID, OTHER_DECK_ID))
                .thenReturn(CARD_ID);

        AddReviewCardResponse result =
                service.addReviewCard(new AddReviewCardRequest(QUIZ_ID, QUESTION_ID, OTHER_DECK_ID));

        assertTrue(result.created());
        assertEquals(CARD_ID, result.cardId());
        verify(repository).insertReviewCardSnapshot(STUDENT_ID, QUESTION_ID, OTHER_DECK_ID);
    }

    @Test
    void addReviewCard_sameQuestionInOtherDeck_isAllowed() {
        // Cùng câu đã có thẻ ở deck mặc định nhưng thêm vào deck khác → vẫn tạo thẻ mới (lịch riêng).
        when(repository.findLatestAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID))
                .thenReturn(Optional.of(new StoredAnswerRow("C", false, 1000, 984, -16)));
        when(repository.findReviewDeck(STUDENT_ID, OTHER_DECK_ID))
                .thenReturn(Optional.of(new ReviewDeckRow(OTHER_DECK_ID, "Từ vựng", false, 1, 0)));
        when(repository.existsReviewCardInDeck(STUDENT_ID, QUESTION_ID, OTHER_DECK_ID)).thenReturn(false);
        when(repository.insertReviewCardSnapshot(STUDENT_ID, QUESTION_ID, OTHER_DECK_ID))
                .thenReturn(CARD_ID);

        AddReviewCardResponse result =
                service.addReviewCard(new AddReviewCardRequest(QUIZ_ID, QUESTION_ID, OTHER_DECK_ID));

        assertTrue(result.created());
    }

    @Test
    void addReviewCard_existingCardInDeckIsNoOpWithoutTouchingSchedule() {
        when(repository.findLatestAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID))
                .thenReturn(Optional.of(new StoredAnswerRow("C", false, 1000, 984, -16)));
        when(repository.findDefaultDeckId(STUDENT_ID)).thenReturn(Optional.of(DECK_ID));
        when(repository.existsReviewCardInDeck(STUDENT_ID, QUESTION_ID, DECK_ID)).thenReturn(true);

        AddReviewCardResponse result =
                service.addReviewCard(new AddReviewCardRequest(QUIZ_ID, QUESTION_ID, null));

        assertFalse(result.created());
        verify(repository, never()).insertReviewCardSnapshot(anyLong(), anyLong(), anyLong());
    }

    @Test
    void addReviewCard_notAnsweredYet_isRejected() {
        when(repository.findLatestAttemptId(QUIZ_ID, STUDENT_ID)).thenReturn(Optional.of(ATTEMPT_ID));
        when(repository.findStoredAnswer(ATTEMPT_ID, QUESTION_ID)).thenReturn(Optional.empty());

        AppException ex = assertThrows(
                AppException.class,
                () -> service.addReviewCard(new AddReviewCardRequest(QUIZ_ID, QUESTION_ID, null)));

        assertEquals(ErrorCode.REVIEW_CARD_ANSWER_REQUIRED, ex.getErrorCode());
        verify(repository, never()).insertReviewCardSnapshot(anyLong(), anyLong(), anyLong());
    }

    @Test
    void addReviewCard_otherStudentQuiz_isRejected() {
        when(repository.findQuizAccess(QUIZ_ID)).thenReturn(Optional.of(quiz("ASSIGNED", 99L, 1)));

        AppException ex = assertThrows(
                AppException.class,
                () -> service.addReviewCard(new AddReviewCardRequest(QUIZ_ID, QUESTION_ID, null)));

        assertEquals(ErrorCode.QUIZ_NOT_AVAILABLE, ex.getErrorCode());
        verify(repository, never()).insertReviewCardSnapshot(anyLong(), anyLong(), anyLong());
    }
}
