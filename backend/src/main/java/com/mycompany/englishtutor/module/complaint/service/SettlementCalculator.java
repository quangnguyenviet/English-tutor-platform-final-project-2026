package com.mycompany.englishtutor.module.complaint.service;

import java.math.BigDecimal;
import java.math.RoundingMode;

import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintCaseType;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

/**
 * Tính các khoản tiền khi hủy lớp hoặc ghép lại gia sư trong tháng đầu. Không truy cập cơ sở dữ liệu.
 *
 * <p>Học phí tháng đầu = số buổi/tuần × 4 × giá buổi. Mọi khoản làm tròn đến nghìn đồng, nửa nghìn làm tròn lên,
 * giống {@code FeeCalculator} và cách tính khoản chi cho gia sư.</p>
 */
public final class SettlementCalculator {
    private static final int WEEKS_PER_MONTH = 4;
    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);
    private static final BigDecimal THOUSAND = BigDecimal.valueOf(1000);
    /** Tỷ lệ hoàn cho phụ huynh với số buổi chưa học khi phụ huynh yêu cầu hoặc có lỗi. */
    private static final BigDecimal PARENT_FAULT_REFUND_PERCENT = BigDecimal.valueOf(70);

    private SettlementCalculator() {}

    /**
     * @param online          lớp Online (phụ huynh trả học phí) hay Offline (gia sư trả phí nhận lớp)
     * @param sessionsPerWeek số buổi mỗi tuần của lớp
     * @param sessionsTaught  số buổi đã dạy do lễ tân nhập, từ 0 đến số buổi tháng đầu
     * @param pricePerSession học phí mỗi buổi
     * @param feePercentage   tỷ lệ phí nhận lớp gia sư phải trả, 0 đến 100
     * @param tutorFeePaid    phí nhận lớp gia sư đã nộp (0 nếu chưa nộp hoặc lớp Online)
     */
    public record Input(
            boolean online,
            ComplaintCaseType caseType,
            int sessionsPerWeek,
            int sessionsTaught,
            BigDecimal pricePerSession,
            BigDecimal feePercentage,
            BigDecimal tutorFeePaid) {}

    /**
     * @param parentRefund   tiền trung tâm hoàn cho phụ huynh (Online)
     * @param tutorPayout    tiền trung tâm trả công cho gia sư (Online)
     * @param tutorFeeDue    phí nhận lớp gia sư phải nộp theo số buổi đã dạy (Offline); khoản chưa nộp đổi về số này
     * @param tutorFeeRefund tiền trung tâm hoàn cho gia sư vì đã nộp nhiều hơn mức phải nộp (Offline)
     * @param lockTutor      gia sư bỏ dạy, cần khóa tài khoản
     */
    public record Result(
            BigDecimal parentRefund,
            BigDecimal tutorPayout,
            BigDecimal tutorFeeDue,
            BigDecimal tutorFeeRefund,
            boolean lockTutor) {}

    /** Số buổi học trong tháng đầu của lớp. */
    public static int firstMonthSessions(int sessionsPerWeek) {
        return sessionsPerWeek * WEEKS_PER_MONTH;
    }

    public static Result calculate(Input in) {
        int total = firstMonthSessions(in.sessionsPerWeek());
        if (in.sessionsTaught() < 0 || in.sessionsTaught() > total) {
            throw new AppException(ErrorCode.COMPLAINT_SESSIONS_INVALID);
        }
        boolean abandoned = in.caseType() == ComplaintCaseType.TUTOR_ABANDONED;
        BigDecimal price = in.pricePerSession();
        BigDecimal taughtValue = price.multiply(BigDecimal.valueOf(in.sessionsTaught()));
        BigDecimal untaughtValue = price.multiply(BigDecimal.valueOf(total - in.sessionsTaught()));
        BigDecimal paid = in.tutorFeePaid() == null ? BigDecimal.ZERO : in.tutorFeePaid();

        if (in.caseType() == ComplaintCaseType.TRIAL) {
            // Chưa thu tiền: chỉ hủy khoản chưa đóng.
            return new Result(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, false);
        }

        if (in.online()) {
            BigDecimal parentRefund;
            BigDecimal tutorPayout = BigDecimal.ZERO;
            if (abandoned) {
                parentRefund = round(price.multiply(BigDecimal.valueOf(total)));
            } else {
                parentRefund = in.caseType() == ComplaintCaseType.TUTOR_FORCE_MAJEURE
                        ? round(untaughtValue)
                        : round(untaughtValue.multiply(PARENT_FAULT_REFUND_PERCENT).divide(ONE_HUNDRED));
                BigDecimal fee = percentOf(taughtValue, in.feePercentage());
                tutorPayout = round(taughtValue).subtract(fee).max(BigDecimal.ZERO);
            }
            return new Result(parentRefund, tutorPayout, BigDecimal.ZERO, BigDecimal.ZERO, abandoned);
        }

        if (abandoned) {
            // Gia sư tự ý bỏ dạy: không hoàn phí đã nộp, chưa nộp thì hủy khoản phí.
            return new Result(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, true);
        }
        BigDecimal feeDue = percentOf(taughtValue, in.feePercentage());
        BigDecimal refund = paid.subtract(feeDue).max(BigDecimal.ZERO);
        return new Result(BigDecimal.ZERO, BigDecimal.ZERO, feeDue, refund, false);
    }

    private static BigDecimal percentOf(BigDecimal value, BigDecimal percent) {
        return round(value.multiply(percent).divide(ONE_HUNDRED));
    }

    private static BigDecimal round(BigDecimal value) {
        return value.divide(THOUSAND, 0, RoundingMode.HALF_UP).multiply(THOUSAND);
    }
}
