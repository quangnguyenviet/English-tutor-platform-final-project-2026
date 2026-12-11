package com.mycompany.englishtutor.module.complaint.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;

import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintCaseType;
import com.mycompany.englishtutor.module.complaint.service.SettlementCalculator.Input;
import com.mycompany.englishtutor.module.complaint.service.SettlementCalculator.Result;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

/** Lớp 2 buổi/tuần (8 buổi tháng đầu), 200.000đ/buổi, phí 35%: học phí 1.600.000đ, phí nhận lớp 560.000đ. */
class SettlementCalculatorTest {
    private static final BigDecimal PRICE = BigDecimal.valueOf(200_000);
    private static final BigDecimal FEE = BigDecimal.valueOf(35);
    private static final long TUITION = 1_600_000;
    private static final long TUTOR_FEE = 560_000;

    private static Input online(ComplaintCaseType type, int taught, boolean paid) {
        return new Input(true, type, taught, PRICE, FEE, BigDecimal.valueOf(TUITION), paid);
    }

    private static Input offline(ComplaintCaseType type, int taught, boolean paid) {
        return new Input(false, type, taught, PRICE, FEE, BigDecimal.valueOf(TUTOR_FEE), paid);
    }

    private static void assertMoney(long expected, BigDecimal actual) {
        assertEquals(0, BigDecimal.valueOf(expected).compareTo(actual), "expected " + expected + " but was " + actual);
    }

    @Test
    void onlinePaidRefundsTheDifferenceBetweenPaidAndActualAndPaysTutorNet() {
        Result r = SettlementCalculator.calculate(online(ComplaintCaseType.PARENT_REQUEST, 2, true));
        assertMoney(1_200_000, r.parentRefund());
        assertMoney(260_000, r.tutorPayout());
        assertNull(r.paymentDue());
        assertFalse(r.lockTutor());
    }

    @Test
    void onlineEveryCaseExceptAbandonedIsCalculatedTheSame() {
        for (ComplaintCaseType type : new ComplaintCaseType[] {ComplaintCaseType.PARENT_REQUEST,
                ComplaintCaseType.TUTOR_PARENT_FAULT, ComplaintCaseType.TUTOR_FORCE_MAJEURE}) {
            Result r = SettlementCalculator.calculate(online(type, 2, true));
            assertMoney(1_200_000, r.parentRefund());
            assertMoney(260_000, r.tutorPayout());
        }
    }

    @Test
    void onlineAbandonedRefundsFullTuitionPaysNothingAndLocksTutor() {
        Result r = SettlementCalculator.calculate(online(ComplaintCaseType.TUTOR_ABANDONED, 2, true));
        assertMoney(1_600_000, r.parentRefund());
        assertMoney(0, r.tutorPayout());
        assertTrue(r.lockTutor());
    }

    @Test
    void onlineWithNoSessionsTaughtRefundsAllAndPaysNothing() {
        Result r = SettlementCalculator.calculate(online(ComplaintCaseType.PARENT_REQUEST, 0, true));
        assertMoney(1_600_000, r.parentRefund());
        assertMoney(0, r.tutorPayout());
    }

    @Test
    void onlineAllSessionsTaughtRefundsNothing() {
        Result r = SettlementCalculator.calculate(online(ComplaintCaseType.PARENT_REQUEST, 8, true));
        assertMoney(0, r.parentRefund());
        assertMoney(1_040_000, r.tutorPayout());
    }

    @Test
    void onlineSessionsBeyondWhatWasPaidAreNotChargedAgain() {
        Result r = SettlementCalculator.calculate(online(ComplaintCaseType.PARENT_REQUEST, 10, true));
        assertMoney(0, r.parentRefund());
        assertMoney(1_040_000, r.tutorPayout());
    }

