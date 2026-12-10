package com.mycompany.englishtutor.module.student.service;

import java.time.OffsetDateTime;
import java.time.ZoneId;

import org.springframework.stereotype.Component;

/**
 * Lịch ôn tập ngắt quãng theo SM-2. Học sinh chỉ trả lời trắc nghiệm nên điểm chất lượng q
 * được suy ra tự động từ đúng/sai và thời gian trả lời. Mốc thời gian luôn do server quyết định.
 */
@Component
public class SpacedRepetitionScheduler {

    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    public static final double INITIAL_EF = 2.5;
    public static final double MIN_EF = 1.3;
    public static final int MAX_INTERVAL_DAYS = 180;

    private static final int FAST_MS = 3_000;
    private static final int SLOW_MS = 8_000;

    /** Trạng thái SM-2 hiện tại của thẻ; {@code intervalDays} = 0 khi chưa ôn lần nào. */
    public record State(double easinessFactor, int repetitions, int intervalDays) {
        public static State initial() {
            return new State(INITIAL_EF, 0, 0);
        }
    }

    public record Schedule(
            int quality,
            boolean lapsed,
            double easinessFactor,
            int repetitions,
            int intervalDays,
            OffsetDateTime nextReview) {

        public int intervalSeconds() {
            return intervalDays * 24 * 60 * 60;
        }
    }

    /**
     * Đúng &lt; 3 giây → 5; 3–8 giây → 4; &gt; 8 giây → 3.
     * Sai &lt; 3 giây (đoán nhanh) → 1; sai sau khi suy nghĩ → 2.
     * Không có thời gian (null) coi như mức trung bình.
     */
    public int quality(boolean correct, Integer responseMs) {
        if (correct) {
            if (responseMs == null) return 4;
            if (responseMs < FAST_MS) return 5;
            return responseMs <= SLOW_MS ? 4 : 3;
        }
        return responseMs != null && responseMs < FAST_MS ? 1 : 2;
    }

    public Schedule schedule(State state, int quality, OffsetDateTime now) {
        int q = Math.max(0, Math.min(5, quality));
        if (q < 3) {
            return build(q, true, state.easinessFactor(), 0, 1, now);
        }
        int interval = switch (state.repetitions()) {
            case 0 -> 1;
            case 1 -> 6;
            default -> (int) Math.round(Math.max(1, state.intervalDays()) * state.easinessFactor());
        };
        double ef = state.easinessFactor() + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
        return build(q, false, ef, state.repetitions() + 1, interval, now);
    }

    /** Câu đã có thẻ mà sai lại trong quiz: tính như quên (n=0, I=1), EF giữ nguyên. */
    public Schedule lapse(State state, OffsetDateTime now) {
        return build(2, true, state.easinessFactor(), 0, 1, now);
    }

    private Schedule build(int q, boolean lapsed, double ef, int repetitions, int interval, OffsetDateTime now) {
        double roundedEf = Math.round(Math.max(MIN_EF, ef) * 100.0) / 100.0;
        int days = Math.max(1, Math.min(MAX_INTERVAL_DAYS, interval));
        // Hạn ôn là 00:00 (giờ Việt Nam) của ngày đến hạn để thẻ hiện từ đầu ngày.
        OffsetDateTime next = now.atZoneSameInstant(ZONE).toLocalDate().plusDays(days)
                .atStartOfDay(ZONE).toOffsetDateTime();
        return new Schedule(q, lapsed, roundedEf, repetitions, days, next);
    }
}
