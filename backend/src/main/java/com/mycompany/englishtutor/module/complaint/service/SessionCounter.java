package com.mycompany.englishtutor.module.complaint.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

/**
 * Đếm số buổi đã học thực tế của một lớp theo lịch học cố định, từ ngày học chính thức đến hiện tại.
 * Buổi bị hủy không tính, buổi dời tính ở ngày mới, buổi trong hôm nay chỉ tính khi đã kết thúc.
 * Chỉ là gợi ý ban đầu cho Nhân viên hỗ trợ, người chốt số buổi sau khi xác nhận với gia sư và phụ huynh.
 */
@Component
@RequiredArgsConstructor
public class SessionCounter {

    /** Một ca học cố định; {@code dayOfWeek} theo ISO (1 = thứ Hai, 7 = Chủ nhật). */
    public record Slot(long id, int dayOfWeek, LocalTime endTime, LocalDate validFrom, LocalDate validTo) {}

    /** Ngoại lệ của một ca vào một ngày: hủy hoặc dời sang ngày khác. */
    public record SlotException(long slotId, LocalDate date, boolean rescheduled, LocalDate newDate, LocalTime newEndTime) {}

    private final JdbcTemplate jdbcTemplate;

    /** 0 khi lớp chưa có ngày học chính thức. */
    public int count(Long classId, LocalDate activeFrom, LocalDateTime now) {
        if (activeFrom == null) {
            return 0;
        }
        List<Slot> slots = jdbcTemplate.query(
                "SELECT id, day_of_week, end_time, valid_from, valid_to FROM class_schedules WHERE class_id = ?",
                (rs, i) -> new Slot(rs.getLong("id"), rs.getInt("day_of_week"), rs.getObject("end_time", LocalTime.class),
                        rs.getObject("valid_from", LocalDate.class), rs.getObject("valid_to", LocalDate.class)),
                classId);
        List<SlotException> exceptions = jdbcTemplate.query(
                """
                SELECT schedule_id, exception_date, exception_type, new_date, new_end_time
                FROM schedule_exceptions WHERE class_id = ?
                """,
                (rs, i) -> new SlotException(rs.getLong("schedule_id"), rs.getObject("exception_date", LocalDate.class),
                        "RESCHEDULED".equals(rs.getString("exception_type")),
                        rs.getObject("new_date", LocalDate.class), rs.getObject("new_end_time", LocalTime.class)),
                classId);
        return count(slots, exceptions, activeFrom, now);
    }

    /**
     * Bước 2 (hàm thuần, dễ viết test): với mỗi ca cố định, duyệt từng ngày từ activeFrom đến hôm nay.
     * - Bỏ ngày khác thứ của ca, hoặc nằm ngoài khoảng hiệu lực validFrom..validTo của ca.
     * - Ngày không có ngoại lệ: tính 1 buổi nếu ca đã kết thúc (ngày trong quá khứ, hoặc hôm nay mà giờ kết thúc đã qua).
     * - Ngày có ngoại lệ hủy: không tính. Ngoại lệ dời: tính ở ngày mới (không trước activeFrom) với giờ kết thúc mới nếu có.
     * Khóa tra ngoại lệ là "id ca _ ngày gốc" để tìm nhanh.
     */
    static int count(List<Slot> slots, List<SlotException> exceptions, LocalDate activeFrom, LocalDateTime now) {
        Map<String, SlotException> byDay = new HashMap<>();
        for (SlotException ex : exceptions) {
            byDay.put(ex.slotId() + "_" + ex.date(), ex);
        }
        int total = 0;
        for (Slot slot : slots) {
            for (LocalDate date = activeFrom; !date.isAfter(now.toLocalDate()); date = date.plusDays(1)) {
                if (date.getDayOfWeek().getValue() != slot.dayOfWeek() || date.isBefore(slot.validFrom())
                        || (slot.validTo() != null && date.isAfter(slot.validTo()))) {
                    continue;
                }
                SlotException ex = byDay.get(slot.id() + "_" + date);
                if (ex == null) {
                    total += ended(date, slot.endTime(), now) ? 1 : 0;
                } else if (ex.rescheduled() && ex.newDate() != null && !ex.newDate().isBefore(activeFrom)) {
                    LocalTime end = ex.newEndTime() != null ? ex.newEndTime() : slot.endTime();
                    total += ended(ex.newDate(), end, now) ? 1 : 0;
                }
            }
        }
        return total;
    }

    /** Ca đã học xong chưa: ngày trước hôm nay là xong; đúng hôm nay thì giờ kết thúc không được sau giờ hiện tại. */
    private static boolean ended(LocalDate date, LocalTime end, LocalDateTime now) {
        return date.isBefore(now.toLocalDate()) || (date.isEqual(now.toLocalDate()) && !end.isAfter(now.toLocalTime()));
    }
}
