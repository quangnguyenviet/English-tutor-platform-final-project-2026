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
 * phần dùng để tính luôn bị chặn ở {@code P}. Mọi khoản làm tròn đến đồng.</p>
 */
public final class SettlementCalculator {
    private static final int WEEKS_PER_MONTH = 4;
    private static final BigDecimal ONE_HUNDRED = BigDecimal.valueOf(100);

    private SettlementCalculator() {}

    /**
     * @param online          lớp Online (phụ huynh trả học phí) hay Offline (gia sư trả phí nhận lớp)
     * @param sessionsTaught  số buổi thực tế đã dạy, Nhân viên hỗ trợ chốt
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
     */
    public record Result(
            BigDecimal parentRefund,
            BigDecimal tutorPayout,
            BigDecimal paymentDue,
            BigDecimal tutorFeeRefund) {}

    /** Số buổi học trong tháng đầu của lớp. */
    public static int firstMonthSessions(int sessionsPerWeek) {
        return sessionsPerWeek * WEEKS_PER_MONTH;
    }

    /**
     * Tính 4 khoản tiền (xem {@link Result}) từ số buổi thực tế và khoản thu đã phát hành. Hàm thuần, không ghi DB.
     * Ví dụ giá 200.000, phí 20%, dạy 3 buổi, P = 1.600.000 (online): used = 600.000, công gia sư = 480.000,
     * đã đóng thì hoàn phụ huynh 1.000.000, chưa đóng thì sửa khoản thu còn 600.000.
     */
    public static Result calculate(Input in) {
        // Bước 1: số buổi không được âm.
        if (in.sessionsTaught() < 0) {
            throw new AppException(ErrorCode.COMPLAINT_SESSIONS_INVALID);
        }
        // Bước 2: dạy thử chưa thu tiền -> không có khoản nào để hoàn hay chi.
        if (in.caseType() == ComplaintCaseType.TRIAL) {
            // Chưa thu tiền: chỉ hủy khoản chưa đóng.
            return new Result(BigDecimal.ZERO, BigDecimal.ZERO, null, BigDecimal.ZERO);
        }
        // Bước 3: paid (P) = số tiền đã phát hành; actual (A) = giá buổi x số buổi thực tế.
        BigDecimal paid = in.paymentAmount() == null ? BigDecimal.ZERO : in.paymentAmount();
        boolean hasPayment = in.paymentAmount() != null;
        BigDecimal actual = in.pricePerSession().multiply(BigDecimal.valueOf(in.sessionsTaught()));

        // Bước 4a: lớp ONLINE - phụ huynh trả học phí, trung tâm giữ phí rồi chuyển công cho gia sư.
        if (in.online()) {
            // Giá trị buổi đã dạy, không vượt số đã phát hành (dạy quá cam kết không truy thu thêm).
            BigDecimal used = round(actual).min(paid);
            // Công gia sư = used trừ phần phí trung tâm giữ lại.
            BigDecimal tutorPayout = used.subtract(percentOf(used, in.feePercentage())).max(BigDecimal.ZERO);
            if (!hasPayment) {
                return new Result(BigDecimal.ZERO, tutorPayout, null, BigDecimal.ZERO);
            }
            // Đã đóng: hoàn phụ huynh phần dư P - used. Chưa đóng: sửa khoản thu xuống đúng số đã dạy (paymentDue = used).
            return in.paymentPaid()
                    ? new Result(paid.subtract(used).max(BigDecimal.ZERO), tutorPayout, null, BigDecimal.ZERO)
                    : new Result(BigDecimal.ZERO, tutorPayout, used, BigDecimal.ZERO);
        }

        // Bước 4b: lớp OFFLINE - chỉ có phí nhận lớp của gia sư, không có học phí qua trung tâm.
        if (!hasPayment) {
            return new Result(BigDecimal.ZERO, BigDecimal.ZERO, null, BigDecimal.ZERO);
        }
        // Phí phải nộp theo số buổi thực tế = phí% x A, không vượt số đã phát hành.
        BigDecimal feeDue = percentOf(actual, in.feePercentage()).min(paid);
        // Đã nộp: hoàn gia sư phần nộp dư P - feeDue. Chưa nộp: sửa khoản thu xuống còn feeDue.
        return in.paymentPaid()
                ? new Result(BigDecimal.ZERO, BigDecimal.ZERO, null, paid.subtract(feeDue).max(BigDecimal.ZERO))
                : new Result(BigDecimal.ZERO, BigDecimal.ZERO, feeDue, BigDecimal.ZERO);
    }

    /** value x percent / 100, làm tròn đến đồng. Ví dụ percentOf(600.000, 20) = 120.000. */
    private static BigDecimal percentOf(BigDecimal value, BigDecimal percent) {
        return round(value.multiply(percent).divide(ONE_HUNDRED));
    }

    /** Làm tròn đến đồng, nửa đồng làm tròn lên. */
    private static BigDecimal round(BigDecimal value) {
        return value.setScale(0, RoundingMode.HALF_UP);
    }
}
