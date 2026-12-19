package com.mycompany.englishtutor.module.messaging.service;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.shared.util.TrialContactLock;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ChildItem;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.Counterpart;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ParentInfo;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.Participant;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ClassInfo;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.RoomDetail;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.RoomSummary;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.TutorInfo;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient.RcMessage;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient.Subscription;
import com.mycompany.englishtutor.module.messaging.service.MessagingActor.ParentRef;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/** Tạo, tra cứu và phân quyền phòng chat (DIRECT theo phụ huynh-gia sư, APPLICATION theo lượt ứng tuyển). */
@Slf4j
@Service
@RequiredArgsConstructor
public class ChatRoomService {

    /** Dòng phòng kèm trạng thái liên quan để quyết định quyền ghi. */
    public record Room(
            Long id,
            String roomType,
            Long parentId,
            Long parentUserId,
            Long tutorId,
            Long classApplicationId,
            String rocketRoomId,
            String status,
            String lastMessageAt,
            String tutorProfileStatus,
            String applicationStatus,
            Long classRequestId,
            String requestStatus,
            Long assignedStaffId,
            String disabledAt) {

        public Room(Long id, String roomType, Long parentId, Long parentUserId, Long tutorId, Long classApplicationId,
                String rocketRoomId, String status, String lastMessageAt, String tutorProfileStatus,
                String applicationStatus, Long classRequestId, String requestStatus, Long assignedStaffId) {
            this(id, roomType, parentId, parentUserId, tutorId, classApplicationId, rocketRoomId, status,
                    lastMessageAt, tutorProfileStatus, applicationStatus, classRequestId, requestStatus, assignedStaffId, null);
        }

        public Room(Long id, String roomType, Long parentId, Long parentUserId, Long tutorId, Long classApplicationId,
                String rocketRoomId, String status, String lastMessageAt, String tutorProfileStatus,
                String applicationStatus, Long classRequestId, String requestStatus) {
            this(id, roomType, parentId, parentUserId, tutorId, classApplicationId, rocketRoomId, status,
                    lastMessageAt, tutorProfileStatus, applicationStatus, classRequestId, requestStatus, null, null);
        }

        public boolean disabled() {
            return disabledAt != null;
        }

        public boolean writable() {
            if (disabled() || !"ACTIVE".equals(status) || !"ACTIVE".equals(tutorProfileStatus)) {
                return false;
            }
            if ("DIRECT".equals(roomType)) {
                return true;
            }
            if (applicationStatus == null || requestStatus == null) {
                return false;
            }
            boolean applicationLive = "APPLIED".equals(applicationStatus) || "SELECTED".equals(applicationStatus);
            boolean requestLive = List.of("OPEN", "REMATCH", "MATCHED").contains(requestStatus);
            return applicationLive && requestLive;
        }

        public List<Long> participantUserIds() {
            return List.of(parentUserId, tutorId);
        }
    }

    /** Vai trò của người đang xem phòng. */
    public enum Viewer {
        PARENT,
        TUTOR,
        STAFF
    }

    public record Access(Room room, Viewer viewer, Long userId) {}

    private static final String ROOM_SELECT = """
            SELECT r.id, r.room_type, r.parent_id, p.user_id AS parent_user_id, r.tutor_id, r.class_application_id,
                   r.rocket_room_id, r.status, r.last_message_at, t.profile_status AS tutor_profile_status,
                   ca.status AS application_status, ca.class_request_id, cr.status AS request_status,
                   r.assigned_staff_id, r.disabled_at
            FROM chat_rooms r
            JOIN parents p ON p.id = r.parent_id
            JOIN tutors t ON t.id = r.tutor_id
            LEFT JOIN class_applications ca ON ca.id = r.class_application_id
            LEFT JOIN class_requests cr ON cr.id = ca.class_request_id
            """;

    private final JdbcTemplate jdbcTemplate;
    private final MessagingActor actor;
    private final RocketChatAccountService accounts;
    private final RocketChatClient client;
    private final ContractReader contractReader;
    private final PresenceService presence;
    private final StaffAssignmentService assignment;

    // ------------------------------------------------------------ tạo phòng

