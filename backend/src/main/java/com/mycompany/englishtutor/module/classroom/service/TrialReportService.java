package com.mycompany.englishtutor.module.classroom.service;

import java.util.Map;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.classroom.api.request.TrialReportRequest;
import com.mycompany.englishtutor.module.classroom.api.response.TrialSessionResponse;
import com.mycompany.englishtutor.module.classroom.repository.ClassroomQueryRepository;
import com.mycompany.englishtutor.module.classroom.repository.ClassroomQueryRepository.ClassState;
import com.mycompany.englishtutor.module.classroom.repository.TrialReportTaskRepository;
import com.mycompany.englishtutor.module.matching.service.MatchingLifecycleSupport;
import com.mycompany.englishtutor.module.matching.service.StaffClassRequestService;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import jakarta.servlet.http.HttpServletRequest;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

/**
 * Nghiệp vụ báo cáo kết quả dạy thử của gia sư (trial_report, V31 + V32 quản lý lớp thất bại).
 *
 * <p>Gia sư báo cáo ngay trong card "Lịch dạy thử" tab Tổng quan của workspace lớp.
 * Mỗi lớp chỉ nhận <b>một</b> báo cáo chính thức (V32, {@code uq_trial_reports_class}):
 * {@code SUCCESS} kích hoạt lớp sang {@code ACTIVE} (tái dụng
 * {@link StaffClassRequestService#tutorActivateTrial}); {@code FAILED} chuyển lớp sang
 * {@code TRIAL_FAIL}, tạo 1 task {@code PENDING} trong hàng đợi vận hành và fan-out
 * thông báo nhân viên hỗ trợ + admin — sau đó lớp bị khóa báo cáo.</p>
 */
@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class TrialReportService {

    private static final String OUTCOME_SUCCESS = "SUCCESS";
    private static final String OUTCOME_FAILED = "FAILED";
    private static final int MIN_FAILED_NOTE_LENGTH = 5;

    private static final String STATUS_TRIAL = "TRIAL";

    ClassroomQueryRepository classroomRepository;
    TrialReportTaskRepository taskRepository;
    UserRepository userRepository;
    AuditLogService auditLogService;
    StaffClassRequestService staffClassRequestService;
    MatchingLifecycleSupport lifecycle;

    /**
     * Gia sư gửi báo cáo kết quả dạy thử cho lớp (chưa có báo cáo chính thức).
     *
     * @return true nếu lớp đã được kích hoạt ACTIVE ngay
     */
    @Transactional
    public boolean submit(Long classId, TrialReportRequest request, HttpServletRequest httpRequest) {
        Long tutorId = requireCurrentTutor();

        // Guard sở hữu + khóa dòng FOR UPDATE (chống 2 tutor bấm chồng)
        ClassState state =
                classroomRepository
                        .lockClassForUpdate(classId)
                        .orElseThrow(() -> new AppException(ErrorCode.CLASS_NOT_FOUND));
        if (!tutorId.equals(state.tutorId())) {
            throw new AppException(ErrorCode.CLASS_NOT_OWNED);
        }

        // Mỗi lớp tối đa 1 báo cáo chính thức (V32) — lớp đã báo cáo bị khóa
        if (classroomRepository.findLatestTrialReport(classId).isPresent()) {
            throw new AppException(ErrorCode.TRIAL_REPORT_LOCKED);
        }

        // Lớp phải đang TRIAL (chưa ghép thành công, chưa hủy, chưa thất bại trước đó)
        if (!STATUS_TRIAL.equalsIgnoreCase(state.status())) {
            throw new AppException(ErrorCode.CLASS_NOT_TRIAL);
        }

        // Ca thử phải đã được thiết lập (trial_start_time IS NOT NULL)
        TrialSessionResponse trialSession =
                classroomRepository.findTrialSession(classId)
                        .orElseThrow(() -> new AppException(ErrorCode.TRIAL_SESSION_NOT_FOUND));

        // Validate outcome
        String outcome = normalize(request.getOutcome());
        if (!OUTCOME_SUCCESS.equals(outcome) && !OUTCOME_FAILED.equals(outcome)) {
            throw new AppException(ErrorCode.TRIAL_REPORT_INVALID_OUTCOME);
        }
        String note = trimToNull(request.getNote());
        if (OUTCOME_FAILED.equals(outcome) && (note == null || note.length() < MIN_FAILED_NOTE_LENGTH)) {
            throw new AppException(ErrorCode.TRIAL_REPORT_REASON_REQUIRED);
        }

        // Chèn báo cáo (NULL note cho SUCCESS)
        Long reportId = classroomRepository.insertTrialReport(
                classId, tutorId, outcome, OUTCOME_FAILED.equals(outcome) ? note : null);

        boolean success = OUTCOME_SUCCESS.equals(outcome);
        boolean awaitsTuition = success && staffClassRequestService.requiresParentTuition(classId);
        boolean activated = success && !awaitsTuition;
        if (activated) {
            // SUCCESS: kích hoạt lớp ACTIVE + tạo phí nhận lớp UNPAID (cùng transaction)
            staffClassRequestService.tutorActivateTrial(classId, httpRequest);
        } else if (!success) {
            // FAILED: lớp TRIAL_FAIL + tạo task PENDING trong hàng đợi (cùng transaction, nguyên tử)
            classroomRepository.markClassTrialFail(classId);
            taskRepository.insertTask(reportId);
        }

        auditLogService.log(
                tutorId,
                "SUBMIT_TRIAL_REPORT",
                "CLASS",
                classId,
                Map.of("reportId", reportId, "outcome", outcome, "activated", activated),
                httpRequest);

        // Fan-out thông báo nhân viên hỗ trợ + admin (cả 2 outcome; FAILED kèm lý do)
        String className = state.className();
        if (awaitsTuition) {
            lifecycle.notifySupportStaffs(
                    "Chờ duyệt kết quả dạy thử",
                    "Gia sư đã báo dạy thử THÀNH CÔNG cho lớp " + className + ". "
                            + "Vui lòng duyệt để phụ huynh đóng học phí tháng đầu.",
                    "CLASS",
                    classId);
        } else if (activated) {
            lifecycle.notifySupportStaffs(
                    "Gia sư báo dạy thử thành công",
                    "Gia sư đã báo kết quả dạy thử THÀNH CÔNG cho lớp " + className + ". "
                            + "Lớp đã được kích hoạt chính thức, vui lòng kiểm tra học phí.",
                    "CLASS",
                    classId);
        } else {
            // Chỉ nhân viên hỗ trợ được gán nhìn thấy việc nên chỉ báo cho người đó; Quản trị viên luôn được báo để theo dõi, gán.
            String title = "Gia sư báo dạy thử không thành công";
            String content = "Gia sư đã báo kết quả dạy thử KHÔNG THÀNH CÔNG cho lớp " + className
                    + ". Lý do: " + note + ". Vui lòng vào mục Dạy thử thất bại cần xử lý để xem xét.";
            lifecycle.notifyAdmins(title, content, "TRIAL_REPORT", classId);
            Long assignee = taskRepository.findAssignee(reportId);
            if (assignee != null) {
                lifecycle.notifyUser(assignee, title, content, "TRIAL_REPORT", classId);
            }
        }

        return activated;
    }

    // ------------------------------------------------------------- HELPERS

    private Long requireCurrentTutor() {
        return getCurrentUser().getId();
    }

    private User getCurrentUser() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return userRepository
                .findByUsername(authentication.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private static String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim().toUpperCase();
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
