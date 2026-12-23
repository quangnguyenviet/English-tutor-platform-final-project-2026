package com.mycompany.englishtutor.module.matching.service;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.messaging.service.MessagingActor;
import com.mycompany.englishtutor.module.messaging.service.PresenceService;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Phân công nhân viên hỗ trợ cho đơn lớp cần gia sư: tự gán khi đơn mới vào, nhân viên hỗ trợ tự nhận, trả lại, bắt đầu xử lý.
 * Mỗi nhân viên hỗ trợ giữ tối đa {@code max-active-per-support-staff} đơn ở trạng thái Chờ xử lý + Đang xử lý.
 */
@Service
public class ClassRequestAssignmentService {

    /** Khóa tư vấn Postgres để hai thao tác gán/nhận cùng lúc không làm một nhân viên hỗ trợ vượt giới hạn. */
    private static final long ASSIGN_LOCK_KEY = 71_001L;

    private final JdbcTemplate jdbcTemplate;
    private final PresenceService presence;
    private final MessagingActor actor;
    private final AuditLogService auditLogService;
    private final int maxActive;

    public ClassRequestAssignmentService(
            JdbcTemplate jdbcTemplate,
            PresenceService presence,
            MessagingActor actor,
            AuditLogService auditLogService,
            @Value("${app.class-request.max-active-per-support-staff:10}") int maxActive) {
        this.jdbcTemplate = jdbcTemplate;
        this.presence = presence;
        this.actor = actor;
        this.auditLogService = auditLogService;
        this.maxActive = maxActive;
    }

    public int maxActive() {
        return maxActive;
    }