    @Transactional
    public Long openDirectRoom(Long tutorId) {
        ParentRef parent = actor.requireParent();
        requireProfileComplete(parent);
        requireActiveTutor(tutorId);

        lock("direct-" + parent.parentId() + "-" + tutorId);
        Optional<Long> existing = jdbcTemplate
                .queryForList(
                        "SELECT id FROM chat_rooms WHERE room_type = 'DIRECT' AND parent_id = ? AND tutor_id = ?",
                        Long.class, parent.parentId(), tutorId)
                .stream()
                .findFirst();
        if (existing.isPresent()) {
            requireNotDisabled(existing.get());
            unhideForParent(existing.get());
            return existing.get();
        }
        return createRoom("DIRECT", parent, tutorId, null, "ep-direct-" + parent.parentId() + "-" + tutorId,
                assignment.pickSupportStaff());
    }

    @Transactional
    public Long openApplicationRoom(Long applicationId) {
        ParentRef parent = actor.requireParent();
        requireProfileComplete(parent);

        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT ca.tutor_id, ca.status AS app_status, cr.parent_id, cr.status AS request_status, cr.source,
                       cr.assigned_staff_id
                FROM class_applications ca JOIN class_requests cr ON cr.id = ca.class_request_id
                WHERE ca.id = ?
                """,
                applicationId);
        if (rows.isEmpty() || !parent.parentId().equals(((Number) rows.get(0).get("parent_id")).longValue())) {
            throw new AppException(ErrorCode.CHAT_APPLICATION_NOT_AVAILABLE);
        }
        Map<String, Object> row = rows.get(0);
        Long tutorId = ((Number) row.get("tutor_id")).longValue();

        lock("app-" + applicationId);
        Optional<Long> existing = jdbcTemplate
                .queryForList("SELECT id FROM chat_rooms WHERE class_application_id = ?", Long.class, applicationId)
                .stream()
                .findFirst();
        if (existing.isPresent()) {
            requireNotDisabled(existing.get());
            unhideForParent(existing.get());
            return existing.get();
        }
        boolean open = List.of("OPEN", "REMATCH").contains((String) row.get("request_status"))
                && "APPLIED".equals(row.get("app_status"));
        if (!open) {
            throw new AppException(ErrorCode.CHAT_APPLICATION_NOT_AVAILABLE);
        }
        requireActiveTutor(tutorId);
        // Đoạn chat của tin thuộc về người phụ trách tin; tin chưa có người phụ trách thì chọn như chat trực tiếp.
        Number owner = (Number) row.get("assigned_staff_id");
        Optional<Long> staffId = owner != null && assignment.isActiveSupportStaff(owner.longValue())
                ? Optional.of(owner.longValue())
                : assignment.pickSupportStaff();
        return createRoom("APPLICATION", parent, tutorId, applicationId, "ep-app-" + applicationId, staffId);
    }

    /**
     * Nhân viên hỗ trợ tạo hợp đồng cho một lượt ứng tuyển: đảm bảo có phòng APPLICATION giữa phụ huynh và gia sư
     * ứng tuyển (tạo mới nếu chưa có), với chính nhân viên hỗ trợ này làm người phụ trách phòng.
     */
    @Transactional
    public Long ensureApplicationRoomForStaff(Long applicationId, Long staffId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT ca.tutor_id, p.id AS parent_id, p.user_id AS parent_user_id
                FROM class_applications ca
                JOIN class_requests cr ON cr.id = ca.class_request_id
                JOIN parents p ON p.id = cr.parent_id
                WHERE ca.id = ?
                """,
                applicationId);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.CHAT_APPLICATION_NOT_AVAILABLE);
        }
        Map<String, Object> row = rows.get(0);
        Long tutorId = ((Number) row.get("tutor_id")).longValue();
        ParentRef parent = new ParentRef(((Number) row.get("parent_id")).longValue(),
                ((Number) row.get("parent_user_id")).longValue(), null, null, null, null, null);

        lock("app-" + applicationId);
        Optional<Long> existing = jdbcTemplate
                .queryForList("SELECT id FROM chat_rooms WHERE class_application_id = ?", Long.class, applicationId)
                .stream()
                .findFirst();
        if (existing.isPresent()) {
            requireNotDisabled(existing.get());
            return existing.get();
        }
        requireActiveTutor(tutorId);
        return createRoom("APPLICATION", parent, tutorId, applicationId, "ep-app-" + applicationId, Optional.of(staffId));
    }

    private Long createRoom(String type, ParentRef parent, Long tutorId, Long applicationId, String roomName,
            Optional<Long> staffId) {
        RocketChatAccountService.RocketAccount parentAccount = accounts.ensureAccount(parent.userId());
        RocketChatAccountService.RocketAccount tutorAccount = accounts.ensureAccount(tutorId);
        List<String> members = new ArrayList<>(List.of(parentAccount.username(), tutorAccount.username()));
        staffId.ifPresent(id -> members.add(accounts.ensureAccount(id).username()));
        String rocketRoomId = client.createPrivateRoom(roomName, members);
        Long roomId = jdbcTemplate.queryForObject(
                """
                INSERT INTO chat_rooms (room_type, parent_id, tutor_id, class_application_id, rocket_room_id)
                VALUES (?, ?, ?, ?, ?) RETURNING id
                """,
                Long.class, type, parent.parentId(), tutorId, applicationId, rocketRoomId);
        staffId.ifPresent(id -> assignment.record(roomId, id, "ASSIGNED"));
        return roomId;
    }

    private void requireNotDisabled(Long roomId) {
        if (find(roomId).map(Room::disabled).orElse(false)) {
            throw new AppException(ErrorCode.CHAT_ROOM_DISABLED);
        }
    }

    private void lock(String key) {
        jdbcTemplate.queryForObject("SELECT pg_advisory_xact_lock(hashtext(?))::text", String.class, "chat-room:" + key);
    }

    private void requireProfileComplete(ParentRef parent) {
        if (!parent.profileComplete()) {
            throw new AppException(ErrorCode.CHAT_PARENT_PROFILE_INCOMPLETE);
        }
    }

    private void requireActiveTutor(Long tutorId) {
        List<String> status = jdbcTemplate.queryForList("SELECT profile_status FROM tutors WHERE id = ?", String.class, tutorId);
        if (status.isEmpty() || !"ACTIVE".equals(status.get(0))) {
            throw new AppException(ErrorCode.CHAT_TUTOR_NOT_ACTIVE);
        }
    }

    // ------------------------------------------------------------ truy cập

    /**
     * Người tham gia (phụ huynh/gia sư), nhân viên hỗ trợ được gán hoặc Quản trị viên mới truy cập được phòng. Phòng bị vô
     * hiệu thì hai bên không mở được, chỉ nhân viên còn xem.
     */
    @Transactional(readOnly = true)
    public Access requireAccess(Long roomId, boolean allowStaff) {
        Room room = find(roomId).orElseThrow(() -> new AppException(ErrorCode.CHAT_ROOM_NOT_FOUND));
        Long userId = actor.currentUserId();
        boolean parent = userId.equals(room.parentUserId());
        if (parent || userId.equals(room.tutorId())) {
            if (room.disabled()) {
                throw new AppException(ErrorCode.CHAT_ROOM_DISABLED);
            }
            return new Access(room, parent ? Viewer.PARENT : Viewer.TUTOR, userId);
        }
        if (allowStaff && actor.isStaff()) {
            // Nhân viên hỗ trợ chỉ vào được đoạn chat được gán cho mình; Quản trị viên vào được mọi đoạn.
            if (!canManage(room, userId)) {
                throw new AppException(ErrorCode.CHAT_ROOM_NOT_FOUND);
            }
            return new Access(room, Viewer.STAFF, userId);
        }
        throw new AppException(ErrorCode.CHAT_ROOM_NOT_FOUND);
    }

    public Optional<Room> find(Long roomId) {
        return jdbcTemplate.query(ROOM_SELECT + " WHERE r.id = ?", this::mapRoom, roomId).stream().findFirst();
    }

    /** Quản trị viên thao tác được mọi phòng; nhân viên hỗ trợ chỉ phòng mình được gán. */
    public boolean canManage(Room room, Long userId) {
        return actor.hasRole("ADMIN") || userId.equals(room.assignedStaffId());
    }

    public Optional<Room> findByRocketRoomId(String rocketRoomId) {
        return jdbcTemplate.query(ROOM_SELECT + " WHERE r.rocket_room_id = ?", this::mapRoom, rocketRoomId).stream().findFirst();
    }

    private Room mapRoom(ResultSet rs, int i) throws SQLException {
        return new Room(
                rs.getLong("id"), rs.getString("room_type"), rs.getLong("parent_id"), rs.getLong("parent_user_id"),
                rs.getLong("tutor_id"), rs.getObject("class_application_id") == null ? null : rs.getLong("class_application_id"),
                rs.getString("rocket_room_id"), rs.getString("status"),
                rs.getTimestamp("last_message_at") == null ? null : rs.getTimestamp("last_message_at").toInstant().toString(),
                rs.getString("tutor_profile_status"), rs.getString("application_status"),
                rs.getObject("class_request_id") == null ? null : rs.getLong("class_request_id"),
                rs.getString("request_status"),
                rs.getObject("assigned_staff_id") == null ? null : rs.getLong("assigned_staff_id"),
                rs.getTimestamp("disabled_at") == null ? null : rs.getTimestamp("disabled_at").toInstant().toString());
    }

    // ------------------------------------------------------------ danh sách / chi tiết

    /** Phụ huynh xóa đoạn chat: chỉ ẩn khỏi danh sách của họ, dữ liệu và phía gia sư, nhân viên hỗ trợ không đổi. */
    @Transactional
    public void hideForParent(Long roomId) {
        ParentRef parent = actor.requireParent();
        int updated = jdbcTemplate.update(
                "UPDATE chat_rooms SET parent_hidden_at = now() WHERE id = ? AND parent_id = ?", roomId, parent.parentId());
        if (updated == 0) {
            throw new AppException(ErrorCode.CHAT_ROOM_NOT_FOUND);
        }
    }

    private void unhideForParent(Long roomId) {
        jdbcTemplate.update("UPDATE chat_rooms SET parent_hidden_at = NULL WHERE id = ? AND parent_hidden_at IS NOT NULL", roomId);
    }

    @Transactional(readOnly = true)
    public List<RoomSummary> listMyRooms() {
        Long userId = actor.currentUserId();
        boolean parentSide = actor.hasRole("PARENT");
        // Phụ huynh đã ẩn đoạn chat thì chỉ thấy lại khi có tin nhắn mới hơn mốc ẩn.
        String where = parentSide
                ? "p.user_id = ? AND (r.parent_hidden_at IS NULL OR COALESCE(r.last_message_at, r.created_at) > r.parent_hidden_at)"
                : "r.tutor_id = ?";
        List<Room> rooms = jdbcTemplate.query(
                ROOM_SELECT + " WHERE " + where + " ORDER BY COALESCE(r.last_message_at, r.created_at) DESC",
                this::mapRoom, userId);
        Map<String, Subscription> subscriptions = subscriptionsSafe(userId);
        Viewer viewer = parentSide ? Viewer.PARENT : Viewer.TUTOR;
        return rooms.stream()
                .map(room -> toSummary(room, parentSide, unreadOf(room, viewer, userId, subscriptions)))
                .toList();
    }

    @Transactional(readOnly = true)
    public RoomDetail getDetail(Long roomId) {
        Access access = requireAccess(roomId, true);
        Room room = access.room();
        boolean parentSide = access.viewer() == Viewer.PARENT;
        int unread = access.viewer() == Viewer.STAFF
                ? 0
                : unreadOf(room, access.viewer(), access.userId(), subscriptionsSafe(access.userId()));
        RoomSummary summary = toSummary(room, parentSide, unread);
        if (access.viewer() == Viewer.PARENT) {
            return new RoomDetail(summary, null, tutorInfo(room.tutorId()), classInfo(room.classRequestId()));
        }
        return new RoomDetail(summary, parentInfo(room, access.viewer()), null, classInfo(room.classRequestId()));
    }

    /** Phụ huynh, gia sư và nhân viên hỗ trợ phụ trách (nếu đã gán) kèm trạng thái online. */
    @Transactional(readOnly = true)
    public List<Participant> participants(Long roomId) {
        Room room = requireAccess(roomId, true).room();
        List<Participant> result = new ArrayList<>();
        result.add(participant(room.parentUserId(), "PARENT"));
        result.add(participant(room.tutorId(), "TUTOR"));
        if (room.assignedStaffId() != null) {
            result.add(participant(room.assignedStaffId(), "STAFF"));
        }
        return result;
    }

    private Participant participant(Long userId, String role) {
        return jdbcTemplate.queryForObject(
                "SELECT full_name, avatar_url FROM users WHERE id = ?",
                (rs, i) -> new Participant(userId, rs.getString("full_name"), rs.getString("avatar_url"), role,
                        presence.isOnline(userId)),
                userId);
    }

    private RoomSummary toSummary(Room room, boolean parentSide, int unread) {
        Counterpart counterpart = parentSide
                ? jdbcTemplate.queryForObject(
                        "SELECT id, full_name, avatar_url FROM users WHERE id = ?",
                        (rs, i) -> new Counterpart(rs.getLong("id"), rs.getString("full_name"), rs.getString("avatar_url"), "TUTOR"),
                        room.tutorId())
                : jdbcTemplate.queryForObject(
                        "SELECT id, full_name, avatar_url FROM users WHERE id = ?",
                        (rs, i) -> new Counterpart(rs.getLong("id"), rs.getString("full_name"), rs.getString("avatar_url"), "PARENT"),
                        room.parentUserId());
        Integer pending = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM contracts WHERE room_id = ? AND status = 'PENDING'", Integer.class, room.id());
        return new RoomSummary(room.id(), room.roomType(), room.status(), room.writable(), counterpart,
                room.classApplicationId(), room.classRequestId(), unread,
                room.lastMessageAt(), pending == null ? 0 : pending, room.assignedStaffId(), room.disabled());
    }

    /**
     * Rocket.Chat đếm cả tin riêng của bên kia, nên khi trong số tin mới có tin người xem không được thấy thì chỉ
     * đếm phần họ thấy được (tính từ lần xem cuối).
     */
    int unreadOf(Room room, Viewer viewer, Long userId, Map<String, Subscription> subscriptions) {
        Subscription subscription = subscriptions.get(room.rocketRoomId());
        if (room.disabled() || subscription == null || subscription.unread() == 0) {
            return 0;
        }
        try {
            List<RcMessage> fresh = accounts
                    .withUserAuth(userId, auth -> client.history(auth, room.rocketRoomId(), 50, null))
                    .stream()
                    .filter(m -> isAfter(m.timestamp(), subscription.lastSeen()))
                    .filter(m -> !userId.equals(RocketChatAccountService.userIdOf(m.username())))
                    .toList();
            long visible = fresh.stream()
                    .filter(m -> !m.system() && MessageAudience.visibleTo(viewer, room, m))
                    .count();
            return visible == fresh.size() ? subscription.unread() : (int) visible;
        } catch (AppException e) {
            log.warn("Không đếm được tin chưa đọc của phòng {}: {}", room.id(), e.getMessage());
            return 0;
        }
    }

    private static boolean isAfter(String timestamp, String lastSeen) {
        return lastSeen == null || Instant.parse(timestamp).isAfter(Instant.parse(lastSeen));
    }

    /** Rocket.Chat lỗi thì danh sách vẫn hiển thị với unread = 0. */
    private Map<String, Subscription> subscriptionsSafe(Long userId) {
        try {
            return accounts.withUserAuth(userId, client::subscriptions);
        } catch (AppException e) {
            log.warn("Không lấy được unread từ Rocket.Chat: {}", e.getMessage());
            return Map.of();
        }
    }

    private TutorInfo tutorInfo(Long tutorId) {
        return jdbcTemplate.queryForObject(
                "SELECT university, bio FROM tutors WHERE id = ?",
                (rs, i) -> new TutorInfo(rs.getString("university"), rs.getString("bio")),
                tutorId);
    }

    /** Phone Gate: SĐT chỉ có trong payload khi phòng đã có đề xuất ACCEPTED. */
    private ClassInfo classInfo(Long classRequestId) {
        if (classRequestId == null) {
            return null;
        }
        return jdbcTemplate
                .query(
                        """
                        SELECT COALESCE(u.full_name, cr.student_name) AS student_name,
                               COALESCE(s.grade, cr.student_grade) AS grade,
                               COALESCE(cr.purpose, s.learning_goal, cr.student_learning_goal) AS learning_goal,
                               cr.sessions_per_week, cr.gender_requirement, cr.tutor_requirement, cr.teaching_mode,
                               cr.duration_type, cr.price_per_session, cr.preferred_schedule, cr.class_requirement,
                               CONCAT_WS(', ',
                                   NULLIF(CASE WHEN cr.province IS NOT NULL THEN cr.ward ELSE p.ward END, ''),
                                   NULLIF(COALESCE(cr.province, p.province), '')) AS location
                        FROM class_requests cr
                        LEFT JOIN LATERAL (
                            SELECT lc.student_id
                            FROM classes lc
                            JOIN contracts lctr ON lctr.id = lc.contract_id
                            JOIN chat_rooms lcroom ON lcroom.id = lctr.room_id
                            JOIN class_applications lca ON lca.id = lcroom.class_application_id
                            WHERE lca.class_request_id = cr.id
                            ORDER BY lc.id DESC LIMIT 1
                        ) matched ON TRUE
                        LEFT JOIN students s ON s.id = matched.student_id
                        LEFT JOIN users u ON u.id = matched.student_id
                        LEFT JOIN parents p ON p.id = cr.parent_id
                        WHERE cr.id = ?
                        """,
                        (rs, i) -> new ClassInfo(
                                rs.getString("student_name"),
                                rs.getString("grade"),
                                rs.getString("learning_goal"),
                                rs.getObject("sessions_per_week") == null ? null : rs.getInt("sessions_per_week"),
                                rs.getString("gender_requirement"),
                                rs.getString("tutor_requirement"),
                                rs.getString("teaching_mode"),
                                rs.getString("duration_type"),
                                rs.getBigDecimal("price_per_session"),
                                rs.getString("preferred_schedule"),
                                rs.getString("location"),
                                rs.getString("class_requirement")),
                        classRequestId)
                .stream()
                .findFirst()
                .orElse(null);
    }

    private ParentInfo parentInfo(Room room, Viewer viewer) {
        Map<String, Object> p = jdbcTemplate.queryForMap(
                "SELECT full_name, phone, province, ward FROM parents WHERE id = ?", room.parentId());
        List<java.sql.Timestamp> unlocked = jdbcTemplate.queryForList(
                "SELECT MIN(pm.decided_at) FROM contracts pm LEFT JOIN classes c ON c.contract_id = pm.id"
                        + " WHERE pm.room_id = ? AND pm.status = 'ACCEPTED'"
                        // Gia sư mất SĐT của lớp dạy thử thất bại; nhân viên vẫn xem được.
                        + (viewer == Viewer.TUTOR ? " AND NOT " + TrialContactLock.sql("c") : ""),
                java.sql.Timestamp.class, room.id());
        java.sql.Timestamp unlockedAt = unlocked.isEmpty() ? null : unlocked.get(0);
        boolean phoneUnlocked = unlockedAt != null;
        List<ChildItem> children = jdbcTemplate.query(
                "SELECT s.id, u.full_name, s.grade FROM students s JOIN users u ON u.id = s.id WHERE s.parent_id = ? ORDER BY u.full_name",
                (rs, i) -> new ChildItem(rs.getLong("id"), rs.getString("full_name"), rs.getString("grade")),
                room.parentId());
        return new ParentInfo((String) p.get("full_name"), (String) p.get("province"),
                (String) p.get("ward"), phoneUnlocked ? (String) p.get("phone") : null, phoneUnlocked,
                phoneUnlocked ? unlockedAt.toInstant().toString() : null, children);
    }
}
