package com.mycompany.englishtutor.module.messaging.seed;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient.Auth;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient.RcMessage;
import com.mycompany.englishtutor.module.messaging.seed.DevSeedChatContent.ChannelSeed;
import com.mycompany.englishtutor.module.messaging.seed.DevSeedChatContent.Message;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Seed phía Rocket.Chat cho môi trường development.
 *
 * <p>Migration {@code V2__seed_dev_data.sql} tạo dữ liệu PostgreSQL; module này chỉ chạy trong
 * development (bật bằng {@code app.dev-seed.rocketchat.enabled}) để dùng REST API chính thức của
 * Rocket.Chat tạo tài khoản, phòng chat, kênh và tin nhắn tương ứng. Không ghi trực tiếp MongoDB.
 * Mọi thao tác đều idempotent để có thể chạy lại an toàn mỗi lần backend khởi động.</p>
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "app.dev-seed.rocketchat", name = "enabled", havingValue = "true")
public class DevSeedRocketChatProvisioner implements ApplicationRunner {

    private static final String PENDING_ROOM_PREFIX = "seed-pending-room-";
    private static final String PENDING_CLASS_ROOM_PREFIX = "seed-pending-class-";

    private final JdbcTemplate jdbcTemplate;
    private final RocketChatClient client;

    @Value("${app.dev-seed.rocketchat.password:EnglishPath@123}")
    private String seedPassword;

    @Value("${app.dev-seed.rocketchat.max-wait-seconds:420}")
    private long maxWaitSeconds;

    @Value("${app.dev-seed.rocketchat.retry-delay-seconds:5}")
    private long retryDelaySeconds;

    private record UserRow(long id, String fullName) {}

    private record Account(String rocketId, String username) {}

    private record RoomRow(long id, String rocketRoomId, Long parentUserId, long tutorId, Long assignedStaffId,
                           java.time.OffsetDateTime lastMessageAt) {}

    private record ClassRoomRow(long classId, String rocketRoomId, long studentId, long tutorId,
                                java.time.OffsetDateTime lastMessageAt) {}

    @Override
    public void run(ApplicationArguments args) {
        long deadline = System.nanoTime() + maxWaitSeconds * 1_000_000_000L;
        int attempt = 0;
        while (true) {
            attempt++;
            try {
                if (!client.isAlive()) {
                    throw new IllegalStateException("Rocket.Chat chưa sẵn sàng");
                }
                provision();
                return;
            } catch (Exception e) {
                if (System.nanoTime() >= deadline) {
                    log.error("Seed Rocket.Chat thất bại sau {} lần thử: {}", attempt, e.getMessage(), e);
                    return;
                }
                log.warn("Seed Rocket.Chat chưa hoàn tất (lần {}): {}", attempt, e.getMessage());
                try {
                    Thread.sleep(Math.max(1, retryDelaySeconds) * 1000L);
                } catch (InterruptedException interrupted) {
                    Thread.currentThread().interrupt();
                    log.warn("Dừng seed Rocket.Chat do thread bị interrupt.");
                    return;
                }
            }
        }
    }

    private void provision() {
        List<UserRow> users = jdbcTemplate.query(
                "SELECT id, full_name FROM users ORDER BY id",
                (rs, i) -> new UserRow(rs.getLong("id"), rs.getString("full_name")));

        Map<Long, Account> accounts = ensureAccounts(users);
        Map<Long, Auth> tokens = new HashMap<>();
        try {
            int roomsCreated = provisionAppRooms(accounts, tokens);
            int classRoomsCreated = provisionClassRooms(accounts, tokens);
            int channels = provisionChannels(accounts, tokens);
            log.info("Seed Rocket.Chat thành công: {} tài khoản, {} phòng phụ huynh-gia sư mới, "
                    + "{} phòng chat lớp mới, {} kênh/nhóm.", accounts.size(), roomsCreated, classRoomsCreated, channels);
        } finally {
            tokens.values().forEach(client::logout);
        }
    }

