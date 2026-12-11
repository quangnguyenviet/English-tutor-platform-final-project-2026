package com.mycompany.englishtutor.module.complaint.service;

import java.time.LocalDate;
import java.util.List;

import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintCaseType;
import com.mycompany.englishtutor.module.complaint.domain.enums.RequestOutcome;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

/**
 * Quy tắc lớp nào được khiếu nại và được chọn tình huống, hướng xử lý nào (Quy định website I.7, II.7).
 *
 * <p>Hàm thuần, dùng chung cho màn chi tiết (để giao diện biết lựa chọn nào hợp lệ) và cho thao tác giải quyết,
 * nên hai phía không lệch nhau.
 */
public final class ComplaintTargetEvaluator {

    private ComplaintTargetEvaluator() {}

    /**
     * @param status         trạng thái lớp: TRIAL, ACTIVE, LOCKED (quá hạn đóng học phí), ...
     * @param online         lớp Online (phụ huynh trả học phí)
     * @param activeFrom     ngày học chính thức, null khi lớp còn dạy thử
     * @param hasClassRequest lớp có đơn "lớp cần gia sư" nên ghép lại được
     * @param parentPaid     phụ huynh đã đóng học phí
     */
    public record ClassState(
            String status, boolean online, LocalDate activeFrom, boolean hasClassRequest, boolean parentPaid) {}

    public record Evaluation(
            boolean windowExpired,
            List<ComplaintCaseType> allowedCases,
            List<RequestOutcome> allowedOutcomes) {}

    /**
     * @param role         vai trò người yêu cầu
     * @param receivedDate ngày nhận yêu cầu (ngày tạo đơn), dùng để tính hạn tháng đầu
     */
    public static Evaluation evaluate(ClassState state, ComplainantRole role, LocalDate receivedDate) {
        List<RequestOutcome> outcomes = state.hasClassRequest()
                ? List.of(RequestOutcome.CANCELLED, RequestOutcome.REMATCH)
                : List.of(RequestOutcome.CANCELLED);

        if (is(state.status(), "TRIAL")) {
            // Lớp online đã thu học phí tuy còn ghi dạy thử thì tính như đã ghép thành công.
            if (state.online() && state.parentPaid()) {
                return new Evaluation(false, firstMonthCases(role), outcomes);
            }
            return new Evaluation(false, List.of(ComplaintCaseType.TRIAL), outcomes);
        }
        if (is(state.status(), "ACTIVE") || is(state.status(), "LOCKED")) {
            boolean expired = isWindowExpired(state.activeFrom(), receivedDate);
            return new Evaluation(expired, expired ? List.of() : firstMonthCases(role), expired ? List.of() : outcomes);
        }
        return new Evaluation(false, List.of(), List.of());
    }

    /** Lớp còn khiếu nại được và hướng xử lý (hủy lớp / ghép lại) hợp lệ; dùng khi tạo hoặc sửa đơn. */
    public static void requireEligible(Evaluation evaluation, RequestOutcome outcome) {
        if (evaluation.windowExpired()) {
            throw new AppException(ErrorCode.COMPLAINT_WINDOW_EXPIRED);
        }
        if (evaluation.allowedCases().isEmpty() || !evaluation.allowedOutcomes().contains(outcome)) {
            throw new AppException(ErrorCode.COMPLAINT_TARGET_NOT_PROCESSABLE);
        }
    }

    /** Kiểm tra tình huống và hướng xử lý Lễ tân chọn khi giải quyết, ném mã lỗi tương ứng khi không hợp lệ. */
    public static void require(Evaluation evaluation, ComplaintCaseType caseType, RequestOutcome outcome) {
        requireEligible(evaluation, outcome);
        if (!evaluation.allowedCases().contains(caseType)) {
            throw new AppException(ErrorCode.COMPLAINT_CASE_INVALID);
        }
    }

    /** Ngày cuối cùng nhận khiếu nại: một tháng kể từ ngày học chính thức, null khi chưa có ngày đó. */
    public static LocalDate windowEnd(LocalDate activeFrom) {
        return activeFrom == null ? null : activeFrom.plusMonths(1);
    }

    public static boolean isWindowExpired(LocalDate activeFrom, LocalDate receivedDate) {
        LocalDate end = windowEnd(activeFrom);
        return end != null && receivedDate.isAfter(end);
    }

    private static List<ComplaintCaseType> firstMonthCases(ComplainantRole role) {
        if (role == ComplainantRole.TUTOR) {
            return List.of(ComplaintCaseType.TUTOR_PARENT_FAULT, ComplaintCaseType.TUTOR_FORCE_MAJEURE);
        }
        return List.of(ComplaintCaseType.PARENT_REQUEST, ComplaintCaseType.TUTOR_ABANDONED);
    }

    private static boolean is(String value, String expected) {
        return expected.equalsIgnoreCase(value);
    }
}
