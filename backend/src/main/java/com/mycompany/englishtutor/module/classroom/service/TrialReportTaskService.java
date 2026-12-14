package com.mycompany.englishtutor.module.classroom.service;

import java.util.List;
import java.util.Map;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.englishtutor.module.classroom.api.response.TrialReportTaskDetailResponse;
import com.mycompany.englishtutor.module.classroom.api.response.TrialReportTaskListItemResponse;
import com.mycompany.englishtutor.module.classroom.repository.TrialReportTaskRepository;
import com.mycompany.englishtutor.module.matching.service.StaffClassRequestService;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import jakarta.servlet.http.HttpServletRequest;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Nghiệp vụ hàng đợi xử lý report dạy thử thất bại cho admin/nhân viên hỗ trợ (V32). Nhân viên hỗ trợ chỉ thấy và xử lý việc được gán
 * cho mình; việc chưa gán chỉ Quản trị viên thấy để gán.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class TrialReportTaskService {

    private static final List<String> VALID_STATUSES = List.of("PENDING", "IN_PROGRESS", "RESOLVED");

    TrialReportTaskRepository taskRepository;
    StaffClassRequestService staffClassRequestService;
    UserRepository userRepository;
    ObjectMapper objectMapper;
    TrialFailResolutionService resolutionService;

    @Transactional(readOnly = true)
    public PageResponse<TrialReportTaskListItemResponse> listTasks(String status, Long assignedTo, Integer page, Integer size) {
        int p = page == null || page < 0 ? 0 : page;
        int s = size == null || size < 1 || size > 100 ? 20 : size;
        String normalized = normalizeStatus(status);
        validateStatus(normalized);
        Long ownId = restrictedViewerId();
        Long assignee = ownId == null ? assignedTo : ownId;
        return PageResponse.of(taskRepository.findQueue(normalized, assignee, p, s), p, s,
                taskRepository.countQueue(normalized, assignee));
    }

    @Transactional(readOnly = true)
    public Map<String, Long> getTaskCounts() {
        return taskRepository.countByStatus(restrictedViewerId());
    }

    @Transactional(readOnly = true)
    public TrialReportTaskDetailResponse getTaskDetail(Long taskId) {
        TrialReportTaskDetailResponse detail = taskRepository.findTaskDetail(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TRIAL_REPORT_TASK_NOT_FOUND));
        requireVisible(detail);
        detail.setHistory(taskRepository.findHistory(taskId));
        return detail;
    }

    @Transactional
    public void assignSelf(Long taskId) {
        Long actorId = currentUserId();
        ensureTask(taskId);
        if (taskRepository.assignSelf(taskId, actorId) == 0) {
            throw new AppException(ErrorCode.TRIAL_REPORT_ALREADY_ASSIGNED);
        }
        history(taskId, actorId, "ASSIGN_SELF", null);
    }

    @Transactional
    public void unassign(Long taskId) {
        Long actorId = currentUserId();
        ensureTask(taskId);
        taskRepository.unassign(taskId);
        history(taskId, actorId, "UNASSIGN", null);
    }

    @Transactional
    public void assign(Long taskId, Long targetUserId) {
        Long actorId = currentUserId();
        ensureTask(taskId);
        if (taskRepository.findAssignableStaffName(targetUserId).isEmpty()) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        taskRepository.assignTo(taskId, targetUserId);
        history(taskId, actorId, "ASSIGN_OTHER", Map.of("assignedTo", targetUserId));
    }

    /** Mở lại request liên quan, idempotent khi đã REMATCH/OPEN. */
    @Transactional
    public void rematch(Long taskId, HttpServletRequest httpRequest) {
        Long actorId = currentUserId();
        TrialReportTaskDetailResponse detail = lockVisibleTask(taskId);
        if ("REPORT_REJECTED".equals(detail.getTask().getResolution())) {
            throw new AppException(ErrorCode.TRIAL_REPORT_TASK_NOT_ACTIONABLE);
        }
        TrialReportTaskDetailResponse.ClassRequestInfo request = detail.getTask().getClassInfo().getClassRequest();
        if (request == null) {
            throw new AppException(ErrorCode.TRIAL_REPORT_REMATCH_NO_REQUEST);
        }
        String status = taskRepository.findRequestStatus(request.getId());
        if (!"REMATCH".equalsIgnoreCase(status) && !"OPEN".equalsIgnoreCase(status)) {
            String reason = detail.getTask().getReport().getNote();
            staffClassRequestService.rematchClass(request.getId(), reason, false, true, httpRequest);
        }
        taskRepository.resolve(taskId, "REMATCH", actorId);
        history(taskId, actorId, "REMATCH", Map.of("classRequestId", request.getId()));
    }

    /** Nhân viên hỗ trợ xác nhận dạy thử thất bại: hủy lớp và đơn tìm gia sư. */
    @Transactional
    public void cancelClass(Long taskId, HttpServletRequest httpRequest) {
        Long actorId = currentUserId();
        TrialReportTaskDetailResponse detail = lockOpenTask(taskId);
        Long classId = detail.getTask().getClassInfo().getClassId();
        resolutionService.cancelClass(classId, detail.getTask().getReport().getNote(), httpRequest);
        taskRepository.resolve(taskId, "CLASS_CANCELLED", actorId);
        history(taskId, actorId, "CANCEL_CLASS", Map.of("classId", classId));
    }

    /** Hủy yêu cầu của gia sư: lớp quay về học thử. */
    @Transactional
    public void rejectReport(Long taskId) {
        Long actorId = currentUserId();
        TrialReportTaskDetailResponse detail = lockOpenTask(taskId);
        Long classId = detail.getTask().getClassInfo().getClassId();
        resolutionService.reopenTrial(classId);
        taskRepository.resolve(taskId, "REPORT_REJECTED", actorId);
        history(taskId, actorId, "REJECT_REPORT", Map.of("classId", classId));
    }

    private TrialReportTaskDetailResponse lockOpenTask(Long taskId) {
        TrialReportTaskDetailResponse detail = lockVisibleTask(taskId);
        if ("RESOLVED".equals(detail.getTask().getStatus())) {
            throw new AppException(ErrorCode.TRIAL_REPORT_TASK_NOT_ACTIONABLE);
        }
        return detail;
    }

    @Transactional
    public void changeStatus(Long taskId, String status) {
        String normalized = normalizeStatus(status);
        validateStatus(normalized);
        Long actorId = currentUserId();
        TrialReportTaskDetailResponse detail = lockTask(taskId);
        String from = detail.getTask().getStatus();
        taskRepository.changeStatus(taskId, normalized, actorId);
        history(taskId, actorId, "CHANGE_STATUS", Map.of("from", from, "to", normalized));
    }

    private TrialReportTaskDetailResponse lockTask(Long taskId) {
        return taskRepository.lockTask(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TRIAL_REPORT_TASK_NOT_FOUND));
    }

    private TrialReportTaskDetailResponse lockVisibleTask(Long taskId) {
        TrialReportTaskDetailResponse detail = lockTask(taskId);
        requireVisible(detail);
        return detail;
    }

    /** Việc của người khác trả 404 để không lộ nội dung. */
    private void requireVisible(TrialReportTaskDetailResponse detail) {
        Long ownId = restrictedViewerId();
        if (ownId != null && !ownId.equals(detail.getTask().getAssignedToId())) {
            throw new AppException(ErrorCode.TRIAL_REPORT_TASK_NOT_FOUND);
        }
    }

    /** Id nhân viên hỗ trợ đang đăng nhập để lọc việc; {@code null} là Quản trị viên (xem tất cả). */
    private Long restrictedViewerId() {
        User user = currentUser();
        return "ADMIN".equals(user.getRole()) ? null : user.getId();
    }

    private void ensureTask(Long taskId) {
        taskRepository.lockTask(taskId)
                .orElseThrow(() -> new AppException(ErrorCode.TRIAL_REPORT_TASK_NOT_FOUND));
    }

    private void history(Long taskId, Long actorId, String action, Object details) {
        try {
            taskRepository.insertHistory(taskId, actorId, action,
                    details == null ? null : objectMapper.writeValueAsString(details));
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Không thể ghi lịch sử task", ex);
        }
    }

    private Long currentUserId() {
        return currentUser().getId();
    }

    private User currentUser() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return userRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private static String normalizeStatus(String value) {
        return value == null || value.isBlank() ? null : value.trim().toUpperCase();
    }

    private static void validateStatus(String status) {
        if (status != null && !VALID_STATUSES.contains(status)) {
            throw new AppException(ErrorCode.TRIAL_REPORT_TASK_INVALID_STATUS);
        }
    }
}
