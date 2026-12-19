package com.mycompany.englishtutor.module.messaging.service;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.MessagePage;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ContractItem;
import com.mycompany.englishtutor.module.messaging.api.StaffDtos.PiiEventItem;
import com.mycompany.englishtutor.module.messaging.api.StaffDtos.PostingStaffItem;
import com.mycompany.englishtutor.module.messaging.api.StaffDtos.StaffContractItem;
import com.mycompany.englishtutor.module.messaging.api.StaffDtos.StaffRoomItem;
import com.mycompany.englishtutor.module.messaging.api.StaffDtos.StaffRoomPage;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.module.messaging.api.StaffDtos.Transcript;
import com.mycompany.englishtutor.module.messaging.api.StaffDtos.TrialClassItem;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

/** Nhân viên hỗ trợ/Admin: duyệt tin đăng, xem transcript chỉ đọc, log kiểm duyệt, lớp dạy thử từ chat. */
@Service
@RequiredArgsConstructor
public class StaffMessagingService {

    /** Lần vi phạm tính cờ: tin bị chặn do phụ huynh hoặc gia sư của phòng gửi (không tính nhân viên). */
    /** Nhân viên hỗ trợ chỉ thấy đoạn chat được gán cho mình; Quản trị viên thấy tất cả (tham số: là Admin, id người xem). */
    private static final String SCOPE = "(? OR r.assigned_staff_id = ?)";

    private static final String VIOLATION = "e.type = 'PII_BLOCKED' AND e.user_id IN (p.user_id, r.tutor_id)";

    private final JdbcTemplate jdbcTemplate;
    private final MessagingActor actor;
    private final AuditLogService auditLogService;
    private final ChatMessageService messages;
    private final ContractReader contractReader;
    private final ChatOutboxService outbox;
    private final ChatRoomService rooms;
    private final StaffAssignmentService assignment;
    private final PostingOwnerService postingOwner;

    // ------------------------------------------------------------ tin đăng

    @Transactional(readOnly = true)
    public List<PostingStaffItem> listPostings(String status) {
        String filter = status == null || status.isBlank() ? "cr.status IN ('NEW', 'WORKING', 'OPEN')" : "cr.status = ?";
        java.util.ArrayList<Object> args = new java.util.ArrayList<>();
        if (status != null && !status.isBlank()) {
            args.add(status);
        }
        return jdbcTemplate.query(
                """
                SELECT cr.id, cr.status, p.full_name, p.phone, cr.purpose, cr.province, cr.ward, cr.class_requirement,
                       cr.created_at,
                       (SELECT COUNT(*) FROM class_applications ca WHERE ca.class_request_id = cr.id AND ca.status IN ('APPLIED', 'SELECTED')) AS cnt
                FROM class_requests cr JOIN parents p ON p.id = cr.parent_id
                WHERE cr.source = 'POSTING' AND """ + " " + filter + " ORDER BY cr.id DESC LIMIT 200",
                (rs, i) -> new PostingStaffItem(rs.getLong("id"), rs.getString("status"), rs.getString("full_name"),
                        rs.getString("phone"), rs.getString("purpose"), rs.getString("province"), rs.getString("ward"),
                        rs.getString("class_requirement"), rs.getInt("cnt"), rs.getTimestamp("created_at").toInstant().toString()),
                args.toArray());
    }

