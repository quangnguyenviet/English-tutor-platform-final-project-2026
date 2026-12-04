package com.mycompany.englishtutor.module.messaging.service;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.messaging.api.StaffDtos.ReceptionistOption;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient;

import lombok.RequiredArgsConstructor;

/**
 * Tự động gán lễ tân phụ trách cho từng phòng chat: ưu tiên lễ tân đang online, trong đó chọn người đang giữ ít
 * phòng nhất. Quản trị viên không được gán tự động (đã có toàn quyền trên mọi phòng).
 */
@Service
@RequiredArgsConstructor
public class StaffAssignmentService {

    private final JdbcTemplate jdbcTemplate;
    private final PresenceService presence;
    private final RocketChatAccountService accounts;
    private final RocketChatClient client;

    public Optional<Long> pickReceptionist() {
        List<Long> byLoad = jdbcTemplate.queryForList(
                """
                SELECT u.id FROM users u
                WHERE u.role = 'RECEPTIONIST' AND u.status = 'ACTIVE'
                ORDER BY (SELECT COUNT(*) FROM chat_rooms r WHERE r.assigned_staff_id = u.id AND r.status = 'ACTIVE' AND r.disabled_at IS NULL), u.id
                """,
                Long.class);
        return byLoad.stream().filter(presence::isOnline).findFirst().or(() -> byLoad.stream().findFirst());
    }

    /** Người phụ trách tin mới: tính cả tin đang mở và đoạn chat đang giữ, ưu tiên lễ tân đang online. */
    public Optional<Long> pickPostingOwner() {
        List<Long> byLoad = jdbcTemplate.queryForList(
                """
                SELECT u.id FROM users u
                WHERE u.role = 'RECEPTIONIST' AND u.status = 'ACTIVE'
                ORDER BY (SELECT COUNT(*) FROM class_requests cr
                          WHERE cr.assigned_staff_id = u.id AND cr.status IN ('NEW', 'OPEN', 'REMATCH'))
                       + (SELECT COUNT(*) FROM chat_rooms r
                          WHERE r.assigned_staff_id = u.id AND r.status = 'ACTIVE' AND r.disabled_at IS NULL), u.id
                """,
                Long.class);
        return byLoad.stream().filter(presence::isOnline).findFirst().or(() -> byLoad.stream().findFirst());
    }

    /** Người phụ trách tin của đoạn chat, chỉ khi còn là lễ tân đang hoạt động. */
    private Optional<Long> postingOwnerOfRoom(Long roomId) {
        return jdbcTemplate
                .queryForList(
                        """
                        SELECT u.id FROM chat_rooms r
                        JOIN class_applications ca ON ca.id = r.class_application_id
                        JOIN class_requests cr ON cr.id = ca.class_request_id
                        JOIN users u ON u.id = cr.assigned_staff_id
                        WHERE r.id = ? AND u.role = 'RECEPTIONIST' AND u.status = 'ACTIVE'
                        """,
                        Long.class, roomId)
                .stream()
                .findFirst();
    }

    /** Hệ thống tự gán nên {@code assigned_by} là chính lễ tân được gán. */
    public void record(Long roomId, Long staffId, String action) {
        record(roomId, staffId, staffId, action);
    }

    /** Ghi người phụ trách và lịch sử gán; {@code assignedBy} là người thực hiện (Quản trị viên khi gán tay). */
    public void record(Long roomId, Long staffId, Long assignedBy, String action) {
        jdbcTemplate.update(
                """
                UPDATE chat_rooms SET assigned_staff_id = ?, assigned_at = NOW(), assigned_by = ?, updated_at = NOW()
                WHERE id = ?
                """,
                staffId, assignedBy, roomId);
        jdbcTemplate.update(
                "INSERT INTO chat_room_assignments (room_id, staff_id, assigned_by, action) VALUES (?, ?, ?, ?)",
                roomId, staffId, assignedBy, action);
    }

    /** Lễ tân đang hoạt động, xếp từ người đang giữ ít đoạn chat nhất đến nhiều nhất để Quản trị viên chọn gán. */
    public List<ReceptionistOption> receptionistOptions() {
        return jdbcTemplate.query(
                """
                SELECT u.id, u.full_name, u.avatar_url,
                       (SELECT COUNT(*) FROM chat_rooms r
                        WHERE r.assigned_staff_id = u.id AND r.status = 'ACTIVE' AND r.disabled_at IS NULL) AS assigned_rooms
                FROM users u WHERE u.role = 'RECEPTIONIST' AND u.status = 'ACTIVE'
                ORDER BY assigned_rooms, u.full_name, u.id
                """,
                (rs, i) -> new ReceptionistOption(rs.getLong("id"), rs.getString("full_name"), rs.getString("avatar_url"),
                        rs.getInt("assigned_rooms"), presence.isOnline(rs.getLong("id"))));
    }

    public boolean isActiveReceptionist(Long userId) {
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM users WHERE id = ? AND role = 'RECEPTIONIST' AND status = 'ACTIVE')",
                Boolean.class, userId));
    }

    /**
     * Dự phòng khi phòng chưa có người phụ trách (phòng cũ, lúc tạo không có lễ tân) hoặc người phụ trách đã bị
     * khóa. Khóa dòng phòng để hai tin gửi cùng lúc không gán hai lần.
     */
    @Transactional
    public void ensureAssigned(Long roomId) {
        Map<String, Object> room = jdbcTemplate.queryForMap(
                "SELECT assigned_staff_id, rocket_room_id FROM chat_rooms WHERE id = ? FOR UPDATE", roomId);
        Number current = (Number) room.get("assigned_staff_id");
        if (current != null && isActiveStaff(current.longValue())) {
            return;
        }
        postingOwnerOfRoom(roomId).or(this::pickReceptionist).ifPresent(staffId -> {
            invite((String) room.get("rocket_room_id"), staffId);
            record(roomId, staffId, current == null ? "ASSIGNED" : "REASSIGNED");
        });
    }

    /** Thêm nhân viên vào phòng Rocket.Chat để gửi được tin dưới tên của họ; đã là thành viên thì bỏ qua. */
    public void invite(String rocketRoomId, Long staffId) {
        client.inviteToRoom(rocketRoomId, accounts.ensureAccount(staffId).rocketUserId());
    }

    private boolean isActiveStaff(Long userId) {
        return Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                "SELECT role IN ('ADMIN', 'RECEPTIONIST') AND status = 'ACTIVE' FROM users WHERE id = ?",
                Boolean.class, userId));
    }

    /** Người giám sát nhận sự kiện realtime của phòng: lễ tân phụ trách và các Quản trị viên đang hoạt động. */
    public List<Long> supervisorsOf(Long roomId) {
        return jdbcTemplate.queryForList(
                """
                SELECT u.id FROM users u
                WHERE u.status = 'ACTIVE'
                  AND (u.role = 'ADMIN' OR u.id = (SELECT assigned_staff_id FROM chat_rooms WHERE id = ?))
                """,
                Long.class, roomId);
    }
}
