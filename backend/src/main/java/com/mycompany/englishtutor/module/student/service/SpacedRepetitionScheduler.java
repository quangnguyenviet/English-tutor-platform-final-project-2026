package com.mycompany.englishtutor.module.student.service;

import java.time.OffsetDateTime;
import java.time.ZoneId;

import org.springframework.stereotype.Component;

/**
 * Lịch ôn tập ngắt quãng theo SM-2, sai thì đến hạn ngay để làm lại; đúng thì 1 ngày → 3 ngày,
 * sau đó khoảng cách nhân với EF. Học sinh chỉ trả lời trắc nghiệm nên điểm chất lượng q được suy ra
 * tự động từ đúng/sai và thời gian trả lời. Mốc thời gian luôn do server quyết định.
 */
@Component
public class SpacedRepetitionScheduler {

    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    public static final double INITIAL_EF = 2.5;
    public static final double MIN_EF = 1.3;
    public static final int MAX_INTERVAL_DAYS = 60;
    public static final int DAY_SECONDS = 24 * 60 * 60;
    /** Khoảng cách danh nghĩa của thẻ vừa sai (DB yêu cầu > 0); hạn ôn thực tế là ngay lúc trả lời. */
    private static final int RELEARN_SECONDS = 60;

    /** Khoảng cách của 2 lần đúng đầu tiên (giây). */
    private static final int[] STEPS = {DAY_SECONDS, 3 * DAY_SECONDS};

    private static final int FAST_MS = 3_000;
    private static final int SLOW_MS = 8_000;

    /** Trạng thái SM-2 hiện tại của thẻ; {@code intervalSeconds} = 0 khi chưa ôn lần nào. */
    public record State(double easinessFactor, int repetitions, int intervalSeconds) {
        public static State initial() {
            return new State(INITIAL_EF, 0, 0);
        }
    }

    public record Schedule(
            int quality,
            boolean lapsed,
            double easinessFactor,
            int repetitions,
            int intervalSeconds,
            OffsetDateTime nextReview) {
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
            return build(q, true, state.easinessFactor(), 0, RELEARN_SECONDS, now);
        }
        int interval;
        if (state.repetitions() < STEPS.length) {
            interval = STEPS[state.repetitions()];
        } else {
            long days = Math.round(Math.max(1, state.intervalSeconds() / DAY_SECONDS) * state.easinessFactor());
            interval = (int) Math.min(MAX_INTERVAL_DAYS, days) * DAY_SECONDS;
        }
        // Trả lời lại sau khi vừa sai không làm thẻ "dễ" lên: EF chỉ đổi khi khoảng cách cũ từ 1 ngày.
        double ef = state.intervalSeconds() < DAY_SECONDS
                ? state.easinessFactor()
                : state.easinessFactor() + 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02);
        return build(q, false, ef, state.repetitions() + 1, interval, now);
    }

    /** Câu đã có thẻ mà sai lại trong quiz: tính như quên, học lại từ bước đầu, EF giữ nguyên. */
    public Schedule lapse(State state, OffsetDateTime now) {
        return build(2, true, state.easinessFactor(), 0, RELEARN_SECONDS, now);
    }

    private Schedule build(int q, boolean lapsed, double ef, int repetitions, int interval, OffsetDateTime now) {
        double roundedEf = Math.round(Math.max(MIN_EF, ef) * 100.0) / 100.0;
        // Vừa sai thì đến hạn ngay; còn lại hạn là 00:00 (giờ Việt Nam) của ngày đến hạn.
        OffsetDateTime next = interval < DAY_SECONDS
                ? now
                : now.atZoneSameInstant(ZONE).toLocalDate().plusDays(interval / DAY_SECONDS)
                        .atStartOfDay(ZONE).toOffsetDateTime();
        return new Schedule(q, lapsed, roundedEf, repetitions, interval, next);
    }
}
