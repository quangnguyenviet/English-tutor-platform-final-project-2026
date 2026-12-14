package com.mycompany.englishtutor.module.classchat;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient.RcMessage;
import com.mycompany.englishtutor.module.messaging.service.RocketChatAccountService;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.RequiredArgsConstructor;

/** Chat học sinh – gia sư của lớp, lưu tin trên Rocket.Chat (cùng hạ tầng với chat phụ huynh – gia sư). */
@Service
@RequiredArgsConstructor
public class ClassChatService {

    public record Message(String id, Long senderId, String senderRole, String content, String createdAt) {}

    public record ChatSummary(Long classId, String className, String status, Long peerId, String peerName,
            String peerRole) {}

    private static final int MAX_LENGTH = 2000;
    private static final int PAGE = 50;

    private final JdbcTemplate jdbc;
    private final UserRepository userRepository;
    private final RocketChatAccountService accounts;
    private final RocketChatClient client;

    private record ClassRef(Long studentId, Long tutorId) {}

    /** Các lớp có thể nhắn tin của người dùng hiện tại (học sinh hoặc gia sư). */
    @Transactional(readOnly = true)
    public List<ChatSummary> myChats() {
        Long userId = currentUserId();
        return jdbc.query(
                """
                SELECT c.id, c.class_name, c.status, c.student_id, c.tutor_id,
                       su.full_name AS student_name, tu.full_name AS tutor_name
                FROM classes c
                JOIN users su ON su.id = c.student_id
                JOIN users tu ON tu.id = c.tutor_id
                LEFT JOIN class_chat_rooms r ON r.class_id = c.id
                WHERE c.status <> 'CANCELLED'
                  AND (c.student_id = ? OR (c.tutor_id = ? AND r.last_message_at IS NOT NULL))
                ORDER BY r.last_message_at DESC NULLS LAST, c.updated_at DESC
                """,
                (rs, i) -> {
                    boolean asStudent = userId.equals(rs.getLong("student_id"));
                    return new ChatSummary(rs.getLong("id"), rs.getString("class_name"), rs.getString("status"),
                            asStudent ? rs.getLong("tutor_id") : rs.getLong("student_id"),
                            asStudent ? rs.getString("tutor_name") : rs.getString("student_name"),
                            asStudent ? "TUTOR" : "STUDENT");
                },
                userId, userId);
    }

    /** Tin mới nhất trước hết rồi đảo lại theo thứ tự thời gian; {@code before} là mốc thời gian của tin cũ nhất đã có. */
    @Transactional
    public List<Message> list(Long classId, String before) {
        ClassRef ref = requireParticipant(classId);
        Long userId = currentUserId();
        List<String> rooms = jdbc.queryForList(
                "SELECT rocket_room_id FROM class_chat_rooms WHERE class_id = ?", String.class, classId);
        if (rooms.isEmpty()) {
            return List.of();
        }
        String roomId = rooms.get(0);
        List<RcMessage> raw = accounts.withUserAuth(userId, auth -> client.history(auth, roomId, PAGE, before));
        List<Message> out = new ArrayList<>();
        for (RcMessage m : raw) {
            if (!m.system()) {
                out.add(toMessage(m, ref));
            }
        }
        Collections.reverse(out);
        return out;
    }

    @Transactional
    public Message send(Long classId, String content) {
        ClassRef ref = requireParticipant(classId);
        Long userId = currentUserId();
        String text = content == null ? "" : content.strip();
        if (text.isEmpty()) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_EMPTY);
        }
        if (text.length() > MAX_LENGTH) {
            throw new AppException(ErrorCode.CHAT_MESSAGE_TOO_LONG);
        }
        String roomId = ensureRoom(classId, ref);
        String messageId = accounts.withUserAuth(userId, auth -> client.sendMessage(auth, roomId, text, null));
        jdbc.update("UPDATE class_chat_rooms SET last_message_at = NOW() WHERE class_id = ?", classId);
        notifyPeer(classId, ref, userId);
        return new Message(messageId, userId, userId.equals(ref.tutorId()) ? "TUTOR" : "STUDENT", text,
                java.time.Instant.now().toString());
    }

    /** Mỗi người nhận, mỗi lớp chỉ giữ một thông báo chưa đọc; không chép nội dung tin. */
    private void notifyPeer(Long classId, ClassRef ref, Long senderId) {
        Long receiver = senderId.equals(ref.tutorId()) ? ref.studentId() : ref.tutorId();
        String senderName = jdbc.queryForObject("SELECT full_name FROM users WHERE id = ?", String.class, senderId);
        jdbc.update(
                """
                INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
                SELECT ?, 'Tin nhắn mới', ?, 'CLASS_CHAT', ?
                WHERE NOT EXISTS (SELECT 1 FROM notifications
                                  WHERE user_id = ? AND NOT is_read AND link_entity_type = 'CLASS_CHAT' AND link_entity_id = ?)
                """,
                receiver, senderName + " vừa nhắn tin cho bạn.", classId, receiver, classId);
    }

    private Message toMessage(RcMessage m, ClassRef ref) {
        Long sender = RocketChatAccountService.userIdOf(m.username());
        String role = sender != null && sender.equals(ref.tutorId()) ? "TUTOR" : "STUDENT";
        return new Message(m.id(), sender, role, m.text(), m.timestamp());
    }

    /** Tạo phòng Rocket.Chat lần đầu; khóa theo lớp để hai bên cùng mở không tạo trùng. */
    private String ensureRoom(Long classId, ClassRef ref) {
        jdbc.queryForObject("SELECT pg_advisory_xact_lock(hashtext(?))::text", String.class, "class-chat:" + classId);
        List<String> existing = jdbc.queryForList(
                "SELECT rocket_room_id FROM class_chat_rooms WHERE class_id = ?", String.class, classId);
        if (!existing.isEmpty()) {
            return existing.get(0);
        }
        String student = accounts.ensureAccount(ref.studentId()).username();
        String tutor = accounts.ensureAccount(ref.tutorId()).username();
        String rocketRoomId = client.createPrivateRoom("ep-class-" + classId, List.of(student, tutor));
        jdbc.update("INSERT INTO class_chat_rooms (class_id, rocket_room_id) VALUES (?, ?)", classId, rocketRoomId);
        return rocketRoomId;
    }

    private ClassRef requireParticipant(Long classId) {
        Long userId = currentUserId();
        List<ClassRef> rows = jdbc.query("SELECT student_id, tutor_id FROM classes WHERE id = ?",
                (rs, i) -> new ClassRef(rs.getLong(1), rs.getLong(2)), classId);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.CLASS_NOT_FOUND);
        }
        ClassRef ref = rows.get(0);
        if (!userId.equals(ref.studentId()) && !userId.equals(ref.tutorId())) {
            throw new AppException(ErrorCode.CLASS_NOT_OWNED);
        }
        return ref;
    }

    private Long currentUserId() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        return userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED))
                .getId();
    }
}
