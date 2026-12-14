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

    private static final int DAY = 86_400;

    @Test
    void firstSuccessesFollowLearningSteps() {
        State state = State.initial();
        for (int expected : new int[] {DAY, 3 * DAY}) {
            var result = scheduler.schedule(state, 4, now);
            assertEquals(expected, result.intervalSeconds());
            state = new State(result.easinessFactor(), result.repetitions(), result.intervalSeconds());
        }
        assertEquals(2, state.repetitions());
    }

    @Test
    void wrongAnswerIsDueImmediately() {
        assertEquals(now, scheduler.schedule(State.initial(), 2, now).nextReview());
    }

    @Test
    void laterSuccessesMultiplyIntervalByEasiness() {
        var result = scheduler.schedule(new State(2.5, 2, 3 * DAY), 5, now);
        assertEquals(8 * DAY, result.intervalSeconds());
        assertEquals(2.6, result.easinessFactor());
        assertEquals(3, result.repetitions());
    }

    @Test
    void easinessChangesOnlyAfterOneDayInterval() {
        assertEquals(2.5, scheduler.schedule(new State(2.5, 0, 60), 5, now).easinessFactor());
        assertEquals(2.6, scheduler.schedule(new State(2.5, 1, DAY), 5, now).easinessFactor());
        assertEquals(2.5, scheduler.schedule(new State(2.5, 1, DAY), 4, now).easinessFactor());
        assertEquals(2.36, scheduler.schedule(new State(2.5, 1, DAY), 3, now).easinessFactor());
    }

    @Test
    void failureResetsRepetitionsKeepsEasinessAndSetsOneMinute() {
        var fast = scheduler.schedule(new State(2.2, 5, 30 * DAY), 1, now);
        var slow = scheduler.schedule(new State(2.2, 5, 30 * DAY), 2, now);
        for (var r : new SpacedRepetitionScheduler.Schedule[] {fast, slow}) {
            assertTrue(r.lapsed());
            assertEquals(0, r.repetitions());
            assertEquals(60, r.intervalSeconds());
            assertEquals(2.2, r.easinessFactor());
        }
    }

    @Test
    void easinessNeverDropsBelowFloor() {
        var result = scheduler.schedule(new State(1.3, 2, 3 * DAY), 3, now);
        assertEquals(1.3, result.easinessFactor());
    }

    @Test
    void intervalIsCappedAt60Days() {
        var result = scheduler.schedule(new State(2.6, 8, 50 * DAY), 5, now);
        assertEquals(60 * DAY, result.intervalSeconds());
    }

    @Test
    void dayStepsAreDueAtMidnightVietnamTime() {
        var result = scheduler.schedule(State.initial(), 4, now);
        // 22:30 ngày 08/11 giờ VN + 1 ngày → 00:00 ngày 09/11 giờ VN.
        assertEquals(OffsetDateTime.parse("2026-11-09T00:00:00+07:00"), result.nextReview());
        assertEquals(DAY, result.intervalSeconds());
    }

    @Test
    void lapseOnExistingCardRestartsLearning() {
        var result = scheduler.lapse(new State(2.3, 4, 20 * DAY), now);
        assertTrue(result.lapsed());
        assertEquals(0, result.repetitions());
        assertEquals(60, result.intervalSeconds());
        assertEquals(2.3, result.easinessFactor());
    }
}
