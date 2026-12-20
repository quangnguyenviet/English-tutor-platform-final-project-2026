package com.mycompany.englishtutor.module.classroom.service;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.messaging.service.MessagingActor;
import com.mycompany.englishtutor.module.messaging.service.PostingOwnerService;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;
import com.mycompany.englishtutor.shared.util.TrialContactLock;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

/** Nhân viên hỗ trợ / Admin phản hồi báo cáo dạy thử thành công của lớp đang chờ duyệt. */
@Service
@RequiredArgsConstructor
public class TrialReportReviewService {
    private final JdbcTemplate jdbcTemplate;
    private final PostingOwnerService postingOwner;
    private final MessagingActor actor;
    private final AuditLogService auditLogService;

    /** Lớp có đơn thì chỉ nhân viên hỗ trợ phụ trách đơn hoặc Quản trị viên được phản hồi. */
    @Transactional(readOnly = true)
    public void requireOperator(Long classId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT ca.class_request_id
                FROM classes c
                LEFT JOIN contracts ctr ON ctr.id = c.contract_id
                LEFT JOIN chat_rooms room ON room.id = ctr.room_id
                LEFT JOIN class_applications ca ON ca.id = room.class_application_id
                WHERE c.id = ?
                """,
                classId);
        if (rows.isEmpty()) throw new AppException(ErrorCode.CLASS_NOT_FOUND);
        Number requestId = (Number) rows.get(0).get("class_request_id");
        if (requestId != null) postingOwner.requireOwnsRequest(requestId.longValue());
    }

    /**
     * Không đồng ý báo cáo thành công: đánh dấu báo cáo bị bác (như báo cáo thất bại bị bác),
     * lớp học thử tiếp và gia sư báo cáo lại được. Đã yêu cầu phụ huynh đóng tiền thì không bác nữa.
     */
    @Transactional
    public void reject(Long classId, String reason, HttpServletRequest http) {
        requireOperator(classId);
        Map<String, Object> cl = jdbcTemplate.queryForList(
                        "SELECT status, tutor_id, class_name FROM classes WHERE id = ? FOR UPDATE", classId)
                .get(0);
        List<Map<String, Object>> report = jdbcTemplate.queryForList(
                "SELECT tr.id, tr.outcome FROM trial_reports tr WHERE tr.class_id = ? AND"
                        + TrialContactLock.notRejected("tr")
                        + "ORDER BY tr.created_at DESC, tr.id DESC LIMIT 1",
                classId);
        Integer requested = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM payments WHERE class_id = ? AND payer_type = 'PARENT'"
                        + " AND amount IS NOT NULL AND status <> 'CANCELLED'",
                Integer.class, classId);
        if (!"TRIAL".equals(cl.get("status")) || report.isEmpty() || !"SUCCESS".equals(report.get(0).get("outcome"))
                || (requested != null && requested > 0)) {
            throw new AppException(ErrorCode.TRIAL_REPORT_NOT_REVIEWABLE);
        }
        Long actorId = actor.currentUserId();
        Long reportId = ((Number) report.get(0).get("id")).longValue();
        jdbcTemplate.update(
                """
                WITH task AS (
                    INSERT INTO trial_report_tasks (trial_report_id, status, assigned_to, resolved_by, resolved_at, resolution)
                    VALUES (?, 'RESOLVED', ?, ?, NOW(), 'REPORT_REJECTED') RETURNING id
                )
                INSERT INTO trial_report_task_histories (task_id, actor_id, action)
                SELECT id, ?, 'REJECT_REPORT' FROM task
                """,
                reportId, actorId, actorId, actorId);
        jdbcTemplate.update(
                """
                INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
                VALUES (?, 'Báo cáo dạy thử không được chấp nhận', ?, 'CLASS', ?)
                """,
                cl.get("tutor_id"),
                "Trung tâm chưa đồng ý báo cáo dạy thử thành công của lớp " + cl.get("class_name")
                        + ". Lý do: " + reason + ". Lớp tiếp tục học thử, bạn có thể báo cáo lại sau.",
                classId);
        auditLogService.log(actorId, "REJECT_TRIAL_SUCCESS_REPORT", "CLASS", classId,
                Map.of("reportId", reportId, "reason", reason), http);
    }
}
