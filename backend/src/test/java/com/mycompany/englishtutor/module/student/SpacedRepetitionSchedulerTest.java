package com.mycompany.englishtutor.module.student;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.OffsetDateTime;

import org.junit.jupiter.api.Test;

import com.mycompany.englishtutor.module.student.service.SpacedRepetitionScheduler;
import com.mycompany.englishtutor.module.student.service.SpacedRepetitionScheduler.State;

class SpacedRepetitionSchedulerTest {

    private final SpacedRepetitionScheduler scheduler = new SpacedRepetitionScheduler();
    private final OffsetDateTime now = OffsetDateTime.parse("2026-11-08T22:30:00+07:00");

    @Test
    void mapsCorrectnessAndSpeedToQuality() {
        assertEquals(5, scheduler.quality(true, 2_999));
        assertEquals(4, scheduler.quality(true, 3_000));
        assertEquals(4, scheduler.quality(true, 8_000));
        assertEquals(3, scheduler.quality(true, 8_001));
        assertEquals(1, scheduler.quality(false, 1_000));
        assertEquals(2, scheduler.quality(false, 3_000));
        assertEquals(4, scheduler.quality(true, null));
        assertEquals(2, scheduler.quality(false, null));
    }

    @Test
    void firstTwoSuccessesUseOneThenSixDays() {
        var first = scheduler.schedule(State.initial(), 4, now);
        assertEquals(1, first.intervalDays());
        assertEquals(1, first.repetitions());
        assertEquals(2.5, first.easinessFactor());

        var second = scheduler.schedule(new State(first.easinessFactor(), 1, 1), 4, now);
        assertEquals(6, second.intervalDays());
        assertEquals(2, second.repetitions());
    }

    @Test
    void laterSuccessesMultiplyIntervalByEasiness() {
        var result = scheduler.schedule(new State(2.5, 2, 6), 5, now);
        assertEquals(15, result.intervalDays());
        assertEquals(2.6, result.easinessFactor());
        assertEquals(3, result.repetitions());
    }

    @Test
    void easinessChangesFollowSm2Formula() {
        assertEquals(2.6, scheduler.schedule(State.initial(), 5, now).easinessFactor());
        assertEquals(2.5, scheduler.schedule(State.initial(), 4, now).easinessFactor());
        assertEquals(2.36, scheduler.schedule(State.initial(), 3, now).easinessFactor());
    }

    @Test
    void failureResetsRepetitionsKeepsEasinessAndSetsOneDay() {
        var fast = scheduler.schedule(new State(2.2, 5, 30), 1, now);
        var slow = scheduler.schedule(new State(2.2, 5, 30), 2, now);
        for (var r : new SpacedRepetitionScheduler.Schedule[] {fast, slow}) {
            assertTrue(r.lapsed());
            assertEquals(0, r.repetitions());
            assertEquals(1, r.intervalDays());
            assertEquals(2.2, r.easinessFactor());
        }
    }

    @Test
    void easinessNeverDropsBelowFloor() {
        var result = scheduler.schedule(new State(1.3, 2, 6), 3, now);
        assertEquals(1.3, result.easinessFactor());
    }

    @Test
    void intervalIsCappedAt180Days() {
        var result = scheduler.schedule(new State(2.6, 8, 150), 5, now);
        assertEquals(180, result.intervalDays());
    }

    @Test
    void nextReviewIsMidnightVietnamTimeOfDueDay() {
        var result = scheduler.schedule(State.initial(), 4, now);
        // 22:30 ngày 08/11 giờ VN + 1 ngày → 00:00 ngày 09/11 giờ VN.
        assertEquals(OffsetDateTime.parse("2026-11-09T00:00:00+07:00"), result.nextReview());
        assertEquals(86_400, result.intervalSeconds());
    }

    @Test
    void lapseOnExistingCardResetsToOneDay() {
        var result = scheduler.lapse(new State(2.3, 4, 20), now);
        assertTrue(result.lapsed());
        assertEquals(0, result.repetitions());
        assertEquals(1, result.intervalDays());
        assertEquals(2.3, result.easinessFactor());
    }
}
