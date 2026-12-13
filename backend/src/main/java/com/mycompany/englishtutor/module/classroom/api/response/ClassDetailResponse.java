package com.mycompany.englishtutor.module.classroom.api.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Chi tiết lớp học của gia sư, gồm buổi dạy thử (nếu đã thiết lập). */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ClassDetailResponse {
    Long classId;
    String className;
    String status;
    String teachingMode;
    BigDecimal pricePerSession;
    LocalDate activeFrom;
    OffsetDateTime createdAt;
    String studentName;
    String school;
    String grade;
    String learningGoal;
    TrialSessionResponse trialSession;

    /** Thỏa thuận lúc nhận lớp (classes, contracts, class_requests); null nếu lớp không có nguồn tương ứng. */
    Integer sessionsPerWeek;
    String classType;
    LocalDate startDate;
    /** Địa chỉ ghi trong tin đăng, mở khóa cho lớp tại nhà tạo từ tin; chat trực tiếp chỉ mở khóa SĐT. */
    String learningAddress;
    String classRequirement;
    String contractNote;

    /** Kết quả báo cáo dạy thử mới nhất của gia sư (trial_reports, V31): SUCCESS | FAILED, null nếu chưa báo cáo. */
    String trialReportOutcome;

    /** Lý do báo cáo (bắt buộc khi FAILED). */
    String trialReportNote;

    /** Thời điểm gia sư gửi báo cáo dạy thử mới nhất. */
    OffsetDateTime trialReportAt;

    /** Thông tin phụ huynh của học sinh (students.parent_id → parents); không lấy địa chỉ trong hồ sơ. */
    /** Dạy thử thất bại đã được nhân viên hỗ trợ xác nhận: SĐT và địa chỉ bị khóa với gia sư. */
    boolean contactLocked;
    String parentName;
    String parentPhone;
    String parentEmail;
    /** Phường/xã, tỉnh/thành của đơn tìm gia sư; null với lớp từ chat trực tiếp. */
    String parentAddress;

    /** Ca dạy cố định trong tuần (rỗng nếu chưa chốt lịch). */
    List<ScheduleInfo> schedules;

    /** Lớp đã có lịch dạy cố định chưa (để FE quyết định banner "Thiết lập lịch"). */
    boolean hasSchedules;

    /** Các ngày đã có nhật ký dạy học (teaching_logs) — V16, FE render điểm "đã dạy" trên lưới. */
    List<LocalDate> sessionDates;

    /** Ca của hôm nay theo lịch cố định (FE dùng đánh dấu "hôm nay" trên lưới tuần). */
    List<ScheduleSlot> todaySlots;

    /** Ca của một thứ trong tuần (không kèm khoảng hiệu lực, chỉ khung giờ cho hôm nay). */
    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @FieldDefaults(level = AccessLevel.PRIVATE)
    public static class ScheduleSlot {
        Integer dayOfWeek;
        LocalTime startTime;
        LocalTime endTime;
    }
}