    @Test
    void onlineUnpaidTuitionIsRecalculatedToActualSessions() {
        Result r = SettlementCalculator.calculate(online(ComplaintCaseType.PARENT_REQUEST, 2, false));
        assertMoney(400_000, r.paymentDue());
        assertMoney(260_000, r.tutorPayout());
        assertMoney(0, r.parentRefund());
    }

    @Test
    void onlineUnpaidAbandonedCancelsTuition() {
        Result r = SettlementCalculator.calculate(online(ComplaintCaseType.TUTOR_ABANDONED, 2, false));
        assertMoney(0, r.paymentDue());
        assertMoney(0, r.tutorPayout());
        assertTrue(r.lockTutor());
    }

    @Test
    void offlineUnpaidFeeIsRecalculatedBySessionsTaught() {
        Result r = SettlementCalculator.calculate(offline(ComplaintCaseType.PARENT_REQUEST, 2, false));
        assertMoney(140_000, r.paymentDue());
        assertMoney(0, r.tutorFeeRefund());
        assertMoney(0, r.parentRefund());
    }

    @Test
    void offlinePaidFeeRefundsTheDifferenceToTutor() {
        Result r = SettlementCalculator.calculate(offline(ComplaintCaseType.PARENT_REQUEST, 2, true));
        assertNull(r.paymentDue());
        assertMoney(420_000, r.tutorFeeRefund());
    }

    @Test
    void offlineForceMajeureBehavesLikeParentFault() {
        Result r = SettlementCalculator.calculate(offline(ComplaintCaseType.TUTOR_FORCE_MAJEURE, 2, true));
        assertMoney(420_000, r.tutorFeeRefund());
    }

    @Test
    void offlineAbandonedKeepsPaidFeeCancelsUnpaidFeeAndLocksTutor() {
        Result paid = SettlementCalculator.calculate(offline(ComplaintCaseType.TUTOR_ABANDONED, 2, true));
        assertMoney(0, paid.tutorFeeRefund());
        assertNull(paid.paymentDue());
        assertTrue(paid.lockTutor());

        Result unpaid = SettlementCalculator.calculate(offline(ComplaintCaseType.TUTOR_ABANDONED, 2, false));
        assertMoney(0, unpaid.paymentDue());
        assertTrue(unpaid.lockTutor());
    }

    @Test
    void trialCaseMovesNoMoney() {
        Result r = SettlementCalculator.calculate(online(ComplaintCaseType.TRIAL, 0, false));
        assertMoney(0, r.parentRefund());
        assertMoney(0, r.tutorPayout());
        assertNull(r.paymentDue());
        assertFalse(r.lockTutor());
    }

    @Test
    void classWithoutPaymentHasNothingToRefundButStillComputesTutorPayout() {
        Input in = new Input(true, ComplaintCaseType.PARENT_REQUEST, 2, PRICE, FEE, null, false);
        Result r = SettlementCalculator.calculate(in);
        assertMoney(0, r.parentRefund());
        assertNull(r.paymentDue());
    }

    @Test
    void amountsAreRoundedToThousandWithHalfUp() {
        // 3 buổi/tuần, 12 buổi tháng đầu, 150.000đ: đã đóng 1.800.000đ, đã dạy 1 buổi, phí 25%.
        Input in = new Input(true, ComplaintCaseType.PARENT_REQUEST, 1, BigDecimal.valueOf(150_000),
                BigDecimal.valueOf(25), BigDecimal.valueOf(1_800_000), true);
        Result r = SettlementCalculator.calculate(in);
        assertMoney(1_650_000, r.parentRefund());
        // Công 150.000 trừ phí 25% = 37.500 làm tròn lên 38.000.
        assertMoney(112_000, r.tutorPayout());
    }

    @Test
    void rejectsNegativeSessionsTaught() {
        AppException ex = assertThrows(AppException.class,
                () -> SettlementCalculator.calculate(online(ComplaintCaseType.PARENT_REQUEST, -1, true)));
        assertEquals(ErrorCode.COMPLAINT_SESSIONS_INVALID, ex.getErrorCode());
    }
}
