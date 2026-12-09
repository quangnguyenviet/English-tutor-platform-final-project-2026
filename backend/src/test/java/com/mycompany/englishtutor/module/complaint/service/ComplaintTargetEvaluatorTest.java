package com.mycompany.englishtutor.module.complaint.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintCaseType;
import com.mycompany.englishtutor.module.complaint.domain.enums.RequestOutcome;
import com.mycompany.englishtutor.module.complaint.service.ComplaintTargetEvaluator.ClassState;
import com.mycompany.englishtutor.module.complaint.service.ComplaintTargetEvaluator.Evaluation;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

class ComplaintTargetEvaluatorTest {

    private static final LocalDate ACTIVE_FROM = LocalDate.of(2026, 3, 1);

    @Test
    void trial_onlyTrialCase() {
        Evaluation e = ComplaintTargetEvaluator.evaluate(
                new ClassState("TRIAL", false, null, true, false), ComplainantRole.PARENT, ACTIVE_FROM);

        assertFalse(e.windowExpired());
        assertEquals(List.of(ComplaintCaseType.TRIAL), e.allowedCases());
        assertEquals(List.of(RequestOutcome.CANCELLED, RequestOutcome.REMATCH), e.allowedOutcomes());
    }

    @Test
    void trialOnlineAlreadyPaid_treatedAsFirstMonth() {
        Evaluation e = ComplaintTargetEvaluator.evaluate(
                new ClassState("TRIAL", true, null, true, true), ComplainantRole.PARENT, ACTIVE_FROM);

        assertEquals(List.of(ComplaintCaseType.PARENT_REQUEST, ComplaintCaseType.TUTOR_ABANDONED), e.allowedCases());
    }

    @Test
    void activeWithinMonth_parentCases() {
        Evaluation e = ComplaintTargetEvaluator.evaluate(
                new ClassState("ACTIVE", true, ACTIVE_FROM, true, true), ComplainantRole.PARENT,
                ACTIVE_FROM.plusMonths(1));

        assertFalse(e.windowExpired());
        assertEquals(List.of(ComplaintCaseType.PARENT_REQUEST, ComplaintCaseType.TUTOR_ABANDONED), e.allowedCases());
    }

    @Test
    void activeWithinMonth_tutorCases() {
        Evaluation e = ComplaintTargetEvaluator.evaluate(
                new ClassState("ACTIVE", false, ACTIVE_FROM, true, false), ComplainantRole.TUTOR,
                ACTIVE_FROM.plusDays(10));

        assertEquals(
                List.of(ComplaintCaseType.TUTOR_PARENT_FAULT, ComplaintCaseType.TUTOR_FORCE_MAJEURE),
                e.allowedCases());
    }

    @Test
    void activePastMonth_expiredAndNothingAllowed() {
        Evaluation e = ComplaintTargetEvaluator.evaluate(
                new ClassState("ACTIVE", true, ACTIVE_FROM, true, true), ComplainantRole.PARENT,
                ACTIVE_FROM.plusMonths(1).plusDays(1));

        assertTrue(e.windowExpired());
        assertTrue(e.allowedCases().isEmpty());
        AppException ex = assertThrows(AppException.class,
                () -> ComplaintTargetEvaluator.requireEligible(e, RequestOutcome.CANCELLED));
        assertEquals(ErrorCode.COMPLAINT_WINDOW_EXPIRED, ex.getErrorCode());
    }

    @Test
    void directClass_cannotRematch() {
        Evaluation e = ComplaintTargetEvaluator.evaluate(
                new ClassState("ACTIVE", false, ACTIVE_FROM, false, false), ComplainantRole.PARENT,
                ACTIVE_FROM.plusDays(3));

        assertEquals(List.of(RequestOutcome.CANCELLED), e.allowedOutcomes());
        AppException ex = assertThrows(AppException.class,
                () -> ComplaintTargetEvaluator.requireEligible(e, RequestOutcome.REMATCH));
        assertEquals(ErrorCode.COMPLAINT_TARGET_NOT_PROCESSABLE, ex.getErrorCode());
    }

    @Test
    void closedClass_notProcessable() {
        Evaluation e = ComplaintTargetEvaluator.evaluate(
                new ClassState("CANCELLED", false, ACTIVE_FROM, true, false), ComplainantRole.PARENT, ACTIVE_FROM);

        AppException ex = assertThrows(AppException.class,
                () -> ComplaintTargetEvaluator.requireEligible(e, RequestOutcome.CANCELLED));
        assertEquals(ErrorCode.COMPLAINT_TARGET_NOT_PROCESSABLE, ex.getErrorCode());
    }

    @Test
    void require_caseNotAllowed_throwsCaseInvalid() {
        Evaluation e = ComplaintTargetEvaluator.evaluate(
                new ClassState("ACTIVE", true, ACTIVE_FROM, true, true), ComplainantRole.PARENT,
                ACTIVE_FROM.plusDays(5));

        AppException ex = assertThrows(AppException.class,
                () -> ComplaintTargetEvaluator.require(e, ComplaintCaseType.TUTOR_FORCE_MAJEURE, RequestOutcome.CANCELLED));
        assertEquals(ErrorCode.COMPLAINT_CASE_INVALID, ex.getErrorCode());
    }
}
