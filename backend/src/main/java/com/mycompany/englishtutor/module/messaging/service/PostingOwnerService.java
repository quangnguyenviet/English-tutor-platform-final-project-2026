package com.mycompany.englishtutor.module.messaging.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.matching.service.ClassRequestAssignmentService;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

/**
 * Nhân viên hỗ trợ phụ trách tin đăng: quyền thao tác trên tin và việc Quản trị viên đổi người phụ trách.
 * Tin không có người phụ trách thì mọi nhân viên hỗ trợ thao tác như trước.
 */
@Service
@RequiredArgsConstructor
public class PostingOwnerService {

    private final JdbcTemplate jdbcTemplate;
    private final MessagingActor actor;
    private final StaffAssignmentService assignment;
    private final ChatOutboxService outbox;
    private final AuditLogService auditLogService;
    private final ClassRequestAssignmentService classRequestAssignment;

    /** Id nhân viên hỗ trợ đang xem để lọc quyền; {@code null} là Quản trị viên (không bị giới hạn). */
    public Long restrictedViewerId() {
        return actor.hasRole("ADMIN") ? null : actor.currentUserId();
    }

    public boolean isAdminActor() {
        return actor.hasRole("ADMIN");
    }

    public boolean canOperate(Long ownerId) {
        Long viewerId = restrictedViewerId();
        return viewerId == null || ownerId == null || ownerId.equals(viewerId);
    }

    /**
     * Quyền thao tác trên đơn trong hộp thư lớp cần gia sư: chỉ nhân viên hỗ trợ đang phụ trách hoặc Quản trị viên.
     * Đơn Chưa gán phải được nhận trước, nên khác {@link #canOperate} (cho phép khi chưa có người phụ trách).
     */
    public boolean canOperateRequest(Long ownerId) {
        Long viewerId = restrictedViewerId();
        return viewerId == null || viewerId.equals(ownerId);
    }

    /**
     * Chặn thao tác nếu người đang đăng nhập không phải nhân viên phụ trách đơn (và không phải Admin).
     * Các bước: ownerOf() lấy người phụ trách từ DB -> canOperateRequest() so với người đang đăng nhập
     * -> không khớp thì ném POSTING_NOT_OWNER. Đơn chưa gán cũng bị chặn: phải "Nhận xử lý" trước.
     */
    public void requireOwnsRequest(Long classRequestId) {
        if (!canOperateRequest(ownerOf(classRequestId))) {
            throw new AppException(ErrorCode.POSTING_NOT_OWNER);
        }
    }

    public void requireCanOperate(Long classRequestId) {
        if (!canOperate(ownerOf(classRequestId))) {
            throw new AppException(ErrorCode.POSTING_NOT_OWNER);
        }
    }

    /**
     * Id nhân viên đang phụ trách đơn (cột class_requests.assigned_staff_id); null nếu chưa ai nhận hoặc không có đơn.
     * queryForList + filter(nonNull) + findFirst: cách viết an toàn khi kết quả rỗng hoặc cột null.
     */
    private Long ownerOf(Long classRequestId) {
        return jdbcTemplate
                .queryForList("SELECT assigned_staff_id FROM class_requests WHERE id = ?", Long.class, classRequestId)
                .stream()
                .filter(Objects::nonNull)
                .findFirst()
                .orElse(null);
    }

    /** Quản trị viên đổi người phụ trách tin; mọi đoạn chat của tin đi theo người mới. */
    @Transactional
    public void transfer(Long classRequestId, Long staffId, HttpServletRequest http) {
        Long adminId = actor.currentUserId();
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT assigned_staff_id FROM class_requests WHERE id = ? FOR UPDATE",
                classRequestId);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.POSTING_NOT_FOUND);
        }
        if (!assignment.isActiveSupportStaff(staffId)) {
            throw new AppException(ErrorCode.CHAT_ASSIGN_STAFF_INVALID);
        }
        Number previous = (Number) rows.get(0).get("assigned_staff_id");
        if (previous != null && previous.longValue() == staffId) {
            return;
        }
        jdbcTemplate.update(
                "UPDATE class_requests SET assigned_staff_id = ?, assigned_at = NOW(), unassigned_reminded_at = NULL, updated_at = NOW() WHERE id = ?",
                staffId, classRequestId);
        classRequestAssignment.recordTransfer(classRequestId, adminId, staffId);
        transferRooms(classRequestId, staffId, adminId);
        auditLogService.log(adminId, "ASSIGN_POSTING_STAFF", "CLASS_REQUEST", classRequestId,
                Map.of("staffId", staffId, "previousStaffId", String.valueOf(previous)), http);
    }

    private void transferRooms(Long classRequestId, Long staffId, Long adminId) {
        List<Map<String, Object>> rooms = jdbcTemplate.queryForList(
                """
                SELECT r.id, r.rocket_room_id, r.assigned_staff_id, r.tutor_id, p.user_id AS parent_user_id
                FROM chat_rooms r
                JOIN class_applications ca ON ca.id = r.class_application_id
                JOIN parents p ON p.id = r.parent_id
                WHERE ca.class_request_id = ?
                FOR UPDATE OF r
                """,
                classRequestId);
        for (Map<String, Object> room : rooms) {
            Number current = (Number) room.get("assigned_staff_id");
            if (current != null && current.longValue() == staffId) {
                continue;
            }
            Long roomId = ((Number) room.get("id")).longValue();
            assignment.invite((String) room.get("rocket_room_id"), staffId);
            assignment.record(roomId, staffId, adminId, current == null ? "ASSIGNED" : "REASSIGNED");
            // Người cũ cũng cần biết để đóng đoạn chat vừa mất quyền xem.
            List<Long> userIds = new ArrayList<>(assignment.supervisorsOf(roomId));
            userIds.add(((Number) room.get("tutor_id")).longValue());
            userIds.add(((Number) room.get("parent_user_id")).longValue());
            if (current != null) {
                userIds.add(current.longValue());
            }
            outbox.publishAfterCommit(userIds.stream().distinct().toList(), "room_status", Map.of("roomId", roomId));
        }
    }
}