    private Map<Long, Account> ensureAccounts(List<UserRow> users) {
        Map<Long, Account> accounts = new LinkedHashMap<>();
        Map<Long, Account> existing = new LinkedHashMap<>();
        jdbcTemplate.query(
                "SELECT user_id, rocket_user_id, rocket_username FROM rocket_chat_accounts",
                rs -> {
                    long userId = rs.getLong("user_id");
                    existing.put(userId, new Account(
                            rs.getString("rocket_user_id"), rs.getString("rocket_username")));
                });
        for (UserRow user : users) {
            String username = "ep_u" + user.id();
            Account mapped = existing.get(user.id());
            if (mapped != null && username.equals(mapped.username())) {
                // Lần chạy sau chỉ dùng mapping đã provisioning; tránh gọi lặp users.info cho toàn bộ tài khoản.
                accounts.put(user.id(), mapped);
                continue;
            }
            String email = username + "@chat.englishpath.local";
            String rocketId = client.ensureUserWithPassword(username, user.fullName(), email, seedPassword);
            jdbcTemplate.update(
                    """
                    INSERT INTO rocket_chat_accounts (user_id, rocket_user_id, rocket_username, provisioned_at)
                    VALUES (?, ?, ?, NOW())
                    ON CONFLICT (user_id) DO UPDATE
                    SET rocket_user_id = EXCLUDED.rocket_user_id,
                        rocket_username = EXCLUDED.rocket_username,
                        provisioned_at = NOW()
                    """,
                    user.id(), rocketId, username);
            accounts.put(user.id(), new Account(rocketId, username));
        }
        return accounts;
    }

    private int provisionAppRooms(Map<Long, Account> accounts, Map<Long, Auth> tokens) {
        List<RoomRow> rooms = jdbcTemplate.query(
                """
                SELECT r.id, r.rocket_room_id, p.user_id AS parent_user_id, r.tutor_id, r.assigned_staff_id,
                       r.last_message_at
                FROM chat_rooms r
                JOIN parents p ON p.id = r.parent_id
                ORDER BY r.id
                """,
                (rs, i) -> new RoomRow(
                        rs.getLong("id"),
                        rs.getString("rocket_room_id"),
                        (Long) rs.getObject("parent_user_id"),
                        rs.getLong("tutor_id"),
                        (Long) rs.getObject("assigned_staff_id"),
                        rs.getObject("last_message_at", java.time.OffsetDateTime.class)));

        Map<Long, List<Message>> messages = DevSeedChatContent.appRoomMessages();
        int created = 0;
        for (RoomRow room : rooms) {
            if (room.parentUserId() == null) {
                log.warn("Bỏ qua chat_rooms.id={} vì phụ huynh chưa có tài khoản đăng nhập.", room.id());
                continue;
            }
            Set<Long> memberIds = new LinkedHashSet<>();
            memberIds.add(room.parentUserId());
            memberIds.add(room.tutorId());
            if (room.assignedStaffId() != null) {
                memberIds.add(room.assignedStaffId());
            }

            String rocketRoomId = room.rocketRoomId();
            if (rocketRoomId == null || rocketRoomId.startsWith(PENDING_ROOM_PREFIX)) {
                String groupName = "ep-seed-room-" + room.id();
                rocketRoomId = client.ensurePrivateGroup(groupName, usernamesOf(memberIds, accounts));
                jdbcTemplate.update("UPDATE chat_rooms SET rocket_room_id = ? WHERE id = ?", rocketRoomId, room.id());
                created++;
            }
            List<Message> roomMessages = messages.get(room.id());
            if (roomMessages != null && room.lastMessageAt() == null) {
                seedMessages(rocketRoomId, true, roomMessages, memberIds, accounts, tokens);
                jdbcTemplate.update(
                        "UPDATE chat_rooms SET last_message_at = NOW(), updated_at = NOW() WHERE id = ?", room.id());
            }
        }
        return created;
    }

