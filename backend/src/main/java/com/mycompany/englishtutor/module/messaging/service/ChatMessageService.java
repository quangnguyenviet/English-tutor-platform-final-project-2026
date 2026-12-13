package com.mycompany.englishtutor.module.messaging.service;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Deque;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.MessageItem;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.MessagePage;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.PiiViolationItem;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.PreCheckResponse;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ContractItem;
import com.mycompany.englishtutor.module.messaging.config.MessagingProperties;
import com.mycompany.englishtutor.module.messaging.pii.PiiDetector;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient.RcMessage;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Access;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Viewer;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Gửi và đọc tin nhắn. Backend là cổng ghi duy nhất: kiểm duyệt PII, giới hạn tốc độ rồi mới gửi lên Rocket.Chat
 * bằng token tạm của người gửi; Rocket.Chat lưu tin, backend không sao chép nội dung tin thường vào PostgreSQL.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ChatMessageService {

    private final ChatRoomService rooms;
    private final RocketChatAccountService accounts;
    private final RocketChatClient client;
    private final PiiDetector piiDetector;
    private final ContractReader contractReader;
    private final ChatEventHub hub;
    private final JdbcTemplate jdbcTemplate;
    private final MessagingProperties properties;
    private final ObjectMapper objectMapper;
    private final StaffAssignmentService assignment;
    private static final int MAX_HISTORY_ROUNDS = 5;
    /** Chữ thay thế cho người gửi tin bị chặn; nguyên văn chỉ dành cho nhân viên hỗ trợ và Admin. */
    static final String BLOCKED_TEXT = "Tin nhắn đã bị xóa";
    static final String NEW_MESSAGE_TITLE = "Tin nhắn mới";
    private final Map<Long, Deque<Long>> recentSends = new ConcurrentHashMap<>();

    /** Kiểm tra trước khi gửi để frontend tô đỏ phần vi phạm. */
    public PreCheckResponse preCheck(Long roomId, String text) {
        ChatRoomService.Access access = rooms.requireAccess(roomId, true);
        requireCanPost(access);
        PiiDetector.Detection detection = piiDetector.detect(text);
        return new PreCheckResponse(detection.blocked(), toItems(detection));
    }

    public MessageItem send(Long roomId, String rawText, Integer requestedAudience) {
        String text = rawText == null ? "" : rawText.strip();
        if (text.isEmpty()) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_EMPTY);
        }
        if (text.length() > properties.getMaxMessageLength()) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_TOO_LONG);
        }
        Access access = rooms.requireAccess(roomId, true);
        requireCanPost(access);
        if (!access.room().writable()) {
            throw new AppException(ErrorCode.CHAT_ROOM_CLOSED);
        }
        int audience = resolveAudience(access.viewer(), requestedAudience);
        enforceRateLimit(access.userId());

        PiiDetector.Detection detection = piiDetector.detect(text);
        boolean blocked = detection.blocked() && access.viewer() != Viewer.STAFF;
        if (detection.blocked() && !blocked) {
            logBlocked(access, text, detection, audience, null);
            throw new PiiBlockedException(toItems(detection));
        }
        if (blocked) {
            // Vẫn gửi nhưng chỉ người gửi và người giám sát thấy: phụ huynh -> 1, gia sư -> 2.
            audience = access.viewer() == Viewer.PARENT ? MessageAudience.PARENT : MessageAudience.TUTOR;
        }

        if (access.viewer() == Viewer.STAFF) {
            assignment.invite(access.room().rocketRoomId(), access.userId());
        }
        // Tin thường cả phòng không cần customFields; chỉ tin của nhân viên và tin riêng mới đánh dấu.
        boolean fromStaff = access.viewer() == Viewer.STAFF;
        Map<String, Object> customFields = blocked
                ? Map.of("fromStaff", false, "audience", audience, "blocked", true)
                : fromStaff || audience != MessageAudience.ALL
                        ? Map.of("fromStaff", fromStaff, "audience", audience)
                        : null;
        String messageId = accounts.withUserAuth(
                access.userId(), auth -> client.sendMessage(auth, access.room().rocketRoomId(), text, customFields));
        // Tin riêng không đổi giờ tin cuối để bên không được nhận không thấy dấu vết.
        if (audience == MessageAudience.ALL) {
            jdbcTemplate.update("UPDATE chat_rooms SET last_message_at = NOW(), updated_at = NOW() WHERE id = ?", roomId);
        }

        String senderName = jdbcTemplate.queryForObject("SELECT full_name FROM users WHERE id = ?", String.class, access.userId());
        String now = Instant.now().toString();
        MessageItem item = new MessageItem(messageId, "TEXT", blocked ? BLOCKED_TEXT : text, access.userId(),
                access.viewer().name(), senderName, true, now, null, audience, blocked);
        if (blocked) {
            logBlocked(access, text, detection, audience, messageId);
            // Người gửi nhận bản đã thay chữ; người giám sát nhận nguyên văn.
            MessageItem full = new MessageItem(messageId, "TEXT", text, access.userId(), access.viewer().name(),
                    senderName, true, now, null, audience, true);
            hub.publish(List.of(access.userId()), "message", Map.of("roomId", roomId, "message", item));
            hub.publish(assignment.supervisorsOf(roomId), "message", Map.of("roomId", roomId, "message", full));
        } else {
            notifyNewMessage(access, audience, senderName);
            hub.publish(recipients(access.room(), audience), "message", Map.of("roomId", roomId, "message", item));
        }
        assignIfMissing(roomId);
        return item;
    }

    /** Lịch sử theo trang lùi (cursor là mốc thời gian của tin cũ nhất đã có). */
    public MessagePage history(Long roomId, String before, Integer limit) {
        Access access = rooms.requireAccess(roomId, true);
        return historyPage(access, before, limit == null ? 30 : Math.max(1, Math.min(limit, 50)));
    }

    /**
     * Trang tin kết thúc ở khoảng ngay sau một tin cụ thể (để nhân viên hỗ trợ/Admin xem lại tin bị chặn trong đoạn chat);
     * kéo lùi tiếp bằng {@code nextCursor}. Tin mới hơn không nằm trong trang, frontend tải lại từ đầu khi cần.
     */
    public MessagePage historyAround(Long roomId, String messageId) {
        Access access = rooms.requireAccess(roomId, true);
        if (access.viewer() != Viewer.STAFF) {
            throw new AppException(ErrorCode.CHAT_STAFF_NOT_ASSIGNED);
        }
        RcMessage target = client.adminGetMessage(messageId);
        // Tin phải thuộc đúng phòng đang xem, không cho dùng id tin của phòng khác.
        if (target == null || !access.room().rocketRoomId().equals(target.roomId())) {
            throw new AppException(ErrorCode.CHAT_ROOM_NOT_FOUND);
        }
        Instant ts = Instant.parse(target.timestamp());
        for (Duration margin : List.of(Duration.ofMinutes(3), Duration.ofSeconds(1))) {
            MessagePage page = historyPage(access, ts.plus(margin).toString(), 40);
            if (page.items().stream().anyMatch(i -> i.id().equals(messageId))) {
                return page;
            }
        }
        throw new AppException(ErrorCode.CHAT_ROOM_NOT_FOUND);
    }

    private MessagePage historyPage(Access access, String before, int size) {
        String rocketRoomId = access.room().rocketRoomId();
        List<RcMessage> visible = new ArrayList<>();
        String cursor = before;
        String nextCursor = null;
        // Lọc tin riêng có thể làm trang gần rỗng nên lấy thêm vài trang cho đến khi đủ.
        for (int round = 0; round < MAX_HISTORY_ROUNDS; round++) {
            String latest = cursor;
            List<RcMessage> raw = access.viewer() == Viewer.STAFF
                    ? client.adminHistory(rocketRoomId, size, latest)
                    : accounts.withUserAuth(access.userId(), auth -> client.history(auth, rocketRoomId, size, latest));
            raw.stream()
                    // Bỏ sự kiện thành viên của Rocket.Chat (ví dụ mời nhân viên hỗ trợ vào phòng).
                    .filter(m -> !m.system() && MessageAudience.visibleTo(access.viewer(), access.room(), m))
                    .forEach(visible::add);
            nextCursor = raw.size() >= size ? raw.get(raw.size() - 1).timestamp() : null;
            cursor = nextCursor;
            if (nextCursor == null || visible.size() >= Math.max(1, size / 2)) {
                break;
            }
        }

        Map<String, ContractItem> contracts = contractReader
                .findByRocketMessageIds(visible.stream().map(RcMessage::id).toList(), access.viewer())
                .stream()
                .collect(Collectors.toMap(p -> contractReader.rocketMessageId(p.id()).orElse(""), Function.identity(), (x, y) -> x));

        List<MessageItem> items = new ArrayList<>();
        for (RcMessage m : visible) {
            items.add(toItem(m, access, contracts.get(m.id())));
        }
        Collections.reverse(items);
        return new MessagePage(items, nextCursor);
    }

    public void markRead(Long roomId) {
        Access access = rooms.requireAccess(roomId, false);
        accounts.withUserAuth(access.userId(), auth -> {
            client.markRead(auth, access.room().rocketRoomId());
            return null;
        });
        jdbcTemplate.update(
                """
                UPDATE notifications SET is_read = TRUE
                WHERE NOT is_read AND link_entity_type = 'CHAT_ROOM' AND link_entity_id = ? AND user_id = ?
                """,
                roomId, access.userId());
    }

    /** Có tin nhắn của cả hai phía trong phòng (điều kiện tạo đề xuất). */
    public boolean hasTwoWayConversation(Access access) {
        List<RcMessage> raw = client.adminHistory(access.room().rocketRoomId(), 100, null);
        boolean parentSpoke = false;
        boolean tutorSpoke = false;
        for (RcMessage m : raw) {
            Long sender = RocketChatAccountService.userIdOf(m.username());
            // Trả lời riêng nhân viên hỗ trợ không tính là hai bên đã trò chuyện.
            if (sender == null || m.system() || !MessageAudience.isPublic(access.room(), m)) {
                continue;
            }
            parentSpoke |= sender.equals(access.room().parentUserId());
            tutorSpoke |= sender.equals(access.room().tutorId());
        }
        return parentSpoke && tutorSpoke;
    }

    // ------------------------------------------------------------ nội bộ

    private void requireCanPost(Access access) {
        if (access.viewer() == Viewer.STAFF && !rooms.canManage(access.room(), access.userId())) {
            throw new AppException(ErrorCode.CHAT_STAFF_NOT_ASSIGNED);
        }
    }

    /** Tin đã gửi xong nên lỗi khi gán nhân viên hỗ trợ chỉ ghi log, lần gửi sau thử lại. */
    private void assignIfMissing(Long roomId) {
        try {
            assignment.ensureAssigned(roomId);
        } catch (RuntimeException e) {
            log.warn("Chưa gán được nhân viên hỗ trợ cho phòng {}: {}", roomId, e.getMessage());
        }
    }

    private MessageItem toItem(RcMessage m, Access access, ContractItem contract) {
        Long senderId = RocketChatAccountService.userIdOf(m.username());
        boolean system = m.system() || accounts.isSystemUsername(m.username());
        String senderRole = system
                ? "SYSTEM"
                : MessageAudience.fromStaff(access.room(), m) ? "STAFF"
                : senderId != null && senderId.equals(access.room().tutorId()) ? "TUTOR" : "PARENT";
        String type = contract != null ? "CONTRACT" : system ? "SYSTEM" : "TEXT";
        boolean mine = senderId != null && senderId.equals(access.userId());
        String senderName = senderId == null ? null : jdbcTemplate.queryForObject("SELECT full_name FROM users WHERE id = ?", String.class, senderId);
        int audience = m.audience() == null ? MessageAudience.ALL : m.audience();
        String text = m.blocked() && access.viewer() != Viewer.STAFF ? BLOCKED_TEXT : m.text();
        return new MessageItem(
                m.id(), type, text, senderId, senderRole, senderName, mine, m.timestamp(), contract, audience, m.blocked());
    }

    /** Nhân viên chọn cả ba; phụ huynh và gia sư chỉ gửi cả phòng hoặc trả lời riêng ở phía mình. */
    private static int resolveAudience(Viewer viewer, Integer requested) {
        int audience = requested == null ? MessageAudience.ALL : requested;
        boolean allowed = audience == MessageAudience.ALL || switch (viewer) {
            case STAFF -> audience == MessageAudience.PARENT || audience == MessageAudience.TUTOR;
            case PARENT -> audience == MessageAudience.PARENT;
            case TUTOR -> audience == MessageAudience.TUTOR;
        };
        if (!allowed) {
            throw new AppException(ErrorCode.CHAT_AUDIENCE_INVALID);
        }
        return audience;
    }

    /**
     * Báo chuông cho phụ huynh/gia sư được thấy tin (trừ người gửi). Mỗi người, mỗi phòng chỉ giữ một thông báo
     * chưa đọc; không chép nội dung tin. Tin đã gửi xong nên lỗi ở đây chỉ ghi log.
     */
    private void notifyNewMessage(Access access, int audience, String senderName) {
        ChatRoomService.Room room = access.room();
        Set<Long> ids = new LinkedHashSet<>();
        if (audience != MessageAudience.TUTOR) {
            ids.add(room.parentUserId());
        }
        if (audience != MessageAudience.PARENT) {
            ids.add(room.tutorId());
        }
        ids.remove(access.userId());
        String content = senderName + " vừa nhắn tin cho bạn.";
        try {
            for (Long userId : ids) {
                jdbcTemplate.update(
                        """
                        WITH updated AS (
                            UPDATE notifications SET content = ?, created_at = NOW()
                            WHERE user_id = ? AND NOT is_read AND link_entity_type = 'CHAT_ROOM'
                              AND link_entity_id = ? AND title = ?
                            RETURNING id)
                        INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
                        SELECT ?, ?, ?, 'CHAT_ROOM', ? WHERE NOT EXISTS (SELECT 1 FROM updated)
                        """,
                        content, userId, room.id(), NEW_MESSAGE_TITLE,
                        userId, NEW_MESSAGE_TITLE, content, room.id());
            }
        } catch (RuntimeException e) {
            log.warn("Không ghi được thông báo tin nhắn phòng {}: {}", room.id(), e.getMessage());
        }
    }

    /** Chỉ phát realtime cho người được thấy tin: hai bên theo audience, cùng người giám sát phòng. */
    private List<Long> recipients(ChatRoomService.Room room, int audience) {
        Set<Long> ids = new LinkedHashSet<>();
        if (audience != MessageAudience.TUTOR) {
            ids.add(room.parentUserId());
        }
        if (audience != MessageAudience.PARENT) {
            ids.add(room.tutorId());
        }
        ids.addAll(assignment.supervisorsOf(room.id()));
        return List.copyOf(ids);
    }

    private void enforceRateLimit(Long userId) {
        long now = System.currentTimeMillis();
        Deque<Long> window = recentSends.computeIfAbsent(userId, k -> new ArrayDeque<>());
        synchronized (window) {
            while (!window.isEmpty() && now - window.peekFirst() > 60_000L) {
                window.pollFirst();
            }
            if (window.size() >= properties.getMaxMessagesPerMinute()) {
                throw new AppException(ErrorCode.CHAT_RATE_LIMITED);
            }
            window.addLast(now);
        }
    }

    private void logBlocked(Access access, String text, PiiDetector.Detection detection, int audience, String rcMessageId) {
        try {
            String detail = objectMapper.writeValueAsString(Map.of(
                    "types", detection.types(), "senderRole", access.viewer().name(), "length", text.length(),
                    "audience", audience));
            jdbcTemplate.update(
                    """
                    INSERT INTO chat_pii_events (room_id, user_id, type, detail, blocked_text, rc_message_id)
                    VALUES (?, ?, 'PII_BLOCKED', ?::jsonb, ?, ?)
                    """,
                    access.room().id(), access.userId(), detail, text, rcMessageId);
            if (access.viewer() != Viewer.STAFF) {
                // Cờ chỉ dành cho nhân viên hỗ trợ phụ trách và Admin: không phát cho phụ huynh, gia sư.
                hub.publish(assignment.supervisorsOf(access.room().id()), "room_flagged", Map.of("roomId", access.room().id()));
            }
        } catch (JsonProcessingException e) {
            log.warn("Không ghi được log PII: {}", e.getMessage());
        }
    }

    private static List<PiiViolationItem> toItems(PiiDetector.Detection detection) {
        return detection.violations().stream()
                .map(v -> new PiiViolationItem(v.type().name(), v.start(), v.end()))
                .toList();
    }
}
