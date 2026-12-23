package com.mycompany.englishtutor.module.matching.service;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.matching.api.request.ApplyClassRequest;
import com.mycompany.englishtutor.module.matching.api.response.TutorApplicationResponse;
import com.mycompany.englishtutor.module.matching.api.response.TutorOpenClassRequestResponse;
import com.mycompany.englishtutor.module.matching.repository.ClassApplicationRepository;
import com.mycompany.englishtutor.module.matching.repository.TutorClassRequestQueryRepository;
import com.mycompany.englishtutor.module.tutor.domain.Tutor;
import com.mycompany.englishtutor.module.tutor.domain.enums.ProfileStatus;
import com.mycompany.englishtutor.module.tutor.repository.TutorRepository;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;
import com.mycompany.englishtutor.shared.util.PublicSearchSupport;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Nghiệp vụ gia sư xem lớp đang tuyển và ứng tuyển (API_DESIGN mục 3.4).
 *
 * <p>SQL đọc nằm ở {@link TutorClassRequestQueryRepository}, SQL ghi ở
 * {@link ClassApplicationRepository}; service chỉ xử lý quyền, trạng thái và luồng.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class TutorClassRequestService {

    TutorClassRequestQueryRepository queryRepository;
    ClassApplicationRepository applicationRepository;
    UserRepository userRepository;
    TutorRepository tutorRepository;

    // ------------------------------------------------------------------ READ

    @Transactional(readOnly = true)
    public PageResponse<TutorOpenClassRequestResponse> getOpenRequests(
            String keyword, String teachingMode, String gradeGroup, String sort, Integer page, Integer size) {
        var filter = new TutorClassRequestQueryRepository.Filter(keyword, teachingMode, gradeGroup, sort);
        Long tutorId = getCurrentUserId();
        int pageIndex = PublicSearchSupport.clampPage(page);
        int pageSize = PublicSearchSupport.clampSize(size);
        // Gia sư tắt "Đang mở nhận lớp" không thấy lớp đang tuyển (UI đọc cờ từ hồ sơ để hiện banner).
        boolean open = tutorRepository.findById(tutorId).map(Tutor::isOpenToTeaching).orElse(true);
        if (!open) {
            return PageResponse.of(List.of(), pageIndex, pageSize, 0);
        }
        return queryRepository.findOpenRequests(tutorId, filter, pageIndex, pageSize);
    }

    @Transactional(readOnly = true)
    public TutorOpenClassRequestResponse getOpenRequest(Long classRequestId) {
        return queryRepository
                .findOpenRequest(getCurrentUserId(), classRequestId)
                .orElseThrow(() -> new AppException(ErrorCode.CLASS_REQUEST_NOT_FOUND));
    }

    @Transactional(readOnly = true)
    public List<TutorApplicationResponse> getMyApplications() {
        return queryRepository.findApplicationsByTutor(getCurrentUserId());
    }

    // ----------------------------------------------------------------- WRITE

    /**
     * Nút "Ứng tuyển" của gia sư: tạo một lượt {@code APPLIED} cho đơn đang tuyển ({@code OPEN} hoặc {@code REMATCH}).
     * Mỗi gia sư chỉ một lượt cho mỗi đơn; nhân viên hỗ trợ và phụ huynh được báo.
     */
    @Transactional
    public TutorApplicationResponse apply(Long classRequestId, ApplyClassRequest request) {
        // Bước 1: lấy gia sư đang đăng nhập, hồ sơ phải ACTIVE (đã được duyệt ở C1), không thì TUTOR_NOT_ACTIVE.
        User user = getCurrentUser();
        Tutor tutor = requireActiveTutor(user.getId());
        // Bước 2: tắt "Đang mở nhận lớp" thì không nhận đơn mới, lớp đang dạy giữ nguyên (ERD tutors.is_open_to_teaching).
        if (!tutor.isOpenToTeaching()) {
            throw new AppException(ErrorCode.TUTOR_NOT_OPEN_TO_TEACHING);
        }

        // Bước 3: khóa dòng đơn và đọc trạng thái; đơn phải đang tuyển (OPEN/REMATCH), không thì CLASS_REQUEST_NOT_OPEN.
        // Khóa dòng đơn để không đua với Nhân viên hỗ trợ đang publish/cancel/select (T7-A3).
        List<String> statuses = applicationRepository.lockRequestStatus(classRequestId);
        if (statuses.isEmpty()) {
            throw new AppException(ErrorCode.CLASS_REQUEST_NOT_FOUND);
        }
        String requestStatus = statuses.getFirst();
        if (!isRecruiting(requestStatus)) {
            throw new AppException(ErrorCode.CLASS_REQUEST_NOT_OPEN);
        }

        // Bước 4: kiểm tra đã có lượt chưa: TERMINATED -> APPLICATION_TERMINATED, REJECTED -> APPLICATION_REJECTED,
        // còn lại (đang APPLIED) -> CLASS_ALREADY_APPLIED.
        // Mỗi gia sư chỉ một lượt cho mỗi lớp. Khi ghép lại, lượt REJECTED đã được khôi phục về APPLIED,
        // chỉ gia sư bị loại sau dạy thử (TERMINATED) là không ứng tuyển lại được.
        applicationRepository.findByRequestAndTutor(classRequestId, user.getId()).ifPresent(existing -> {
            switch (existing.status()) {
                case "TERMINATED" -> throw new AppException(ErrorCode.APPLICATION_TERMINATED);
                case "REJECTED" -> throw new AppException(ErrorCode.APPLICATION_REJECTED);
                default -> throw new AppException(ErrorCode.CLASS_ALREADY_APPLIED);
            }
        });

        // Bước 5: lưu lượt ứng tuyển trạng thái APPLIED kèm lời nhắn (không có thì chuỗi rỗng).
        String message = (request.getMessage() == null) ? "" : request.getMessage().trim();
        Long applicationId;
        try {
            applicationId = applicationRepository.insert(classRequestId, user.getId(), message);
        } catch (DataIntegrityViolationException ex) {
            // UNIQUE(class_request_id, tutor_id) là chốt chặn race khi bấm ứng tuyển hai lần.
            throw new AppException(ErrorCode.CLASS_ALREADY_APPLIED);
        }

        // Bước 6: báo nhân viên hỗ trợ và phụ huynh có gia sư mới ứng tuyển, rồi trả lượt vừa tạo.
        applicationRepository.notifySupportStaffs(classRequestId, user.getFullName());
        applicationRepository.notifyParentNewApplicant(classRequestId, user.getFullName());
        return TutorApplicationResponse.builder()
                .applicationId(applicationId)
                .status("APPLIED")
                .message(message)
                .appliedAt(OffsetDateTime.now())
                .build();
    }

    /** Gia sư rút lượt ứng tuyển: chỉ khi còn APPLIED, đơn còn tuyển và chưa có ai được chọn; lượt bị XÓA hẳn. */
    @Transactional
    public void withdrawApplication(Long applicationId) {
        Long tutorId = getCurrentUserId();

        // Bước 1: đọc trạng thái lượt ứng tuyển và đơn; không có -> APPLICATION_NOT_FOUND.
        ClassApplicationRepository.WithdrawState state = applicationRepository
                .findForWithdraw(applicationId)
                .orElseThrow(() -> new AppException(ErrorCode.APPLICATION_NOT_FOUND));

        // Không thuộc gia sư hiện tại: cùng một mã 404 để không lộ đơn của người khác.
        if (!tutorId.equals(state.tutorId())) {
            throw new AppException(ErrorCode.APPLICATION_NOT_FOUND);
        }
        // Bước 2: lượt phải đang APPLIED, đơn còn tuyển và chưa chọn ai (hasSelected), không thì APPLICATION_NOT_WITHDRAWABLE.
        if (!"APPLIED".equals(state.applicationStatus())
                || !isRecruiting(state.requestStatus())
                || state.hasSelected()) {
            throw new AppException(ErrorCode.APPLICATION_NOT_WITHDRAWABLE);
        }

        // Bước 3: xóa lượt ứng tuyển.
        applicationRepository.delete(applicationId);
    }

    // ---------------------------------------------------------------- HELPER

    private User getCurrentUser() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return userRepository
                .findByUsername(authentication.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }

    private Long getCurrentUserId() {
        return getCurrentUser().getId();
    }

    /** Chỉ gia sư có hồ sơ ACTIVE (đã duyệt) mới được ứng tuyển; chưa duyệt/bị từ chối -> TUTOR_NOT_ACTIVE. */
    private Tutor requireActiveTutor(Long tutorId) {
        Tutor tutor = tutorRepository.findById(tutorId)
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_NOT_ACTIVE));
        if (!ProfileStatus.ACTIVE.name().equals(tutor.getProfileStatus())) {
            throw new AppException(ErrorCode.TUTOR_NOT_ACTIVE);
        }
        return tutor;
    }

    /** Đơn đang nhận ứng tuyển: đăng tuyển lần đầu hoặc đang ghép lại. */
    private static boolean isRecruiting(String requestStatus) {
        return "OPEN".equals(requestStatus) || "REMATCH".equals(requestStatus);
    }
}