    private int provisionClassRooms(Map<Long, Account> accounts, Map<Long, Auth> tokens) {
        List<ClassRoomRow> rooms = jdbcTemplate.query(
                """
                SELECT ccr.class_id, ccr.rocket_room_id, c.student_id, c.tutor_id, ccr.last_message_at
                FROM class_chat_rooms ccr
                JOIN classes c ON c.id = ccr.class_id
                ORDER BY ccr.class_id
                """,
                (rs, i) -> new ClassRoomRow(
                        rs.getLong("class_id"),
                        rs.getString("rocket_room_id"),
                        rs.getLong("student_id"),
                        rs.getLong("tutor_id"),
                        rs.getObject("last_message_at", java.time.OffsetDateTime.class)));

        Map<Long, List<Message>> messages = DevSeedChatContent.classMessages();
        int created = 0;
        for (ClassRoomRow room : rooms) {
            Set<Long> memberIds = new LinkedHashSet<>();
            memberIds.add(room.studentId());
            memberIds.add(room.tutorId());

            String rocketRoomId = room.rocketRoomId();
            if (rocketRoomId == null || rocketRoomId.startsWith(PENDING_CLASS_ROOM_PREFIX)) {
                String groupName = "ep-seed-class-" + room.classId();
                rocketRoomId = client.ensurePrivateGroup(groupName, usernamesOf(memberIds, accounts));
                jdbcTemplate.update("UPDATE class_chat_rooms SET rocket_room_id = ? WHERE class_id = ?",
                        rocketRoomId, room.classId());
                created++;
            }
            List<Message> classMessages = messages.get(room.classId());
            if (classMessages != null && room.lastMessageAt() == null) {
                seedMessages(rocketRoomId, true, classMessages, memberIds, accounts, tokens);
                jdbcTemplate.update("UPDATE class_chat_rooms SET last_message_at = NOW() WHERE class_id = ?",
                        room.classId());
            }
        }
        return created;
    }

    private int provisionChannels(Map<Long, Account> accounts, Map<Long, Auth> tokens) {
        int count = 0;
        for (ChannelSeed channel : DevSeedChatContent.channels()) {
            List<String> usernames = usernamesOf(channel.memberIds(), accounts);
            String roomId = channel.publicChannel()
                    ? client.ensurePublicChannel(channel.name(), usernames)
                    : client.ensurePrivateGroup(channel.name(), usernames);

            for (Long userId : channel.memberIds()) {
                Account account = accounts.get(userId);
                if (account == null) {
                    continue;
                }
                if (channel.publicChannel()) {
                    client.inviteToChannel(roomId, account.rocketId());
                } else {
                    client.inviteToRoom(roomId, account.rocketId());
                }
            }
            seedMessages(roomId, !channel.publicChannel(), channel.messages(), channel.memberIds(), accounts, tokens);
            count++;
        }
        return count;
    }

    /**
     * Gửi bổ sung các tin chưa có. Nội dung tin là khoá chống trùng: chạy lại backend không tạo tin lặp.
     *
     * @return true nếu vừa gửi ít nhất một tin mới
     */
    private boolean seedMessages(
            String roomId,
            boolean privateGroup,
            List<Message> messages,
            Set<Long> memberIds,
            Map<Long, Account> accounts,
            Map<Long, Auth> tokens) {
        List<RcMessage> existing = privateGroup
                ? client.adminHistory(roomId, 100, null)
                : client.adminChannelHistory(roomId, 100, null);
        Set<String> existingTexts = new LinkedHashSet<>();
        for (RcMessage message : existing) {
            existingTexts.add(message.text());
        }

        boolean sent = false;
        for (Message message : messages) {
            if (existingTexts.contains(message.text())) {
                continue;
            }
            if (!memberIds.contains(message.senderId()) || !accounts.containsKey(message.senderId())) {
                log.warn("Bỏ qua tin nhắn seed trong room {} vì người gửi {} không phải thành viên.",
                        roomId, message.senderId());
                continue;
            }
            Auth auth = tokens.computeIfAbsent(
                    message.senderId(), id -> client.createUserToken(accounts.get(id).rocketId()));
            Map<String, Object> customFields = message.staff()
                    ? Map.of("fromStaff", true, "audience", 0)
                    : null;
            client.sendMessage(auth, roomId, message.text(), customFields);
            existingTexts.add(message.text());
            sent = true;
        }
        return sent;
    }

    private List<String> usernamesOf(Set<Long> userIds, Map<Long, Account> accounts) {
        List<String> usernames = new ArrayList<>();
        for (Long userId : userIds) {
            Account account = accounts.get(userId);
            if (account == null) {
                throw new IllegalStateException("Chưa tạo tài khoản Rocket.Chat cho user " + userId);
            }
            usernames.add(account.username());
        }
        return usernames;
    }
}
