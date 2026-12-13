package com.mycompany.englishtutor.module.complaint.api.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Lớp bị khiếu nại và các lựa chọn xử lý hợp lệ ở thời điểm hiện tại.
 * Backend tính {@code allowedCases}, {@code allowedOutcomes} bằng cùng quy tắc dùng khi giải quyết.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ComplaintTargetResponse {
    Long classId;
    String className;
    /** TRIAL, ACTIVE, CANCELLED, ... */
    String classStatus;
    String teachingMode;
    boolean online;
    Long classRequestId;
    /** Nhân viên hỗ trợ phụ trách lớp (null khi chưa gán). */
    Long responsibleStaffId;
    String responsibleStaffName;
    /** Người đang xem có quyền giải quyết / từ chối đơn (nhân viên hỗ trợ phụ trách hoặc Admin). */
    boolean canHandle;
    /** Tài khoản nhận tiền gia sư đã lưu trong hồ sơ, dùng điền sẵn khi giải quyết (null khi chưa nhập). */
    String tutorAccountName;
    String tutorBankName;
    String tutorAccountNumber;
    String requestCode;
    String studentName;
    String parentName;
    String parentPhone;
    Long tutorId;
    String tutorName;
    LocalDate activeFrom;
    /** Ngày cuối cùng nhận đơn (một tháng kể từ ngày học chính thức). */
    LocalDate windowEnd;
    boolean windowExpired;
    /** Tài khoản gia sư đã bị khóa. */
    boolean tutorLocked;
    Integer sessionsPerWeek;
    BigDecimal pricePerSession;
    BigDecimal feePercentage;
    /** Số buổi học trong tháng đầu: số buổi/tuần nhân 4. */
    Integer firstMonthSessions;
    /** Số buổi đã ghi nhận trong nhật ký dạy, dùng gợi ý cho Nhân viên hỗ trợ. */
    int loggedSessions;
    /** Trạng thái học phí phụ huynh: UNPAID, PAID, ... hoặc null khi không có. */
    String parentPaymentStatus;
    /** Trạng thái và số tiền phí nhận lớp của gia sư. */
    String tutorFeeStatus;
    BigDecimal tutorFeeAmount;
    List<String> allowedCases;
    List<String> allowedOutcomes;
}
