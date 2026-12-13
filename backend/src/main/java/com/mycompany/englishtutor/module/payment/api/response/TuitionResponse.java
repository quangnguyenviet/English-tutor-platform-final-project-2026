package com.mycompany.englishtutor.module.payment.api.response;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.util.List;

import lombok.Builder;
import lombok.Getter;

/** Học phí tháng đầu của một lớp Online. {@code token} chỉ trả cho nhân viên hỗ trợ và phụ huynh của lớp. */
@Getter
@Builder(toBuilder = true)
public class TuitionResponse {
    private Long paymentId;
    private Long classId;
    private String className;
    private String studentName;
    private BigDecimal pricePerSession;
    private Integer sessionsPerWeek;
    private BigDecimal amount;
    private String status;
    private OffsetDateTime paidAt;
    private String token;
    /** Gia sư và đề xuất đã chấp nhận của lớp; rỗng với lớp tạo từ yêu cầu nhận lớp. */
    private String tutorName;
    private Integer proposalVersion;
    private OffsetDateTime proposalAcceptedAt;
    private List<ScheduleSlot> scheduleSlots;

    /** Một buổi học cố định trong tuần (1 = Thứ 2 ... 7 = Chủ nhật). */
    public record ScheduleSlot(int dayOfWeek, LocalTime startTime, LocalTime endTime) {}
}
