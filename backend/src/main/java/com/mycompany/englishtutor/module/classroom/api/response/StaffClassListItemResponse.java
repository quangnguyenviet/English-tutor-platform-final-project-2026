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

/** Một lớp trong danh sách "Quản lý lớp học" của admin/lễ tân. */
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
}
