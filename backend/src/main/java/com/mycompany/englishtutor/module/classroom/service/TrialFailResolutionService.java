package com.mycompany.englishtutor.module.classroom.service;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.matching.api.request.CancelClassRequest;
import com.mycompany.englishtutor.module.matching.service.MatchingLifecycleSupport;
import com.mycompany.englishtutor.module.matching.service.StaffClassRequestService;
import com.mycompany.englishtutor.module.messaging.service.PostingOwnerService;
import com.mycompany.englishtutor.module.payment.service.PaymentService;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

/** Hai cách nhân viên hỗ trợ quyết định trên lớp {@code TRIAL_FAIL}: xác nhận hủy lớp, hoặc bác báo cáo của gia sư. */
@Service
@RequiredArgsConstructor
public class TrialFailResolutionService {

    private final JdbcTemplate jdbcTemplate;
    private final StaffClassRequestService staffClassRequestService;
    private final MatchingLifecycleSupport lifecycle;
    private final PaymentService paymentService;
    private final PostingOwnerService postingOwner;

    private record FailedClass(Long id, Long tutorId, Long studentId, String name, Long requestId, String requestStatus) {}

    /** Hủy lớp học thử và đơn tìm gia sư của lớp (nếu có). */
    @Transactional
    public void cancelClass(Long classId, String reportNote, HttpServletRequest http) {
        FailedClass cl = lockFailedClass(classId);
        String reason = "Dạy thử không thành công" + (reportNote == null ? "" : ": " + reportNote);
        if (cl.requestId() != null) {
            // Đơn đã ghép sang lớp mới thì hủy đơn sẽ hủy nhầm lớp đó.
            if (lifecycle.findLatestClass(cl.requestId()).filter(latest -> latest.id().equals(classId)).isEmpty()) {
                throw new AppException(ErrorCode.TRIAL_REPORT_TASK_NOT_ACTIONABLE);
            }
            if (!"CANCELLED".equals(cl.requestStatus())) {
                staffClassRequestService.cancel(
                        cl.requestId(), CancelClassRequest.builder().reason(reason).build(), http);
            }
            lifecycle.terminateTutor(cl.requestId(), cl.tutorId());
        }
        paymentService.cancelDraftPayment(classId);
        jdbcTemplate.update(
                "UPDATE lessons SET status = 'HIDDEN', updated_at = NOW() WHERE class_id = ? AND status = 'PUBLISHED'",
                classId);
        jdbcTemplate.update("UPDATE classes SET status = 'CANCELLED', updated_at = NOW() WHERE id = ?", classId);
        String content = "Lớp " + cl.name() + " đã được trung tâm xác nhận hủy do dạy thử không thành công.";
        lifecycle.notifyUser(cl.tutorId(), "Lớp học đã bị hủy", content, "CLASS", classId);
        lifecycle.notifyUser(cl.studentId(), "Lớp học đã bị hủy", content, "CLASS", classId);
    }

    /** Không chấp nhận báo cáo: lớp học thử tiếp, gia sư báo cáo lại được sau. */
    @Transactional
    public void reopenTrial(Long classId) {
        FailedClass cl = lockFailedClass(classId);
        if (cl.requestId() != null && !"MATCHED".equals(cl.requestStatus())) {
            throw new AppException(ErrorCode.TRIAL_REPORT_TASK_NOT_ACTIONABLE);
        }
        jdbcTemplate.update("UPDATE classes SET status = 'TRIAL', updated_at = NOW() WHERE id = ?", classId);
        lifecycle.notifyUser(cl.tutorId(), "Báo cáo dạy thử không được chấp nhận",
                "Trung tâm chưa chấp nhận báo cáo dạy thử không thành công của lớp " + cl.name()
                        + ". Lớp tiếp tục học thử, bạn có thể báo cáo lại sau.",
                "CLASS", classId);
    }

    private FailedClass lockFailedClass(Long classId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT c.tutor_id, c.student_id, c.class_name, c.status, ca.class_request_id, cr.status AS request_status
                FROM classes c
                LEFT JOIN contracts ctr ON ctr.id = c.contract_id
                LEFT JOIN chat_rooms room ON room.id = ctr.room_id
                LEFT JOIN class_applications ca ON ca.id = room.class_application_id
                LEFT JOIN class_requests cr ON cr.id = ca.class_request_id
                WHERE c.id = ? FOR UPDATE OF c
                """,
                classId);
        if (rows.isEmpty() || !"TRIAL_FAIL".equals(rows.get(0).get("status"))) {
            throw new AppException(ErrorCode.TRIAL_REPORT_TASK_NOT_ACTIONABLE);
        }
        Map<String, Object> row = rows.get(0);
        Number requestId = (Number) row.get("class_request_id");
        if (requestId != null) {
            postingOwner.requireCanOperate(requestId.longValue());
        }
        return new FailedClass(classId, ((Number) row.get("tutor_id")).longValue(),
                ((Number) row.get("student_id")).longValue(), (String) row.get("class_name"),
                requestId == null ? null : requestId.longValue(), (String) row.get("request_status"));
    }
}
