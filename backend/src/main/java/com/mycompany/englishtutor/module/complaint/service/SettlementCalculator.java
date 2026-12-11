package com.mycompany.englishtutor.module.complaint.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintCaseType;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

/**
 * Tính các khoản tiền khi hủy lớp trong tháng đầu. Không truy cập cơ sở dữ liệu.
 *
 * <p>Gọi {@code P} là khoản đã phát hành (học phí phụ huynh hoặc phí nhận lớp gia sư) và
 * {@code A = số buổi thực tế × giá buổi}. Hệ thống chỉ tính đúng theo số buổi thực tế: phần đã thu dư so với
 * thực tế thì hoàn, chưa thu thì sửa khoản thu về đúng số thực tế. Số buổi thực tế vượt cam kết không truy thu:
 * phần dùng để tính luôn bị chặn ở {@code P}. Mọi khoản làm tròn đến nghìn đồng, nửa nghìn làm tròn lên,
 * giống {@code FeeCalculator}.</p>
 */
public final class SettlementCalculator {
    private static final int WEEKS_PER_MONTH = 4;
    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);
    private static final BigDecimal THOUSAND = BigDecimal.valueOf(1000);

    private SettlementCalculator() {}

    /**
     * @param online          lớp Online (phụ huynh trả học phí) hay Offline (gia sư trả phí nhận lớp)
     * @param sessionsTaught  số buổi thực tế đã dạy, Lễ tân chốt
     * @param pricePerSession học phí mỗi buổi
     * @param feePercentage   tỷ lệ phí nhận lớp, 0 đến 100
     * @param paymentAmount   số tiền khoản thu đã phát hành ({@code P}); null nếu lớp chưa có khoản thu
     * @param paymentPaid     khoản thu đã được đóng
     */
    public record Input(
            boolean online,
            ComplaintCaseType caseType,
            int sessionsTaught,
            BigDecimal pricePerSession,
            BigDecimal feePercentage,
            BigDecimal paymentAmount,
            boolean paymentPaid) {}

    /**
     * @param parentRefund   tiền trung tâm hoàn cho phụ huynh (Online, đã đóng)
     * @param tutorPayout    công gia sư sau khi trừ phí (Online)
     * @param paymentDue     số khoản thu phải đóng sau khi tính lại khi chưa đóng; 0 nghĩa là hủy khoản thu;
     *                       null khi khoản thu đã đóng hoặc không có
     * @param tutorFeeRefund tiền trung tâm hoàn cho gia sư vì đã nộp nhiều hơn mức phải nộp (Offline, đã nộp)
     * @param lockTutor      gia sư bỏ dạy, cần khóa tài khoản
     */
    public record Result(
            BigDecimal parentRefund,
            BigDecimal tutorPayout,
            BigDecimal paymentDue,
            BigDecimal tutorFeeRefund,
            boolean lockTutor) {}

    /** Số buổi học trong tháng đầu của lớp. */
    public static int firstMonthSessions(int sessionsPerWeek) {
        return sessionsPerWeek * WEEKS_PER_MONTH;
    }

    public static Result calculate(Input in) {
        if (in.sessionsTaught() < 0) {
            throw new AppException(ErrorCode.COMPLAINT_SESSIONS_INVALID);
        }
        if (in.caseType() == ComplaintCaseType.TRIAL) {
            // Chưa thu tiền: chỉ hủy khoản chưa đóng.
            return new Result(BigDecimal.ZERO, BigDecimal.ZERO, null, BigDecimal.ZERO, false);
        }
        boolean abandoned = in.caseType() == ComplaintCaseType.TUTOR_ABANDONED;
        BigDecimal paid = in.paymentAmount() == null ? BigDecimal.ZERO : in.paymentAmount();
        boolean hasPayment = in.paymentAmount() != null;
        BigDecimal actual = in.pricePerSession().multiply(BigDecimal.valueOf(in.sessionsTaught()));

        if (in.online()) {
            // Giá trị buổi đã dạy, không vượt số đã phát hành.
            BigDecimal used = abandoned ? BigDecimal.ZERO : round(actual).min(paid);
            BigDecimal tutorPayout = abandoned ? BigDecimal.ZERO
                    : used.subtract(percentOf(used, in.feePercentage())).max(BigDecimal.ZERO);
            if (!hasPayment) {
                return new Result(BigDecimal.ZERO, tutorPayout, null, BigDecimal.ZERO, abandoned);
            }
            return in.paymentPaid()
                    ? new Result(paid.subtract(used).max(BigDecimal.ZERO), tutorPayout, null, BigDecimal.ZERO,
                            abandoned)
                    : new Result(BigDecimal.ZERO, tutorPayout, used, BigDecimal.ZERO, abandoned);
        }

        // Offline: chỉ có phí nhận lớp của gia sư.
        if (!hasPayment) {
            return new Result(BigDecimal.ZERO, BigDecimal.ZERO, null, BigDecimal.ZERO, abandoned);
        }
        // Gia sư tự ý bỏ dạy: không hoàn phí đã nộp, chưa nộp thì hủy khoản phí.
        if (abandoned) {
            return new Result(BigDecimal.ZERO, BigDecimal.ZERO, in.paymentPaid() ? null : BigDecimal.ZERO,
                    BigDecimal.ZERO, true);
        }
        BigDecimal feeDue = percentOf(actual, in.feePercentage()).min(paid);
        return in.paymentPaid()
                ? new Result(BigDecimal.ZERO, BigDecimal.ZERO, null, paid.subtract(feeDue).max(BigDecimal.ZERO), false)
                : new Result(BigDecimal.ZERO, BigDecimal.ZERO, feeDue, BigDecimal.ZERO, false);
    }

    private static BigDecimal percentOf(BigDecimal value, BigDecimal percent) {
        return round(value.multiply(percent).divide(ONE_HUNDRED));
    }

    private static BigDecimal round(BigDecimal value) {
        return value.divide(THOUSAND, 0, RoundingMode.HALF_UP).multiply(THOUSAND);
    }
}