    /** Duyệt tin: NEW → OPEN để gia sư ứng tuyển. */
    @Transactional
    public void approvePosting(Long id, HttpServletRequest http) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT status, parent_id FROM class_requests WHERE id = ? AND source = 'POSTING' FOR UPDATE", id);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.POSTING_NOT_FOUND);
        }
        if (!"WORKING".equals(rows.get(0).get("status"))) {
            throw new AppException(ErrorCode.POSTING_INVALID_STATE);
        }
        postingOwner.requireOwnsRequest(id);
        Long userId = actor.currentUserId();
        jdbcTemplate.update("UPDATE class_requests SET status = 'OPEN', handled_by = ?, updated_at = NOW() WHERE id = ?", userId, id);
        Long parentUserId = jdbcTemplate.queryForObject(
                "SELECT user_id FROM parents WHERE id = ?", Long.class, rows.get(0).get("parent_id"));
        outbox.notifyUser(parentUserId, "Lớp của bạn đã được duyệt",
                "Tin tìm gia sư của bạn đã được đăng. Gia sư có thể bắt đầu ứng tuyển.", "CLASS_REQUEST", id);
        auditLogService.log(userId, "APPROVE_POSTING", "CLASS_REQUEST", id, Map.of("status", "OPEN"), http);
    }

    /** Hủy tin kèm lý do: phụ huynh nhận thông báo và được tạo tin mới. */
    @Transactional
    public void rejectPosting(Long id, String reason, HttpServletRequest http) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT status, parent_id FROM class_requests WHERE id = ? AND source = 'POSTING' FOR UPDATE", id);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.POSTING_NOT_FOUND);
        }
        String status = (String) rows.get(0).get("status");
        if (!"NEW".equals(status) && !"WORKING".equals(status) && !"OPEN".equals(status)) {
            throw new AppException(ErrorCode.POSTING_INVALID_STATE);
        }
        postingOwner.requireOwnsRequest(id);
        Long userId = actor.currentUserId();
        jdbcTemplate.update(
                "UPDATE class_requests SET status = 'CANCELLED', cancel_reason = ?, handled_by = ?, updated_at = NOW() WHERE id = ?",
                reason.strip(), userId, id);
        jdbcTemplate.update("UPDATE class_applications SET status = 'REJECTED' WHERE class_request_id = ? AND status = 'APPLIED'", id);
        Long parentUserId = jdbcTemplate.queryForObject(
                "SELECT user_id FROM parents WHERE id = ?", Long.class, rows.get(0).get("parent_id"));
        outbox.notifyUser(parentUserId, "Tin đăng bị hủy", "Tin tìm gia sư của bạn đã bị hủy. Lý do: " + reason.strip(),
                "CLASS_REQUEST", id);
        auditLogService.log(userId, "REJECT_POSTING", "CLASS_REQUEST", id, Map.of("reason", reason.strip()), http);
    }

    // ------------------------------------------------------------ phòng chat

    @Transactional(readOnly = true)
    public StaffRoomPage listRooms(String roomType, Boolean hasPending, Boolean flagged, String search, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);
        StringBuilder where = new StringBuilder(" WHERE " + SCOPE + " ");
        java.util.ArrayList<Object> args = new java.util.ArrayList<>(scopeArgs());
        if (roomType != null && !roomType.isBlank()) {
            where.append(" AND r.room_type = ? ");
            args.add("APPLICATION".equals(roomType) ? "APPLICATION" : "DIRECT");
        }
        if (Boolean.TRUE.equals(hasPending)) {
            where.append(" AND EXISTS (SELECT 1 FROM contracts x WHERE x.room_id = r.id AND x.status = 'PENDING') ");
        }
        if (Boolean.TRUE.equals(flagged)) {
            where.append(" AND EXISTS (SELECT 1 FROM chat_pii_events e WHERE e.room_id = r.id AND " + VIOLATION + ") ");
        }
        if (search != null && !search.isBlank()) {
            where.append(" AND (LOWER(pu.full_name) LIKE LOWER(?) OR LOWER(tu.full_name) LIKE LOWER(?)) ");
            String term = "%" + search.strip() + "%";
            args.add(term);
            args.add(term);
        }
        String from = roomSelect();
        String countSql = "SELECT COUNT(*) FROM chat_rooms r JOIN parents p ON p.id = r.parent_id JOIN users pu ON pu.id = p.user_id JOIN users tu ON tu.id = r.tutor_id LEFT JOIN class_applications ca ON ca.id = r.class_application_id" + where;
        long total = jdbcTemplate.queryForObject(countSql, Long.class, args.toArray());
        java.util.ArrayList<Object> listArgs = new java.util.ArrayList<>(args);
        listArgs.add(safeSize);
        listArgs.add(safePage * safeSize);
        List<StaffRoomItem> items = jdbcTemplate.query(from + where + " ORDER BY blocked DESC, COALESCE(r.last_message_at, r.created_at) DESC LIMIT ? OFFSET ?",
                (rs, i) -> mapRoom(rs), listArgs.toArray());
        PageResponse<StaffRoomItem> response = PageResponse.of(items, safePage, safeSize, total);
        int pending = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM contracts x JOIN chat_rooms r ON r.id = x.room_id "
                        + "WHERE x.status = 'PENDING' AND " + SCOPE,
                Integer.class, scopeArgs().toArray());
        int classes = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM chat_rooms r WHERE r.status = 'ACTIVE' AND " + SCOPE,
                Integer.class, scopeArgs().toArray());
        int flaggedRooms = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM chat_rooms r JOIN parents p ON p.id = r.parent_id WHERE " + SCOPE + " AND EXISTS "
                        + "(SELECT 1 FROM chat_pii_events e WHERE e.room_id = r.id AND " + VIOLATION + ")",
                Integer.class, scopeArgs().toArray());
        return new StaffRoomPage(response, pending, classes, flaggedRooms);
    }

    // ------------------------------------------------------------ hợp đồng

    /** Hợp đồng trong phạm vi nhân viên hỗ trợ phụ trách (Admin thấy tất cả), lọc theo trạng thái và từ khóa. */
    @Transactional(readOnly = true)
    public PageResponse<StaffContractItem> listContracts(String status, String search, int page, int size) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 50);
        StringBuilder where = new StringBuilder(" WHERE " + SCOPE + " ");
        java.util.ArrayList<Object> args = new java.util.ArrayList<>(scopeArgs());
        if (status != null && !status.isBlank()) {
            where.append(" AND p.status = ? ");
            args.add(status);
        }
        if (search != null && !search.isBlank()) {
            where.append(" AND (LOWER(pu.full_name) LIKE LOWER(?) OR LOWER(tu.full_name) LIKE LOWER(?) "
                    + "OR LOWER(COALESCE(su.full_name, p.student_name)) LIKE LOWER(?)) ");
            String term = "%" + search.strip() + "%";
            args.add(term);
            args.add(term);
            args.add(term);
        }
        String from = """
                SELECT p.id, p.room_id, p.version, p.status, pu.full_name AS parent_name, tu.full_name AS tutor_name,
                       COALESCE(su.full_name, p.student_name) AS student_name, p.class_type, p.price_per_session,
                       p.start_date, (p.created_by = 'STAFF') AS authored_by_staff, p.created_at, p.decided_at
                FROM contracts p
                JOIN chat_rooms r ON r.id = p.room_id
                JOIN parents par ON par.id = r.parent_id
                JOIN users pu ON pu.id = par.user_id
                JOIN users tu ON tu.id = r.tutor_id
                LEFT JOIN students s ON s.id = p.student_id
                LEFT JOIN users su ON su.id = s.id
                """;
        String countSql = "SELECT COUNT(*) FROM contracts p JOIN chat_rooms r ON r.id = p.room_id "
                + "JOIN parents par ON par.id = r.parent_id JOIN users pu ON pu.id = par.user_id "
                + "JOIN users tu ON tu.id = r.tutor_id LEFT JOIN students s ON s.id = p.student_id "
                + "LEFT JOIN users su ON su.id = s.id" + where;
        long total = jdbcTemplate.queryForObject(countSql, Long.class, args.toArray());
        java.util.ArrayList<Object> listArgs = new java.util.ArrayList<>(args);
        listArgs.add(safeSize);
        listArgs.add(safePage * safeSize);
        List<StaffContractItem> items = jdbcTemplate.query(
                from + where + " ORDER BY p.created_at DESC LIMIT ? OFFSET ?",
                (rs, i) -> mapContract(rs), listArgs.toArray());
        return PageResponse.of(items, safePage, safeSize, total);
    }

    /** Chi tiết một hợp đồng (chỉ trong phạm vi nhân viên hỗ trợ phụ trách; Admin xem mọi hợp đồng). */
    @Transactional(readOnly = true)
    public ContractItem contractDetail(Long id) {
        List<Long> rows = jdbcTemplate.query(
                "SELECT p.id FROM contracts p JOIN chat_rooms r ON r.id = p.room_id WHERE p.id = ? AND " + SCOPE,
                (rs, i) -> rs.getLong("id"), withScope(id));
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.CONTRACT_NOT_FOUND);
        }
        return contractReader.findById(id, ChatRoomService.Viewer.STAFF).orElseThrow(() -> new AppException(ErrorCode.CONTRACT_NOT_FOUND));
    }

    private static StaffContractItem mapContract(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new StaffContractItem(rs.getLong("id"), rs.getLong("room_id"), rs.getInt("version"), rs.getString("status"),
                rs.getString("parent_name"), rs.getString("tutor_name"), rs.getString("student_name"), rs.getString("class_type"),
                rs.getBigDecimal("price_per_session"), rs.getString("start_date"), rs.getBoolean("authored_by_staff"),
                rs.getTimestamp("created_at").toInstant().toString(),
                rs.getTimestamp("decided_at") == null ? null : rs.getTimestamp("decided_at").toInstant().toString());
    }

    @Transactional
    public Transcript transcript(Long roomId, String before, Integer limit) {
        StaffRoomItem room = jdbcTemplate
                .query(roomSelect() + " WHERE r.id = ? AND " + SCOPE, (rs, i) -> mapRoom(rs), withScope(roomId))
                .stream().findFirst()
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_ROOM_NOT_FOUND));
        MessagePage page = messages.history(roomId, before, limit);
        auditLogService.log(actor.currentUserId(), "VIEW_CHAT_TRANSCRIPT", "CHAT_ROOM", roomId, null, null);
        return new Transcript(room, page, contractReader.findByRoom(roomId, ChatRoomService.Viewer.STAFF), listPiiEvents(roomId, null));
    }

    // ------------------------------------------------------------ vô hiệu / mở lại đoạn chat

    /** Chỉ khóa phòng này; đề xuất đang chờ hết hiệu lực và không được khôi phục khi mở lại. */
    @Transactional
    public void disableRoom(Long roomId, String reason, HttpServletRequest http) {
        Long userId = actor.currentUserId();
        ChatRoomService.Room room = lockManageableRoom(roomId, userId);
        if (room.disabled()) {
            throw new AppException(ErrorCode.CHAT_ROOM_INVALID_STATE);
        }
        jdbcTemplate.update(
                """
                UPDATE chat_rooms SET disabled_at = NOW(), disabled_by = ?, disabled_reason = ?, updated_at = NOW()
                WHERE id = ?
                """,
                userId, reason.strip(), roomId);
        jdbcTemplate.update(
                "UPDATE contracts SET status = 'EXPIRED', decided_at = NOW() WHERE room_id = ? AND status = 'PENDING'",
                roomId);
        auditLogService.log(userId, "DISABLE_CHAT_ROOM", "CHAT_ROOM", roomId, Map.of("reason", reason.strip()), http);
        publishStatus(room);
    }

    @Transactional
    public void enableRoom(Long roomId, HttpServletRequest http) {
        Long userId = actor.currentUserId();
        ChatRoomService.Room room = lockManageableRoom(roomId, userId);
        if (!room.disabled()) {
            throw new AppException(ErrorCode.CHAT_ROOM_INVALID_STATE);
        }
        Boolean byAdmin = jdbcTemplate.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM chat_rooms r JOIN users u ON u.id = r.disabled_by WHERE r.id = ? AND u.role = 'ADMIN')",
                Boolean.class, roomId);
        if (Boolean.TRUE.equals(byAdmin) && !actor.hasRole("ADMIN")) {
            throw new AppException(ErrorCode.CHAT_ENABLE_ADMIN_ONLY);
        }
        jdbcTemplate.update(
                """
                UPDATE chat_rooms SET disabled_at = NULL, disabled_by = NULL, disabled_reason = NULL, updated_at = NOW()
                WHERE id = ?
                """,
                roomId);
        auditLogService.log(userId, "ENABLE_CHAT_ROOM", "CHAT_ROOM", roomId, null, http);
        publishStatus(room);
    }

    /** Quản trị viên gán (hoặc chuyển) đoạn chat cho một nhân viên hỗ trợ đang hoạt động. */
    @Transactional
    public void assignRoom(Long roomId, Long staffId, HttpServletRequest http) {
        Long adminId = actor.currentUserId();
        jdbcTemplate.queryForList("SELECT id FROM chat_rooms WHERE id = ? FOR UPDATE", Long.class, roomId);
        ChatRoomService.Room room = rooms.find(roomId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_ROOM_NOT_FOUND));
        if (!assignment.isActiveSupportStaff(staffId)) {
            throw new AppException(ErrorCode.CHAT_ASSIGN_STAFF_INVALID);
        }
        Long previous = room.assignedStaffId();
        if (staffId.equals(previous)) {
            return;
        }
        assignment.invite(room.rocketRoomId(), staffId);
        assignment.record(roomId, staffId, adminId, previous == null ? "ASSIGNED" : "REASSIGNED");
        auditLogService.log(adminId, previous == null ? "ASSIGN_CHAT_ROOM" : "REASSIGN_CHAT_ROOM", "CHAT_ROOM", roomId,
                Map.of("staffId", staffId, "previousStaffId", String.valueOf(previous)), http);
        // Người cũ cũng cần biết để đóng đoạn chat vừa mất quyền xem.
        List<Long> userIds = new java.util.ArrayList<>(room.participantUserIds());
        userIds.addAll(assignment.supervisorsOf(roomId));
        userIds.add(staffId);
        if (previous != null) {
            userIds.add(previous);
        }
        outbox.publishAfterCommit(userIds.stream().distinct().toList(), "room_status", Map.of("roomId", roomId));
    }

    private ChatRoomService.Room lockManageableRoom(Long roomId, Long userId) {
        jdbcTemplate.queryForList("SELECT id FROM chat_rooms WHERE id = ? FOR UPDATE", Long.class, roomId);
        ChatRoomService.Room room = rooms.find(roomId)
                .orElseThrow(() -> new AppException(ErrorCode.CHAT_ROOM_NOT_FOUND));
        if (!rooms.canManage(room, userId)) {
            throw new AppException(ErrorCode.CHAT_STAFF_NOT_ASSIGNED);
        }
        return room;
    }

    /** Báo cho các phòng đang mở trên trình duyệt tải lại trạng thái. */
    private void publishStatus(ChatRoomService.Room room) {
        List<Long> userIds = new java.util.ArrayList<>(room.participantUserIds());
        userIds.addAll(assignment.supervisorsOf(room.id()));
        outbox.publishAfterCommit(userIds.stream().distinct().toList(), "room_status", Map.of("roomId", room.id()));
    }

    // ------------------------------------------------------------ log kiểm duyệt

    @Transactional(readOnly = true)
    public List<PiiEventItem> listPiiEvents(Long roomId, String type) {
        StringBuilder where = new StringBuilder(" WHERE TRUE ");
        java.util.ArrayList<Object> args = new java.util.ArrayList<>();
        // Nhân viên hỗ trợ chỉ thấy sự kiện của đoạn chat được gán cho mình.
        where.append(" AND " + SCOPE + " ");
        args.addAll(scopeArgs());
        if (roomId != null) {
            where.append(" AND e.room_id = ? ");
            args.add(roomId);
        }
        if (type != null && !type.isBlank()) {
            where.append(" AND e.type = ? ");
            args.add(type);
        }
        return jdbcTemplate.query(
                """
                SELECT e.id, e.room_id, e.type, su.full_name AS sender_name, e.detail::text AS detail,
                       e.blocked_text, e.rc_message_id,
                       ru.full_name AS reviewer_name, e.reviewed_at, e.review_note, e.created_at
                FROM chat_pii_events e
                JOIN chat_rooms r ON r.id = e.room_id
                LEFT JOIN users su ON su.id = e.user_id
                LEFT JOIN users ru ON ru.id = e.reviewed_by
                """ + where + " ORDER BY e.id DESC LIMIT 200",
                (rs, i) -> new PiiEventItem(rs.getLong("id"), rs.getLong("room_id"), rs.getString("type"),
                        rs.getString("sender_name"), rs.getString("detail"), rs.getString("blocked_text"),
                        rs.getString("rc_message_id"), rs.getString("reviewer_name"),
                        rs.getTimestamp("reviewed_at") == null ? null : rs.getTimestamp("reviewed_at").toInstant().toString(),
                        rs.getString("review_note"), rs.getTimestamp("created_at").toInstant().toString()),
                args.toArray());
    }

    /** Đánh dấu đã xem xét một tin bị chặn; tin không bao giờ tự động công khai lại. */
    @Transactional
    public void reviewPiiEvent(Long eventId, String note, HttpServletRequest http) {
        Long userId = actor.currentUserId();
        int updated = jdbcTemplate.update(
                "UPDATE chat_pii_events SET reviewed_by = ?, reviewed_at = NOW(), review_note = ? WHERE id = ? AND type = 'PII_BLOCKED'",
                userId, note, eventId);
        if (updated == 0) {
            throw new AppException(ErrorCode.PII_REVIEW_NOT_FOUND);
        }
        auditLogService.log(userId, "REVIEW_PII_EVENT", "CHAT_PII_EVENT", eventId, null, http);
    }

    // ------------------------------------------------------------ lớp dạy thử tạo từ chat

    /** Lớp {@code TRIAL} tạo từ đề xuất (cả hai luồng) để Nhân viên hỗ trợ theo dõi và xác nhận sau dạy thử. */
    @Transactional(readOnly = true)
    public List<TrialClassItem> listTrialClasses() {
        return jdbcTemplate.query(
                """
                SELECT c.id, c.class_name, tu.full_name AS tutor_name, su.full_name AS student_name,
                       pa.full_name AS parent_name, c.class_type, c.trial_date, c.created_at, ca.class_request_id
                FROM classes c
                JOIN users tu ON tu.id = c.tutor_id
                JOIN users su ON su.id = c.student_id
                JOIN students s ON s.id = c.student_id
                JOIN parents pa ON pa.id = s.parent_id
                LEFT JOIN contracts ctr ON ctr.id = c.contract_id
                LEFT JOIN chat_rooms room ON room.id = ctr.room_id
                LEFT JOIN class_applications ca ON ca.id = room.class_application_id
                WHERE c.contract_id IS NOT NULL AND c.status = 'TRIAL'
                ORDER BY c.id DESC LIMIT 200
                """,
                (rs, i) -> new TrialClassItem(rs.getLong("id"), rs.getString("class_name"), rs.getString("tutor_name"),
                        rs.getString("student_name"), rs.getString("parent_name"), rs.getString("class_type"),
                        rs.getString("trial_date"), rs.getTimestamp("created_at").toInstant().toString(),
                        rs.getObject("class_request_id") == null ? null : rs.getLong("class_request_id")));
    }

    private List<Object> scopeArgs() {
        return List.of(actor.hasRole("ADMIN"), actor.currentUserId());
    }

    private Object[] withScope(Object first) {
        List<Object> args = new java.util.ArrayList<>();
        args.add(first);
        args.addAll(scopeArgs());
        return args.toArray();
    }

    private static String roomSelect() {
        return """
                SELECT r.id, r.room_type, r.status, pu.full_name AS parent_name, tu.full_name AS tutor_name,
                       r.class_application_id, ca.class_request_id, r.last_message_at, r.created_at,
                       NULL AS last_message,
                       (SELECT COUNT(*) FROM contracts x WHERE x.room_id = r.id AND x.status = 'PENDING') AS pending,
                       (SELECT COUNT(*) FROM contracts x WHERE x.room_id = r.id AND x.status = 'ACCEPTED') AS accepted,
                       (SELECT COUNT(*) FROM chat_pii_events e WHERE e.room_id = r.id AND %s) AS blocked,
                       r.assigned_staff_id, ast.full_name AS assigned_staff_name,
                       r.disabled_at, du.full_name AS disabled_by_name, du.role AS disabled_by_role, r.disabled_reason
                FROM chat_rooms r
                LEFT JOIN users ast ON ast.id = r.assigned_staff_id
                LEFT JOIN users du ON du.id = r.disabled_by
                JOIN parents p ON p.id = r.parent_id
                JOIN users pu ON pu.id = p.user_id
                JOIN users tu ON tu.id = r.tutor_id
                LEFT JOIN class_applications ca ON ca.id = r.class_application_id
                """.formatted(VIOLATION);
    }

    private static StaffRoomItem mapRoom(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new StaffRoomItem(rs.getLong("id"), rs.getString("room_type"), rs.getString("status"),
                rs.getString("parent_name"), rs.getString("tutor_name"),
                rs.getObject("class_application_id") == null ? null : rs.getLong("class_application_id"),
                rs.getObject("class_request_id") == null ? null : rs.getLong("class_request_id"),
                rs.getInt("pending"), rs.getInt("accepted"), rs.getInt("blocked"),
                rs.getString("last_message"),
                rs.getTimestamp("last_message_at") == null ? null : rs.getTimestamp("last_message_at").toInstant().toString(),
                rs.getTimestamp("created_at").toInstant().toString(),
                rs.getObject("assigned_staff_id") == null ? null : rs.getLong("assigned_staff_id"),
                rs.getString("assigned_staff_name"),
                rs.getTimestamp("disabled_at") == null ? null : rs.getTimestamp("disabled_at").toInstant().toString(),
                rs.getString("disabled_by_name"), "ADMIN".equals(rs.getString("disabled_by_role")),
                rs.getString("disabled_reason"));
    }
}
