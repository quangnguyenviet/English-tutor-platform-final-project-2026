package com.mycompany.englishtutor.module.complaint.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.mycompany.englishtutor.module.complaint.service.SessionCounter.Slot;
import com.mycompany.englishtutor.module.complaint.service.SessionCounter.SlotException;

/** Lịch thứ Hai (slot 1) và thứ Năm (slot 2) 18:00-19:00, học chính thức từ thứ Hai 02/11/2026. */
class SessionCounterTest {
    private static final LocalDate START = LocalDate.of(2026, 11, 2);
    private static final LocalDate LONG_AGO = LocalDate.of(2026, 1, 1);
    private static final LocalTime END = LocalTime.of(19, 0);
    private static final List<Slot> SLOTS = List.of(
            new Slot(1, 1, END, LONG_AGO, null),
            new Slot(2, 4, END, LONG_AGO, null));

    private static LocalDateTime at(int day, int hour) {
        return LocalDateTime.of(2026, 11, day, hour, 0);
    }

    @Test
    void countsEveryScheduledDayThatHasEnded() {
        // Thứ Hai 2, 9, 16 và thứ Năm 5, 12; buổi tối 16/11 đã kết thúc lúc 20:00.
        assertEquals(5, SessionCounter.count(SLOTS, List.of(), START, at(16, 20)));
    }

    @Test
    void todaysSessionCountsOnlyAfterItEnds() {
        assertEquals(4, SessionCounter.count(SLOTS, List.of(), START, at(16, 18)));
    }

    @Test
    void cancelledSessionIsNotCounted() {
        List<SlotException> cancelled = List.of(new SlotException(2, LocalDate.of(2026, 11, 12), false, null, null));
        assertEquals(4, SessionCounter.count(SLOTS, cancelled, START, at(16, 20)));
    }

    @Test
    void rescheduledSessionCountsOnItsNewDateOnceItHasEnded() {
        List<SlotException> moved = List.of(
                new SlotException(1, LocalDate.of(2026, 11, 16), true, LocalDate.of(2026, 11, 17), LocalTime.of(21, 0)));
        // Buổi thứ Hai 16/11 dời sang 17/11 21:00, chưa diễn ra lúc 16/11 20:00.
        assertEquals(4, SessionCounter.count(SLOTS, moved, START, at(16, 20)));
        assertEquals(5, SessionCounter.count(SLOTS, moved, START, at(17, 22)));
    }

    @Test
    void sessionsBeforeOfficialStartAreNotCounted() {
        assertEquals(0, SessionCounter.count(SLOTS, List.of(), START, at(2, 10)));
    }

    @Test
    void scheduleOnlyCountsInsideItsValidityRange() {
        List<Slot> changed = List.of(
                new Slot(1, 1, END, LONG_AGO, LocalDate.of(2026, 11, 8)),
                new Slot(3, 3, END, LocalDate.of(2026, 11, 9), null));
        // Thứ Hai chỉ 2/11; từ 9/11 đổi sang thứ Tư: 11/11 và 25/11 không tới, nên chỉ 11/11 và 18/11.
        assertEquals(3, SessionCounter.count(changed, List.of(), START, at(18, 20)));
    }
}
