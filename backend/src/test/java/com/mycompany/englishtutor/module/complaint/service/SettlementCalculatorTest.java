package com.mycompany.englishtutor.module.complaint.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;

import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintCaseType;
import com.mycompany.englishtutor.module.complaint.service.SettlementCalculator.Input;
import com.mycompany.englishtutor.module.complaint.service.SettlementCalculator.Result;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

/** Lớp 2 buổi/tuần (8 buổi tháng đầu), 200.000đ/buổi, phí 35%, đã dạy 2 buổi. */
class SettlementCalculatorTest {
    private static final BigDecimal PRICE = BigDecimal.valueOf(200_000);
    private static final BigDecimal FEE = BigDecimal.valueOf(35);

    private static Input input(boolean online, ComplaintCaseType type, int taught, long tutorFeePaid) {
        return new Input(online, type, 2, taught, PRICE, FEE, BigDecimal.valueOf(tutorFeePaid));
    }

    private static void assertMoney(long expected, BigDecimal actual) {
        assertEquals(0, BigDecimal.valueOf(expected).compareTo(actual), "expected " + expected + " but was " + actual);
    }

    @Test
    void onlineParentRequestRefundsSeventyPercentOfUntaughtAndPaysTutorNet() {
        Result r = SettlementCalculator.calculate(input(true, ComplaintCaseType.PARENT_REQUEST, 2, 0));
        assertMoney(840_000, r.parentRefund());
        assertMoney(260_000, r.tutorPayout());
        assertFalse(r.lockTutor());
    }

    @Test
    void onlineTutorParentFaultIsTreatedLikeParentRequest() {
        Result r = SettlementCalculator.calculate(input(true, ComplaintCaseType.TUTOR_PARENT_FAULT, 2, 0));
        assertMoney(840_000, r.parentRefund());
        assertMoney(260_000, r.tutorPayout());
    }

    @Test
    void onlineForceMajeureRefundsAllUntaughtSessions() {
        Result r = SettlementCalculator.calculate(input(true, ComplaintCaseType.TUTOR_FORCE_MAJEURE, 2, 0));
        assertMoney(1_200_000, r.parentRefund());
        assertMoney(260_000, r.tutorPayout());
    }

    @Test
    void onlineAbandonedRefundsFullTuitionPaysNothingAndLocksTutor() {
        Result r = SettlementCalculator.calculate(input(true, ComplaintCaseType.TUTOR_ABANDONED, 2, 0));
        assertMoney(1_600_000, r.parentRefund());
        assertMoney(0, r.tutorPayout());
        assertTrue(r.lockTutor());
    }

    @Test
    void onlineWithNoSessionsTaughtRefundsAllAndPaysNothing() {
        Result r = SettlementCalculator.calculate(input(true, ComplaintCaseType.PARENT_REQUEST, 0, 0));
        assertMoney(1_120_000, r.parentRefund());
        assertMoney(0, r.tutorPayout());
    }

    @Test
    void onlineAllSessionsTaughtRefundsNothing() {
        Result r = SettlementCalculator.calculate(input(true, ComplaintCaseType.PARENT_REQUEST, 8, 0));
        assertMoney(0, r.parentRefund());
        assertMoney(1_040_000, r.tutorPayout());
    }

    @Test
    void offlineUnpaidFeeIsRecalculatedBySessionsTaught() {
        Result r = SettlementCalculator.calculate(input(false, ComplaintCaseType.PARENT_REQUEST, 2, 0));
        assertMoney(140_000, r.tutorFeeDue());
        assertMoney(0, r.tutorFeeRefund());
        assertMoney(0, r.parentRefund());
    }

    @Test
    void offlinePaidFeeRefundsTheDifferenceToTutor() {
        Result r = SettlementCalculator.calculate(input(false, ComplaintCaseType.PARENT_REQUEST, 2, 560_000));
        assertMoney(140_000, r.tutorFeeDue());
        assertMoney(420_000, r.tutorFeeRefund());
    }

    @Test
    void offlineForceMajeureBehavesLikeParentFault() {
        Result r = SettlementCalculator.calculate(input(false, ComplaintCaseType.TUTOR_FORCE_MAJEURE, 2, 560_000));
        assertMoney(420_000, r.tutorFeeRefund());
    }

    @Test
    void offlineAbandonedKeepsPaidFeeCancelsUnpaidFeeAndLocksTutor() {
        Result paid = SettlementCalculator.calculate(input(false, ComplaintCaseType.TUTOR_ABANDONED, 2, 560_000));
        assertMoney(0, paid.tutorFeeRefund());
        assertMoney(0, paid.tutorFeeDue());
        assertTrue(paid.lockTutor());

        Result unpaid = SettlementCalculator.calculate(input(false, ComplaintCaseType.TUTOR_ABANDONED, 2, 0));
        assertMoney(0, unpaid.tutorFeeDue());
        assertTrue(unpaid.lockTutor());
    }

    @Test
    void trialCaseMovesNoMoney() {
        Result r = SettlementCalculator.calculate(input(true, ComplaintCaseType.TRIAL, 0, 0));
        assertMoney(0, r.parentRefund());
        assertMoney(0, r.tutorPayout());
        assertMoney(0, r.tutorFeeDue());
        assertFalse(r.lockTutor());
    }

    @Test
    void amountsAreRoundedToThousandWithHalfUp() {
        // 3 buổi/tuần, 12 buổi tháng đầu, 150.000đ, đã dạy 1: 70% × 11 × 150.000 = 1.155.000.
        Input in = new Input(true, ComplaintCaseType.PARENT_REQUEST, 3, 1, BigDecimal.valueOf(150_000),
                BigDecimal.valueOf(25), BigDecimal.ZERO);
        Result r = SettlementCalculator.calculate(in);
        assertMoney(1_155_000, r.parentRefund());
        // Công 150.000 trừ phí 25% = 37.500 làm tròn lên 38.000.
        assertMoney(112_000, r.tutorPayout());
    }

    @Test
    void rejectsSessionsTaughtOutsideFirstMonth() {
        AppException tooMany = assertThrows(AppException.class,
                () -> SettlementCalculator.calculate(input(true, ComplaintCaseType.PARENT_REQUEST, 9, 0)));
        assertEquals(ErrorCode.COMPLAINT_SESSIONS_INVALID, tooMany.getErrorCode());
        assertThrows(AppException.class,
                () -> SettlementCalculator.calculate(input(true, ComplaintCaseType.PARENT_REQUEST, -1, 0)));
    }
}
