package com.mycompany.englishtutor.module.classroom.api.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Một lớp trong danh sách "Quản lý lớp học" của admin/nhân viên hỗ trợ. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class StaffClassListItemResponse {
    Long classId;
    String className;
    String status;
    String teachingMode;
    BigDecimal pricePerSession;
    String studentName;
    String tutorName;
    OffsetDateTime createdAt;
    LocalDate activeFrom;
    LocalDate trialDate;
    LocalTime trialStartTime;
    LocalTime trialEndTime;
    boolean hasTrialReport;
    /** Kết quả báo cáo còn hiệu lực: SUCCESS | FAILED, null nếu chưa báo hoặc đã bị bác. */
    String trialReportOutcome;
    /** Học phí phụ huynh: AWAITING_APPROVAL | UNPAID | PENDING | PAID; null nếu lớp không thu. */
    String tuitionStatus;
    Integer sessionsPerWeek;
    Long classRequestId;
    /** Lịch cố định hàng tuần, ví dụ "T2 18:00-19:30, T5 18:00-19:30". */
    String scheduleSummary;

    /** Liên hệ hiển thị trong chi tiết lớp. */
    String studentPhone;
    String tutorPhone;
    String parentName;
    String parentPhone;
    /** Địa điểm học (lớp tại nhà): ưu tiên địa điểm dạy thử, sau đó địa chỉ trong đơn. */
    String address;

    /**
     * Trạng thái con của lớp đang dạy thử: NOT_REPORTED (chưa báo cáo), LATE (quá 24 giờ sau buổi dạy thử
     * chưa báo cáo), AWAITING (chờ nhân viên hỗ trợ xác nhận báo cáo), TUITION (chờ phụ huynh đóng học phí).
     */
    String trialState;
    String trialReportNote;
    OffsetDateTime trialReportAt;
    /** Việc "dạy thử thất bại" còn mở của lớp (dùng cho ghép lại / hủy lớp / yêu cầu báo lại). */
    Long openTaskId;

    /** Lớp đã hủy: thời điểm hủy, lý do, và giai đoạn bị hủy (TRIAL | ACTIVE). */
    OffsetDateTime cancelledAt;
    String cancelReason;
    String cancelStage;
}