    /** Số đơn đang giữ (Chờ xử lý + Đang xử lý) của một nhân viên hỗ trợ. */
    public int activeLoad(Long staffId) {
        Integer n = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM class_requests WHERE assigned_staff_id = ? AND status IN ('NEW', 'WORKING')",
                Integer.class, staffId);
        return n == null ? 0 : n;
    }

    /**
     * Gán đơn mới cho nhân viên hỗ trợ đang đăng nhập (mở web) và còn dưới giới hạn, ưu tiên người đang giữ ít đơn nhất.
     * Không ai đủ điều kiện thì để đơn Chưa gán.
     */
    @Transactional
    public Optional<Long> autoAssign(Long classRequestId) {
        // Bước 1: lấy khóa tư vấn toàn cục (pg_advisory_xact_lock): hai đơn mới cùng lúc phải xếp hàng, nếu không
        // cả hai cùng thấy "người ít đơn nhất" và dồn về một người.
        lock(); // xếp hàng các lượt gán
        // Bước 2: lấy mọi nhân viên hỗ trợ đang hoạt động kèm số đơn đang giữ, sắp xếp người ít đơn nhất lên đầu.
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT u.id,
                       (SELECT COUNT(*) FROM class_requests cr
                        WHERE cr.assigned_staff_id = u.id AND cr.status IN ('NEW', 'WORKING')) AS load
                FROM users u
                WHERE u.role = 'SUPPORT_STAFF' AND u.status = 'ACTIVE'
                ORDER BY load, u.id
                """);
        // Bước 3: chọn người đầu tiên còn dưới giới hạn số đơn (mặc định 10) VÀ đang online (mở web).
        // Không ai đủ điều kiện -> picked rỗng, đơn để "Chưa gán" cho nhân viên tự nhận.
        Optional<Long> picked = rows.stream()
                .filter(r -> ((Number) r.get("load")).intValue() < maxActive)
                .map(r -> ((Number) r.get("id")).longValue())
                .filter(presence::isOnline)
                .findFirst();
        // Bước 4: có người được chọn thì gán đơn và ghi sự kiện AUTO_ASSIGN (không đổi trạng thái đơn).
        picked.ifPresent(staffId -> {
            jdbcTemplate.update(
                    "UPDATE class_requests SET assigned_staff_id = ?, assigned_at = NOW(), updated_at = NOW() WHERE id = ?",
                    staffId, classRequestId);
            event(classRequestId, null, staffId, "AUTO_ASSIGN");
        });
        return picked;
    }

    /** Nhân viên hỗ trợ tự nhận đơn Chưa gán, hoặc nhận lại đơn đang do nhân viên hỗ trợ khác giữ (chưa đăng lớp).
     * Không bị giới hạn số đơn: giới hạn chỉ áp dụng cho việc hệ thống tự gán. */
    @Transactional
    public void claim(Long classRequestId, HttpServletRequest http) {
        // Bước 1: người đang đăng nhập là người nhận; lấy khóa toàn cục rồi khóa dòng đơn (FOR UPDATE).
        Long staffId = actor.currentUserId();
        lock();
        Map<String, Object> row = lockRequest(classRequestId);
        // Bước 2: đã là chủ đơn rồi thì không nhận lại (CLASS_REQUEST_ALREADY_ASSIGNED).
        Number owner = (Number) row.get("assigned_staff_id");
        if (owner != null && owner.longValue() == staffId) {
            throw new AppException(ErrorCode.CLASS_REQUEST_ALREADY_ASSIGNED);
        }
        // Bước 3: chỉ nhận đơn NEW/WORKING (đơn đã đăng, đã ghép, đã hủy thì không nhận).
        requireActive((String) row.get("status"));
        // Bước 4: ghi người phụ trách mới. Chỉ đổi chủ, KHÔNG đổi trạng thái; đơn đang do nhân viên khác giữ vẫn nhận được.
        jdbcTemplate.update(
                "UPDATE class_requests SET assigned_staff_id = ?, assigned_at = NOW(), updated_at = NOW() WHERE id = ?",
                staffId, classRequestId);
        // Bước 5: ghi sự kiện CLAIM (lịch sử phụ trách) và nhật ký audit.
        event(classRequestId, staffId, staffId, "CLAIM");
        auditLogService.log(staffId, "CLAIM_CLASS_REQUEST", "CLASS_REQUEST", classRequestId, Map.of(), http);
    }

    /** Chủ đơn trả đơn về Chưa gán (chỉ khi chưa đăng lớp). */
    @Transactional
    public void release(Long classRequestId, HttpServletRequest http) {
        // Bước 1: khóa dòng đơn; chỉ chủ đơn hoặc Admin được trả đơn.
        Long staffId = actor.currentUserId();
        Map<String, Object> row = lockRequest(classRequestId);
        requireOwner(row, staffId);
        // Bước 2: chỉ trả đơn chưa đăng (NEW/WORKING); đơn OPEN phải "Gỡ đăng" trước.
        String status = (String) row.get("status");
        if (!"NEW".equals(status) && !"WORKING".equals(status)) {
            throw new AppException(ErrorCode.CLASS_REQUEST_INVALID_STATE);
        }
        // Bước 3: bỏ người phụ trách, đưa về NEW (Chưa gán) và xóa mốc đã nhắc (unassigned_reminded_at).
        jdbcTemplate.update(
                "UPDATE class_requests SET assigned_staff_id = NULL, assigned_at = NULL, status = 'NEW', "
                        + "unassigned_reminded_at = NULL, updated_at = NOW() WHERE id = ?",
                classRequestId);
        event(classRequestId, staffId, null, "RELEASE");
        auditLogService.log(staffId, "RELEASE_CLASS_REQUEST", "CLASS_REQUEST", classRequestId, Map.of(), http);
    }

    /** Chủ đơn bắt đầu xử lý: Chờ xử lý -> Đang xử lý. */
    @Transactional
    public void start(Long classRequestId, HttpServletRequest http) {
        // Bước 1: khóa dòng đơn; chỉ chủ đơn hoặc Admin được bắt đầu xử lý.
        Long staffId = actor.currentUserId();
        Map<String, Object> row = lockRequest(classRequestId);
        requireOwner(row, staffId);
        // Bước 2: chỉ đơn NEW mới "Bắt đầu" được (NEW -> WORKING); trạng thái khác -> CLASS_REQUEST_INVALID_STATE (409).
        if (!"NEW".equals(row.get("status"))) {
            throw new AppException(ErrorCode.CLASS_REQUEST_INVALID_STATE);
        }
        // Bước 3: đổi sang WORKING, ghi sự kiện START và nhật ký audit.
        jdbcTemplate.update("UPDATE class_requests SET status = 'WORKING', updated_at = NOW() WHERE id = ?", classRequestId);
        event(classRequestId, staffId, staffId, "START");
        auditLogService.log(staffId, "START_CLASS_REQUEST", "CLASS_REQUEST", classRequestId, Map.of(), http);
    }

    /** Ghi sự kiện đổi người phụ trách do Quản trị viên (gọi từ {@code PostingOwnerService.transfer}). */
    public void recordTransfer(Long classRequestId, Long adminId, Long staffId) {
        event(classRequestId, adminId, staffId, "TRANSFER");
    }

    /** Chỉ chủ đơn (assigned_staff_id) hoặc Admin được thao tác; ngược lại POSTING_NOT_OWNER (tên mã lỗi là di sản từ module cũ). */
    private void requireOwner(Map<String, Object> row, Long staffId) {
        Number owner = (Number) row.get("assigned_staff_id");
        boolean admin = actor.hasRole("ADMIN");
        if (!admin && (owner == null || owner.longValue() != staffId)) {
            throw new AppException(ErrorCode.POSTING_NOT_OWNER);
        }
    }

    private void requireActive(String status) {
        if (!"NEW".equals(status) && !"WORKING".equals(status)) {
            throw new AppException(ErrorCode.CLASS_REQUEST_INVALID_STATE);
        }
    }

    /** Khóa dòng đơn bằng SELECT ... FOR UPDATE (giữ đến hết transaction) và trả trạng thái + người phụ trách hiện tại. */
    private Map<String, Object> lockRequest(Long id) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT status, assigned_staff_id FROM class_requests WHERE id = ? FOR UPDATE", id);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.CLASS_REQUEST_NOT_FOUND);
        }
        return rows.get(0);
    }

    /** Khóa tư vấn toàn cục theo ASSIGN_LOCK_KEY: tự nhả khi transaction kết thúc, dùng để xếp hàng việc gán/nhận đơn. */
    private void lock() {
        jdbcTemplate.queryForObject("SELECT pg_advisory_xact_lock(?)::text", String.class, ASSIGN_LOCK_KEY);
    }

    /** Ghi một dòng lịch sử phụ trách (class_request_events): ai làm (actor), giao cho ai (target), hành động gì (CLAIM/RELEASE/START/...). */
    private void event(Long classRequestId, Long actorId, Long targetStaffId, String action) {
        jdbcTemplate.update(
                "INSERT INTO class_request_events (class_request_id, actor_id, target_staff_id, action) VALUES (?, ?, ?, ?)",
                classRequestId, actorId, targetStaffId, action);
    }
}
