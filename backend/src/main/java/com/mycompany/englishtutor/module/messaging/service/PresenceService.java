package com.mycompany.englishtutor.module.messaging.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.stereotype.Service;

/**
 * Trạng thái online của người dùng: trình duyệt ping định kỳ khi đang mở web, quá {@link #TIMEOUT} không ping
 * thì coi là offline. Chỉ lưu trong bộ nhớ (khởi động lại backend thì mọi người ping lại sau tối đa 30 giây).
 */
@Service
public class PresenceService {

    static final Duration TIMEOUT = Duration.ofSeconds(70);

    private final Map<Long, Instant> lastSeen = new ConcurrentHashMap<>();
    private final Clock clock;

    public PresenceService() {
        this(Clock.systemUTC());
    }

    PresenceService(Clock clock) {
        this.clock = clock;
    }

    /** Ghi thời điểm thấy người dùng lần cuối (gọi mỗi khi trình duyệt ping, khoảng 30 giây/lần). */
    public void ping(Long userId) {
        lastSeen.put(userId, clock.instant());
    }

    /**
     * Online nếu lần ping cuối cách hiện tại không quá TIMEOUT (70 giây). userId null hoặc chưa từng ping thì offline.
     * Dùng khi tự chia đơn mới cho nhân viên đang online (ClassRequestAssignmentService.autoAssign).
     */
    public boolean isOnline(Long userId) {
        Instant seen = userId == null ? null : lastSeen.get(userId);
        return seen != null && Duration.between(seen, clock.instant()).compareTo(TIMEOUT) <= 0;
    }
}
