package com.mycompany.englishtutor.module.matching.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.messaging.service.PostingOwnerService;
import com.mycompany.englishtutor.module.matching.api.request.CancelClassRequest;
import com.mycompany.englishtutor.module.matching.api.request.CompleteMatchRequest;
import com.mycompany.englishtutor.module.matching.api.request.CreateClassRequest;
import com.mycompany.englishtutor.module.matching.api.request.ParentCheckRequest;
import com.mycompany.englishtutor.module.matching.api.request.RematchMatchRequest;
import com.mycompany.englishtutor.module.matching.api.request.SelectTutorRequest;
import com.mycompany.englishtutor.module.matching.api.request.UpdateClassRequest;
import com.mycompany.englishtutor.module.matching.api.response.ClassApplicationResponse;
import com.mycompany.englishtutor.module.matching.api.response.ClassRequestDetailResponse;
import com.mycompany.englishtutor.module.matching.api.response.InboxSummaryResponse;
import com.mycompany.englishtutor.module.matching.api.response.ClassRequestSummaryResponse;
import com.mycompany.englishtutor.module.matching.api.response.ParentCheckResponse;
import com.mycompany.englishtutor.module.matching.repository.StaffClassRequestQueryRepository;
import com.mycompany.englishtutor.module.matching.service.MatchingLifecycleSupport.ClassSnapshot;
import com.mycompany.englishtutor.module.payment.service.PaymentService;
import com.mycompany.englishtutor.module.tutor.domain.enums.ProfileStatus;
import com.mycompany.englishtutor.module.tutor.repository.TutorRepository;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.domain.UserRole;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;
import com.mycompany.englishtutor.shared.util.PhoneNumbers;

import jakarta.servlet.http.HttpServletRequest;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

/**
 * Nghiệp vụ Lễ tân/Admin quản lý Lớp cần gia sư.
 *
 * <p>Một lớp đi theo hai đường: có gia sư chỉ định thì Lễ tân xác nhận và chuyển dạy thử, không có thì
 * đăng tuyển rồi chọn từ danh sách ứng tuyển. Tài khoản học sinh chỉ được tạo khi vào dạy thử
 * ({@link #startTrial}); trước đó thông tin học sinh nằm ở {@code class_requests.student_*}.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class StaffClassRequestService {

    /** Mật khẩu mặc định cấp cho học sinh mới, học sinh bị ép đổi ở lần đăng nhập đầu. */
    static final String DEFAULT_STUDENT_PASSWORD = StudentAccountService.DEFAULT_STUDENT_PASSWORD;

    JdbcTemplate jdbcTemplate;
    StaffClassRequestQueryRepository queryRepository;
    TutorRepository tutorRepository;
    UserRepository userRepository;
    AuditLogService auditLogService;
    PasswordEncoder passwordEncoder;
    PaymentService paymentService;
    MatchingLifecycleSupport lifecycle;
    ParentResolver parentResolver;
    StudentAccountService studentAccountService;
    ParentAccountService parentAccountService;
    PostingOwnerService postingOwner;
    ClassRequestAssignmentService assignmentService;

    // ------------------------------------------------------------------ READ

    @Transactional(readOnly = true)
    public PageResponse<ClassRequestSummaryResponse> getClassRequests(
            String tab, String status, String view, String keyword, String sort, Integer page, Integer size) {
        PageResponse<ClassRequestSummaryResponse> result = queryRepository.findClassRequests(
                tab, status, view, getCurrentUserId(), keyword, sort, page, size);
        result.getItems().forEach(item -> item.setCanOperate(postingOwner.canOperateRequest(item.getAssignedStaffId())));
        return result;
    }

    @Transactional(readOnly = true)
    public ClassRequestDetailResponse getClassRequest(Long id) {
        ClassRequestDetailResponse detail = loadVisibleDetail(id);
        detail.setCanOperate(postingOwner.canOperateRequest(detail.getAssignedStaffId()));
        // Người chỉ được xem thì không nhận mật khẩu khởi tạo của gia đình.
        if (detail.isCanOperate()) {
            detail.setInitialPassword(findUnchangedDefaultPassword(id));
        }
        applyParentAccount(detail);
        if (!detail.isCanOperate()) {
            detail.setParentInitialPassword(null);
        }
        return detail;
    }

    @Transactional(readOnly = true)
    public List<ClassApplicationResponse> getApplications(Long id) {
        loadVisibleDetail(id);
        return queryRepository.findApplications(id);
    }

    @Transactional(readOnly = true)
    public Map<String, Long> getTabCounts() {
        return queryRepository.getTabCounts();
    }

    /** Số đếm các tab Của tôi / Chưa gán / Tất cả theo trạng thái, kèm số đơn đang giữ và giới hạn. */
    @Transactional(readOnly = true)
    public InboxSummaryResponse getInboxSummary() {
        Long me = getCurrentUserId();
        return new InboxSummaryResponse(
                queryRepository.getInboxCounts(me), assignmentService.activeLoad(me), assignmentService.maxActive());
    }

    /** Lễ tân kiểm tra SĐT trong lúc nhập form: SĐT đã có của phụ huynh nào, họ tên có khớp không. */
    @Transactional(readOnly = true)
    public ParentCheckResponse checkParent(ParentCheckRequest request) {
        return parentResolver.findByPhone(PhoneNumbers.normalize(request.getPhone()))
                .map(parent -> ParentCheckResponse.builder()
                        .exists(true)
                        .nameMatches(ParentResolver.sameName(parent.fullName(), request.getParentName()))
                        .parentName(parent.fullName())
                        .childNames(parentAccountService.childNames(parent.id()))
                        .build())
                .orElseGet(() -> ParentCheckResponse.builder()
                        .exists(false).nameMatches(true).childNames(List.of()).build());
    }

    // ----------------------------------------------------------------- WRITE

    @Transactional
    public ClassRequestDetailResponse create(CreateClassRequest request, HttpServletRequest httpRequest) {
        String parentName = request.getParentName().trim();
        ParentResolver.Parent parent =
                parentResolver.resolve(parentName, PhoneNumbers.normalize(request.getPhone()));
        if (!ParentResolver.sameName(parent.fullName(), parentName)) {
            throw new AppException(ErrorCode.PARENT_PHONE_BELONGS_TO_OTHER);
        }
        Long parentId = parent.id();
        // Phụ huynh chưa có tài khoản thì tạo luôn để đăng nhập bằng SĐT.
        parentAccountService.ensureParent(parent.fullName(), PhoneNumbers.normalize(request.getPhone()));
        Long currentUserId = getCurrentUserId();
        // Lễ tân tạo đơn hộ phụ huynh thì tự phụ trách và đang xử lý luôn; Quản trị viên tạo thì chưa gán.
        Long ownerId = postingOwner.isAdminActor() ? null : currentUserId;

        Long classRequestId = jdbcTemplate.queryForObject(
                """
                INSERT INTO class_requests (
                    parent_id, class_requirement, gender_requirement, teaching_mode, price_per_session,
                    sessions_per_week, preferred_schedule, tutor_requirement, fee_percentage,
                    student_name, student_grade, student_school, student_learning_goal,
                    status, created_by, assigned_staff_id, assigned_at, duration_type,
                    province, ward, address
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, 40), ?, ?, ?, ?, 'WORKING', ?, ?, ?, ?, ?, ?, ?) RETURNING id
                """,
                Long.class,
                parentId,
                classRequirementOf(request),
                request.getGenderRequirement(),
                request.getTeachingMode(),
                request.getPricePerSession(),
                request.getSessionsPerWeek(),
                trimToNull(request.getPreferredSchedule()),
                trimToNull(request.getTutorRequirement()),
                request.getFeePercentage(),
                trimToNull(request.getStudentName()),
                trimToNull(request.getGrade()),
                trimToNull(request.getSchool()),
                trimToNull(request.getLearningGoal()),
                currentUserId,
                ownerId,
                ownerId == null ? null : java.sql.Timestamp.from(java.time.Instant.now()),
                request.getDurationType(),
                trimToNull(request.getProvince()),
                trimToNull(request.getWard()),
                trimToNull(request.getAddress()));

        Map<String, Object> details = new HashMap<>();
        details.put("parentName", request.getParentName());
        details.put("studentName", request.getStudentName());
        details.put("classRequirement", classRequirementOf(request));
        auditLogService.log(currentUserId, "CREATE_CLASS_REQUEST", "CLASS_REQUEST", classRequestId, details, httpRequest);
        return getClassRequest(classRequestId);
    }

    /** "Yêu cầu lớp học" không bắt buộc khi tạo; để trống thì sinh từ mục tiêu học (đơn cần nội dung này để đăng). */
    private static String classRequirementOf(CreateClassRequest request) {
        String text = trimToNull(request.getClassRequirement());
        if (text != null) return text;
        String goal = trimToNull(request.getLearningGoal());
        String studentName = trimToNull(request.getStudentName());
        String fallback = goal != null ? goal : (studentName != null ? studentName : request.getParentName().trim());
        return "Tìm gia sư tiếng Anh 1 kèm 1 - " + fallback;
    }

    /**
     * Sửa thông tin lớp. {@code NEW}: mọi trường, thông tin học sinh lưu tạm trên đơn nếu chưa có tài khoản.
     * {@code REMATCH}: chỉ học phí, số buổi/tuần, thời lượng buổi, hình thức học, mục tiêu, yêu cầu gia sư,
     * và báo cho gia sư đang ứng tuyển.
     */
    @Transactional
    public ClassRequestDetailResponse update(Long id, UpdateClassRequest request, HttpServletRequest httpRequest) {
        Map<String, Object> row = lockRequest(id);
        postingOwner.requireOwnsRequest(id);
        String status = (String) row.get("status");
        boolean rematch = "REMATCH".equalsIgnoreCase(status);
        if (!rematch && !"WORKING".equalsIgnoreCase(status)) {
            // Đơn Chờ xử lý phải chuyển sang Đang xử lý trước khi sửa.
            throw new AppException("NEW".equalsIgnoreCase(status)
                    ? ErrorCode.CLASS_REQUEST_NOT_WORKING : ErrorCode.CLASS_REQUEST_NOT_EDITABLE);
        }
        if (rematch && touchesLockedField(request)) {
            throw new AppException(ErrorCode.CLASS_REQUEST_FIELD_LOCKED);
        }

        jdbcTemplate.update(
                """
                UPDATE class_requests SET
                    class_requirement  = COALESCE(?, class_requirement),
                    teaching_mode      = COALESCE(?, teaching_mode),
                    price_per_session  = COALESCE(?, price_per_session),
                    sessions_per_week  = COALESCE(?, sessions_per_week),
                    session_duration_minutes = COALESCE(?, session_duration_minutes),
                    preferred_schedule = COALESCE(?, preferred_schedule),
                    tutor_requirement  = COALESCE(?, tutor_requirement),
                    fee_percentage     = COALESCE(?, fee_percentage),
                    gender_requirement = COALESCE(?, gender_requirement),
                    duration_type      = COALESCE(?, duration_type),
                    province           = COALESCE(?, province),
                    ward               = COALESCE(?, ward),
                    address            = COALESCE(?, address),
                    purpose            = COALESCE(?, purpose),
                    updated_at         = NOW()
                WHERE id = ?
                """,
                trimToNull(request.getClassRequirement()),
                request.getTeachingMode(),
                request.getPricePerSession(),
                request.getSessionsPerWeek(),
                request.getSessionDurationMinutes() == null ? null : Integer.valueOf(request.getSessionDurationMinutes()),
                trimToNull(request.getPreferredSchedule()),
                trimToNull(request.getTutorRequirement()),
                request.getFeePercentage(),
                request.getGenderRequirement(),
                request.getDurationType(),
                trimToNull(request.getProvince()),
                trimToNull(request.getWard()),
                trimToNull(request.getAddress()),
                limit(trimToNull(request.getLearningGoal()), 255),
                id);
        updateParentAndStudentInfo(row, request);

        auditLogService.log(getCurrentUserId(), "UPDATE_CLASS_REQUEST", "CLASS_REQUEST", id, null, httpRequest);
        if (rematch) {
            notifyApplicants(id, "Lớp bạn ứng tuyển đã cập nhật thông tin",
                    "Lớp bạn đang ứng tuyển vừa được cập nhật học phí hoặc yêu cầu. Vui lòng xem lại trước khi nhận lớp.");
        }
        return getClassRequest(id);
    }

    @Transactional
    public ClassRequestDetailResponse publish(Long id, HttpServletRequest httpRequest) {
        Map<String, Object> row = lockRequest(id);
        postingOwner.requireOwnsRequest(id);
        if (!"WORKING".equalsIgnoreCase((String) row.get("status"))) {
            throw new AppException("NEW".equalsIgnoreCase((String) row.get("status"))
                    ? ErrorCode.CLASS_REQUEST_NOT_WORKING : ErrorCode.CLASS_REQUEST_NOT_NEW);
        }
        // Tên học sinh không bắt buộc ở bước đăng tuyển; được chốt sau ở bước "Tạo lớp" khi chọn gia sư (xem startTrial).
        boolean ready = notBlank(row.get("class_requirement"))
                && notBlank(row.get("teaching_mode"))
                && row.get("price_per_session") != null;
        if (!ready) {
            throw new AppException(ErrorCode.CLASS_REQUEST_NOT_READY);
        }

        Long currentUserId = getCurrentUserId();
        Long parentId = row.get("parent_id") != null ? ((Number) row.get("parent_id")).longValue() : null;
        if (parentId == null) {
            // Yêu cầu tư vấn: lễ tân đã gọi xác nhận SĐT, gắn vào hồ sơ sẵn có hoặc tạo tài khoản mới.
            parentId = parentAccountService.ensureParent(
                    (String) row.get("contact_name"), (String) row.get("contact_phone"));
        }
        jdbcTemplate.update(
                "UPDATE class_requests SET status = 'OPEN', parent_id = ?, handled_by = ?, updated_at = NOW() WHERE id = ?",
                parentId, currentUserId, id);
        notifyParent(parentId, "Lớp của bạn đã được duyệt",
                "Trung tâm đã đăng lớp của bạn. Gia sư có thể bắt đầu ứng tuyển.", id);

        auditLogService.log(currentUserId, "PUBLISH_CLASS_REQUEST", "CLASS_REQUEST", id,
                Map.of("status", "OPEN"), httpRequest);
        return getClassRequest(id);
    }

    /**
     * Gỡ đăng tuyển để sửa lại thông tin: {@code OPEN} → {@code WORKING} (tiếp tục giữ xử lý) hoặc
     * {@code NEW} (trả về Chờ xử lý). Các lượt ứng tuyển còn {@code APPLIED} bị xóa (không phải từ
     * chối) và gia sư được thông báo, vì tin đăng không còn hiển thị cho đến khi đăng lại.
     */
    @Transactional
    public ClassRequestDetailResponse unpublish(Long id, String targetStatus, HttpServletRequest httpRequest) {
        String target = targetStatus == null ? "WORKING" : targetStatus.toUpperCase();
        if (!"WORKING".equals(target) && !"NEW".equals(target)) {
            throw new AppException(ErrorCode.CLASS_REQUEST_INVALID_STATE);
        }

        Map<String, Object> row = lockRequest(id);
        postingOwner.requireOwnsRequest(id);
        if (!"OPEN".equalsIgnoreCase((String) row.get("status"))) {
            throw new AppException(ErrorCode.CLASS_REQUEST_NOT_PUBLISHED);
        }

        Long currentUserId = getCurrentUserId();
        notifyApplicants(id, "Lớp cần gia sư đã gỡ đăng tuyển",
                "Lớp bạn đang ứng tuyển đã được trung tâm gỡ khỏi danh sách đăng tuyển để cập nhật lại thông tin.");
        lifecycle.deletePendingApplications(id);

        jdbcTemplate.update(
                "UPDATE class_requests SET status = ?, updated_at = NOW() WHERE id = ?", target, id);

        auditLogService.log(currentUserId, "UNPUBLISH_CLASS_REQUEST", "CLASS_REQUEST", id,
                Map.of("status", target), httpRequest);
        return getClassRequest(id);
    }

    /** Lớp đăng tuyển hoặc đang ghép lại: chọn một gia sư trong danh sách ứng tuyển. */
    @Transactional
    public ClassRequestDetailResponse selectTutor(Long id, SelectTutorRequest request, HttpServletRequest httpRequest) {
        Map<String, Object> row = lockRequest(id);
        postingOwner.requireOwnsRequest(id);
        String requestStatus = (String) row.get("status");
        if (!"OPEN".equalsIgnoreCase(requestStatus) && !"REMATCH".equalsIgnoreCase(requestStatus)) {
            throw new AppException(ErrorCode.CLASS_REQUEST_NOT_SELECTABLE);
        }

        List<Map<String, Object>> apps = jdbcTemplate.queryForList(
                "SELECT id, tutor_id, status, class_request_id FROM class_applications WHERE id = ? FOR UPDATE",
                request.getApplicationId());
        if (apps.isEmpty()) {
            throw new AppException(ErrorCode.APPLICATION_NOT_FOUND);
        }
        Map<String, Object> app = apps.get(0);
        if (!id.equals(((Number) app.get("class_request_id")).longValue())) {
            throw new AppException(ErrorCode.APPLICATION_NOT_IN_REQUEST);
        }
        if (!"APPLIED".equalsIgnoreCase((String) app.get("status"))) {
            throw new AppException(ErrorCode.APPLICATION_NOT_WITHDRAWABLE);
        }

        applyFinalizedInfo(id, row, request);

        Long tutorId = ((Number) app.get("tutor_id")).longValue();
        return startTrial(id, row, tutorId, "SELECT_TUTOR_CLASS_REQUEST", httpRequest, request);
    }

    /**
     * Đơn ở trạng thái Đã đăng/Đang ghép lại không sửa được qua PUT class-requests, nên lưu luôn
     * thông tin chốt cùng lúc chọn gia sư (tên học sinh, học phí, lịch học...) vào đây trước khi vào dạy thử.
     */
    private void applyFinalizedInfo(Long id, Map<String, Object> row, SelectTutorRequest request) {
        String studentName = trimToNull(request.getStudentName());
        String preferredSchedule = trimToNull(request.getPreferredSchedule());
        String province = trimToNull(request.getProvince());
        String ward = trimToNull(request.getWard());
        String address = trimToNull(request.getAddress());
        jdbcTemplate.update(
                """
                UPDATE class_requests SET
                    student_name       = COALESCE(?, student_name),
                    price_per_session  = COALESCE(?, price_per_session),
                    sessions_per_week  = COALESCE(?, sessions_per_week),
                    preferred_schedule = COALESCE(?, preferred_schedule),
                    teaching_mode      = COALESCE(?, teaching_mode),
                    duration_type      = COALESCE(?, duration_type),
                    province           = COALESCE(?, province),
                    ward               = COALESCE(?, ward),
                    address            = COALESCE(?, address),
                    updated_at         = NOW()
                WHERE id = ?
                """,
                studentName, request.getPricePerSession(), request.getSessionsPerWeek(), preferredSchedule,
                request.getTeachingMode(), request.getDurationType(), province, ward, address, id);

        if (studentName != null) row.put("student_name", studentName);
        if (request.getPricePerSession() != null) row.put("price_per_session", request.getPricePerSession());
        if (request.getTeachingMode() != null) row.put("teaching_mode", request.getTeachingMode());
    }

    /**
     * Nơi duy nhất đưa lớp vào dạy thử: tạo tài khoản học sinh nếu chưa có, tạo lớp {@code TRIAL} và phí nháp,
     * chốt lượt ứng tuyển, gán gia sư cho đơn và thông báo các bên.
     */
    private ClassRequestDetailResponse startTrial(
            Long id, Map<String, Object> row, Long tutorId, String auditAction, HttpServletRequest httpRequest,
            SelectTutorRequest trialInfo) {
        requireActiveTutor(tutorId);
        if (row.get("price_per_session") == null) {
            throw new AppException(ErrorCode.CLASS_REQUEST_PRICE_REQUIRED);
        }

        Long parentId = ((Number) row.get("parent_id")).longValue();
        Long studentId = row.get("student_id") != null ? ((Number) row.get("student_id")).longValue() : null;

        String initialPassword = null;
        if (studentId == null) {
            String pendingName = trimToNull((String) row.get("student_name"));
            if (pendingName == null) {
                throw new AppException(ErrorCode.STUDENT_INFO_REQUIRED);
            }
            String parentPhone = jdbcTemplate.queryForObject(
                    "SELECT phone FROM parents WHERE id = ?", String.class, parentId);
            StudentAccountService.StudentAccount account = studentAccountService.ensureStudent(
                    parentId,
                    pendingName,
                    parentPhone,
                    (String) row.get("student_grade"),
                    (String) row.get("student_school"),
                    (String) row.get("student_learning_goal"));
            studentId = account.id();
            if (account.created()) {
                initialPassword = DEFAULT_STUDENT_PASSWORD;
            }
        }

        String className = trimToNull((String) row.get("class_requirement"));
        if (className == null) {
            className = "Tiếng Anh học thử 1 kèm 1";
        }
        String teachingMode = trimToNull((String) row.get("teaching_mode"));
        if (teachingMode == null) {
            teachingMode = "ONLINE";
        }
        BigDecimal price = (BigDecimal) row.get("price_per_session");
        BigDecimal feePercentage = row.get("fee_percentage") != null
                ? new BigDecimal(row.get("fee_percentage").toString())
                : null;

        // Gia sư chỉ định có thể đã từng ứng tuyển lớp này, nên chốt theo gia sư thay vì theo mã lượt.
        jdbcTemplate.update(
                "UPDATE class_applications SET status = 'SELECTED' WHERE class_request_id = ? AND tutor_id = ?",
                id, tutorId);
        List<Long> rejectedTutors = jdbcTemplate.queryForList(
                """
                UPDATE class_applications SET status = 'REJECTED'
                WHERE class_request_id = ? AND tutor_id <> ? AND status = 'APPLIED'
                RETURNING tutor_id
                """,
                Long.class, id, tutorId);

        Long currentUserId = getCurrentUserId();
        jdbcTemplate.update(
                """
                UPDATE class_requests SET
                    status = 'MATCHED', student_id = ?,
                    class_requirement = ?, teaching_mode = ?, handled_by = ?, updated_at = NOW()
                WHERE id = ?
                """,
                studentId, className, teachingMode, currentUserId, id);

        // Ca thử ONLINE bắt buộc có link nên để trống hình thức đến khi gia sư cập nhật lịch (giống luồng phụ huynh đồng ý đề xuất).
        String trialTeachingMode = "AT_HOME".equals(teachingMode) ? "AT_HOME" : null;
        Long classId = jdbcTemplate.queryForObject(
                """
                INSERT INTO classes (class_request_id, tutor_id, student_id, class_name, status, teaching_mode, price_per_session,
                                     trial_date, trial_start_time, trial_end_time, trial_teaching_mode)
                VALUES (?, ?, ?, ?, 'TRIAL', ?, ?, ?, ?, ?, ?) RETURNING id
                """,
                Long.class,
                id, tutorId, studentId, className, teachingMode, price,
                trialInfo.getTrialDate(), trialInfo.getTrialStartTime(), trialInfo.getTrialEndTime(), trialTeachingMode);

        auditLogService.log(currentUserId, auditAction, "CLASS_REQUEST", id,
                Map.of("classId", classId, "tutorId", tutorId, "status", "TRIAL"), httpRequest);

        // Snapshot phí nhận lớp ngay khi ghép: payment NEW, amount NULL.
        paymentService.createDraftForClass(classId, feePercentage, price);

        lifecycle.notifyUser(tutorId, "Lớp dạy thử mới được ghép",
                "Bạn đã được ghép lớp dạy thử: " + className + ". Vui lòng liên hệ phụ huynh để sắp xếp lịch học thử.",
                "CLASS", classId);
        lifecycle.notifyUser(studentId, "Lớp học mới",
                "Bạn đã được ghép lớp " + className + ". Bấm để xem thông tin lớp và gia sư.", "CLASS", classId);
        for (Long rejectedTutor : rejectedTutors) {
            lifecycle.notifyUser(rejectedTutor, "Kết quả ứng tuyển lớp",
                    "Lớp bạn ứng tuyển đã chọn được gia sư khác. Cảm ơn bạn đã quan tâm, hẹn gặp lại ở các lớp tiếp theo.",
                    "CLASS_REQUEST", id);
        }

        ClassRequestDetailResponse detail = loadDetail(id);
        // Chỉ trả mật khẩu đúng lần tạo tài khoản mới để Lễ tân bàn giao cho gia đình.
        detail.setInitialPassword(initialPassword);
        return detail;
    }

    @Transactional
    public ClassRequestDetailResponse complete(
            Long id, CompleteMatchRequest body, HttpServletRequest httpRequest) {
        Map<String, Object> row = lockRequest(id);
        postingOwner.requireOwnsRequest(id);
        if ("CANCELLED".equalsIgnoreCase((String) row.get("status"))) {
            throw new AppException(ErrorCode.CLASS_REQUEST_ALREADY_CANCELLED);
        }

        List<Map<String, Object>> classRows = jdbcTemplate.queryForList(
                """
                SELECT id, tutor_id, student_id, class_name, status,
                       sessions_per_week, price_per_session
                FROM classes
                WHERE class_request_id = ?
                ORDER BY id DESC LIMIT 1
                FOR UPDATE
                """,
                id);
        if (classRows.isEmpty() || !"TRIAL".equalsIgnoreCase((String) classRows.get(0).get("status"))) {
            throw new AppException(ErrorCode.MATCH_REQUEST_NOT_TRIAL);
        }

        activateTrialClass(classRows.get(0), row.get("fee_percentage"), body, id, httpRequest);

        return getClassRequest(id);
    }

    /** Lớp tạo từ đề xuất (không có đơn): Lễ tân xác nhận sau dạy thử thành công. */
    @Transactional
    public void completeDirectClass(Long classId, CompleteMatchRequest body, HttpServletRequest httpRequest) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT id, tutor_id, student_id, class_name, status, sessions_per_week, price_per_session, class_request_id
                FROM classes WHERE id = ? FOR UPDATE
                """,
                classId);
        if (rows.isEmpty() || !"TRIAL".equalsIgnoreCase((String) rows.get(0).get("status"))
                || rows.get(0).get("class_request_id") != null) {
            throw new AppException(ErrorCode.MATCH_REQUEST_NOT_TRIAL);
        }
        activateTrialClass(rows.get(0), null, body, null, httpRequest);
    }

    /**
     * Hủy lớp tạo từ nhắn tin theo đơn khiếu nại (dạy thử hoặc đang học chính thức). Lớp dạy thử bị hủy thì
     * hủy luôn khoản phí chưa đóng và ẩn bài giảng; khoản tiền của lớp chính thức do khiếu nại xử lý.
     */
    @Transactional
    public void cancelDirectClassForComplaint(Long classId, String reason, HttpServletRequest httpRequest) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT id, tutor_id, student_id, class_name, status, class_request_id FROM classes WHERE id = ? FOR UPDATE",
                classId);
        if (rows.isEmpty() || rows.get(0).get("class_request_id") != null) {
            throw new AppException(ErrorCode.MATCH_REQUEST_NOT_TRIAL);
        }
        String status = (String) rows.get(0).get("status");
        boolean trial = "TRIAL".equalsIgnoreCase(status);
        if (!trial && !"ACTIVE".equalsIgnoreCase(status)) {
            throw new AppException(ErrorCode.MATCH_REQUEST_NOT_TRIAL);
        }
        if (trial) {
            paymentService.cancelDraftPayment(classId);
            jdbcTemplate.update(
                    "UPDATE lessons SET status = 'HIDDEN', updated_at = NOW() WHERE class_id = ? AND status = 'PUBLISHED'",
                    classId);
        }
        jdbcTemplate.update("UPDATE classes SET status = 'CANCELLED', updated_at = NOW() WHERE id = ?", classId);
        Long currentUserId = getCurrentUserId();
        auditLogService.log(currentUserId, "CANCEL_DIRECT_CLASS_BY_COMPLAINT", "CLASS", classId,
                Map.of("reason", reason), httpRequest);
        String content = "Lớp " + safe((String) rows.get(0).get("class_name")) + " đã kết thúc theo khiếu nại. Lý do: " + reason;
        lifecycle.notifyUser(((Number) rows.get(0).get("tutor_id")).longValue(), "Lớp học đã kết thúc", content,
                "CLASS", classId);
        lifecycle.notifyUser(((Number) rows.get(0).get("student_id")).longValue(), "Lớp học đã kết thúc", content,
                "CLASS", classId);
    }

    /** Lớp thu học phí phụ huynh thì gia sư báo thành công chưa kích hoạt: chờ lễ tân duyệt và phụ huynh đóng. */
    public boolean requiresParentTuition(Long classId) {
        return !jdbcTemplate.queryForList(
                "SELECT id FROM payments WHERE class_id = ? AND payer_type = 'PARENT' AND status <> 'CANCELLED'",
                Long.class, classId).isEmpty();
    }

    /**
     * Gia sư kích hoạt lớp sau khi báo dạy thử thành công (trial_report, V31).
     *
     * <p>Khóa dòng lớp FOR UPDATE (chống 2 tutor bấm chồng), đọc tỷ lệ phí từ
     * {@code class_requests} nếu có {@code class_request_id}, rồi gọi đúng
     * {@link #activateTrialClass} — không cần body {@code CompleteMatchRequest}
     * (gia sư không nhập thêm học phí/số buổi).</p>
     *
     * <p>Callee nằm trong transaction của {@code TrialReportService} (propagation REQUIRED).</p>
     */
    @Transactional
    public void tutorActivateTrial(Long classId, HttpServletRequest httpRequest) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT id, tutor_id, student_id, class_name, status, sessions_per_week, price_per_session, class_request_id
                FROM classes WHERE id = ? FOR UPDATE
                """,
                classId);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.CLASS_NOT_FOUND);
        }
        Map<String, Object> cl = rows.get(0);
        if (!"TRIAL".equalsIgnoreCase((String) cl.get("status"))) {
            throw new AppException(ErrorCode.CLASS_NOT_TRIAL);
        }

        // Đọc fee_percentage từ đơn nếu lớp có class_request_id
        Object requestFee = null;
        Long classRequestId = cl.get("class_request_id") != null
                ? ((Number) cl.get("class_request_id")).longValue()
                : null;
        if (classRequestId != null) {
            List<Map<String, Object>> feeRows = jdbcTemplate.queryForList(
                    "SELECT fee_percentage FROM class_requests WHERE id = ? FOR UPDATE",
                    classRequestId);
            if (!feeRows.isEmpty() && feeRows.get(0).get("fee_percentage") != null) {
                requestFee = feeRows.get(0).get("fee_percentage");
            }
        }

        activateTrialClass(cl, requestFee, null, classRequestId, httpRequest);
    }

    /** Dạy thử thất bại với lớp tạo từ đề xuất: hủy lớp và phí nháp, phụ huynh nhắn lại gia sư khác. */
    @Transactional
    public void cancelDirectTrialClass(Long classId, String reason, HttpServletRequest httpRequest) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT id, tutor_id, student_id, class_name, status, class_request_id FROM classes WHERE id = ? FOR UPDATE",
                classId);
        if (rows.isEmpty() || !"TRIAL".equalsIgnoreCase((String) rows.get(0).get("status"))
                || rows.get(0).get("class_request_id") != null) {
            throw new AppException(ErrorCode.MATCH_REQUEST_NOT_TRIAL);
        }
        paymentService.cancelDraftPayment(classId);
        jdbcTemplate.update(
                "UPDATE lessons SET status = 'HIDDEN', updated_at = NOW() WHERE class_id = ? AND status = 'PUBLISHED'", classId);
        jdbcTemplate.update("UPDATE classes SET status = 'CANCELLED', updated_at = NOW() WHERE id = ?", classId);
        Long currentUserId = getCurrentUserId();
        auditLogService.log(currentUserId, "CANCEL_DIRECT_TRIAL_CLASS", "CLASS", classId, Map.of("reason", reason), httpRequest);
        Long tutorId = ((Number) rows.get(0).get("tutor_id")).longValue();
        lifecycle.notifyUser(tutorId, "Kết quả dạy thử không thành công",
                "Lớp " + safe((String) rows.get(0).get("class_name")) + " không tiếp tục sau dạy thử. Lý do: " + reason,
                "CLASS", classId);
    }

    /** Chuyển lớp {@code TRIAL} sang {@code ACTIVE} và kích hoạt phí; dùng cho lớp có đơn và lớp tạo từ đề xuất. */
    private void activateTrialClass(
            Map<String, Object> cl, Object requestFee, CompleteMatchRequest body, Long id, HttpServletRequest httpRequest) {
                Long classId = ((Number) cl.get("id")).longValue();
        Long tutorId = ((Number) cl.get("tutor_id")).longValue();
        Long studentId = ((Number) cl.get("student_id")).longValue();
        String className = (String) cl.get("class_name");

        // Ưu tiên dữ liệu trên lớp, thiếu thì lấy từ body.
        int sessionsPerWeek = cl.get("sessions_per_week") != null
                ? ((Number) cl.get("sessions_per_week")).intValue()
                : (body != null && body.getSessionsPerWeek() != null ? body.getSessionsPerWeek() : 0);
        BigDecimal pricePerSession = cl.get("price_per_session") != null
                ? new BigDecimal(cl.get("price_per_session").toString())
                : (body != null ? body.getPricePerSession() : null);
        // Tỷ lệ phí: body > snapshot payment NEW lúc ghép lớp > đơn class_requests.
        BigDecimal bodyFee = body != null ? body.getFeePercentage() : null;
        BigDecimal draftFee = paymentDraftFeePercentage(classId);
        BigDecimal feePercentage = bodyFee != null
                ? bodyFee
                : draftFee != null
                        ? draftFee
                        : requestFee != null
                                ? new BigDecimal(requestFee.toString())
                                : null;

        if (sessionsPerWeek <= 0 || pricePerSession == null) {
            throw new AppException(ErrorCode.CLASS_FEE_INCOMPLETE);
        }

        // Lớp thu học phí phụ huynh: bắt buộc đã đóng tháng đầu mới được chính thức.
        List<String> tuition = jdbcTemplate.queryForList(
                "SELECT status FROM payments WHERE class_id = ? AND payer_type = 'PARENT' ORDER BY id DESC LIMIT 1",
                String.class, classId);
        if (!tuition.isEmpty() && !"PAID".equals(tuition.get(0))) {
            throw new AppException(ErrorCode.PARENT_TUITION_UNPAID);
        }

        // Lưu giá trị bổ sung vào lớp, là nguồn duy nhất tính phí.
        jdbcTemplate.update(
                "UPDATE classes SET sessions_per_week = ?, price_per_session = ?, updated_at = NOW() WHERE id = ?",
                sessionsPerWeek, pricePerSession, classId);

        Long currentUserId = getCurrentUserId();
        jdbcTemplate.update(
                """
                UPDATE classes SET status = 'ACTIVE', active_from = COALESCE(active_from, CURRENT_DATE),
                    end_date = CASE WHEN class_type = 'SHORT_TERM'
                                    THEN (COALESCE(active_from, CURRENT_DATE) + INTERVAL '3 months')::date END,
                    updated_at = NOW()
                WHERE id = ?
                """,
                classId);
        if (id != null) {
            jdbcTemplate.update(
                    "UPDATE class_requests SET updated_at = NOW(), handled_by = COALESCE(handled_by, ?) WHERE id = ?",
                    currentUserId, id);
        }

        // Kích hoạt payment NEW -> NOT_SUBMITTED (tính amount, ghi đè fee nếu body có).
        if (tuition.isEmpty()) {
            paymentService.createForClassWithFeeInfo(classId, feePercentage, sessionsPerWeek, pricePerSession);
        } else if (bodyFee != null) {
            // Tỷ lệ chỉ đổi phần trung tâm giữ lại, không đổi số phụ huynh đã đóng.
            jdbcTemplate.update(
                    "UPDATE payments SET fee_percentage = ?, updated_at = NOW() WHERE class_id = ? AND payer_type = 'PARENT'",
                    bodyFee, classId);
        }

        if (!tuition.isEmpty()) {
            paymentService.createTutorPayout(classId);
        } else {
            // Lớp gia sư tự thu học phí: phí nhận lớp phải nộp trong 37 ngày kể từ ngày chính thức.
            jdbcTemplate.update(
                    """
                    UPDATE payments SET due_date = CURRENT_DATE + 37
                    WHERE class_id = ? AND payer_type = 'TUTOR' AND status <> 'PAID' AND due_date IS NULL
                    """,
                    classId);
        }

        auditLogService.log(currentUserId, "COMPLETE_CLASS_REQUEST", id != null ? "CLASS_REQUEST" : "CLASS",
                id != null ? id : classId,
                Map.of("classId", classId, "tutorId", tutorId, "status", "ACTIVE"), httpRequest);

        String safeName = safe(className);
        lifecycle.notifyUser(tutorId, "Ghép lớp thành công",
                "Lớp học " + safeName + " đã hoàn tất dạy thử và chính thức bắt đầu giảng dạy.", "CLASS", classId);
        lifecycle.notifyUser(studentId, "Lớp học chính thức",
                "Lớp học " + safeName + " đã chuyển sang trạng thái chính thức. Giáo viên sẽ sắp xếp lịch học cố định trong thời gian tới.",
                "CLASS", classId);
    }

    /**
     * Ghép lại khi dạy thử không thành công và phụ huynh muốn tìm gia sư khác.
     *
     * <p>Lớp {@code TRIAL} và phí nháp bị hủy, gia sư cũ {@code TERMINATED}, lớp về {@code REMATCH} không còn
     * gia sư chỉ định. Các gia sư trước đó không được chọn quay lại danh sách ứng tuyển.
     */
    @Transactional
    public ClassRequestDetailResponse rematch(
            Long id, RematchMatchRequest request, HttpServletRequest httpRequest) {
        rematchClass(id, request.getReason().trim(), false, httpRequest);
        return getClassRequest(id);
    }

    /**
     * Ghép lại dùng chung cho trang Lớp cần gia sư và cho giải quyết khiếu nại.
     *
     * @param allowActive {@code true} khi gọi từ khiếu nại: nhận thêm lớp {@code ACTIVE}; hạn tháng đầu do
     *                    {@code ComplaintTargetEvaluator} kiểm tra. Lớp {@code ACTIVE} giữ nguyên bài giảng và khoản phí.
     */
    @Transactional
    public void rematchClass(Long id, String reason, boolean allowActive, HttpServletRequest httpRequest) {
        rematchClass(id, reason, allowActive, false, httpRequest);
    }

    /**
     * Phiên bản cho hàng đợi báo cáo dạy thử thất bại (task): bỏ guard {@code status = MATCHED},
     * vì request có thể đã về {@code REMATCH} sau lần ghép lại trước đó — thao tác vẫn idempotent.
     */
    @Transactional
    public void rematchClass(
            Long id, String reason, boolean allowActive, boolean skipStatusGuard, HttpServletRequest httpRequest) {
        Map<String, Object> row = lockRequest(id);
        postingOwner.requireOwnsRequest(id);
        String status = (String) row.get("status");
        if ("CANCELLED".equalsIgnoreCase(status)) {
            throw new AppException(ErrorCode.CLASS_REQUEST_ALREADY_CANCELLED);
        }

        ClassSnapshot trial = lifecycle.findLatestClass(id)
                .filter(cl -> skipStatusGuard || "MATCHED".equalsIgnoreCase(status))
                .filter(cl -> cl.isTrial()
                        || (skipStatusGuard && cl.isTrialFail())
                        || (allowActive && "ACTIVE".equalsIgnoreCase(cl.status())))
                .orElseThrow(() -> new AppException(ErrorCode.MATCH_REQUEST_NOT_TRIAL));
        boolean fromActive = "ACTIVE".equalsIgnoreCase(trial.status());

        Long currentUserId = getCurrentUserId();

        lifecycle.closeOpenClasses(id);
        lifecycle.terminateTutor(id, trial.tutorId());
        List<Long> reopenedTutors = lifecycle.reopenRejectedApplications(id);

        jdbcTemplate.update(
                """
                UPDATE class_requests
                SET status = 'REMATCH', handled_by = ?, updated_at = NOW()
                WHERE id = ?
                """,
                currentUserId, id);

        auditLogService.log(currentUserId, "REMATCH_CLASS_REQUEST", "CLASS_REQUEST", id,
                Map.of("reason", reason, "oldTutorId", trial.tutorId(), "cancelledClassId", trial.id()),
                httpRequest);

        if (fromActive) {
            lifecycle.notifyUser(trial.tutorId(), "Lớp học đã kết thúc theo khiếu nại",
                    "Lớp " + safe(trial.className()) + " đã kết thúc theo khiếu nại, trung tâm sẽ tìm gia sư khác. "
                            + "Lý do: " + reason + ". Bạn sẽ không thể ứng tuyển lại lớp này.",
                    "CLASS", trial.id());
        } else {
            lifecycle.notifyUser(trial.tutorId(), "Kết quả dạy thử không thành công",
                    "Lớp dạy thử " + safe(trial.className()) + " đã kết thúc do dạy thử không thành công. Lý do: "
                            + reason + ". Bạn sẽ không thể ứng tuyển lại lớp này.",
                    "CLASS", trial.id());
        }
        lifecycle.notifyUser(trial.studentId(), "Trung tâm đang tìm gia sư mới",
                (fromActive ? "Lớp " : "Lớp dạy thử ") + safe(trial.className())
                        + " đã kết thúc. Trung tâm đang tìm gia sư khác phù hợp và sẽ liên hệ lại với gia đình.",
                "CLASS", trial.id());
        for (Long reopenedTutor : reopenedTutors) {
            lifecycle.notifyUser(reopenedTutor, "Lớp bạn từng ứng tuyển đang tìm gia sư",
                    "Lớp bạn từng ứng tuyển đang cần gia sư. Hồ sơ của bạn đã được đưa lại vào danh sách ứng tuyển.",
                    "CLASS_REQUEST", id);
        }
    }

    /**
     * Hủy lớp ở trang Lớp cần gia sư. Lớp đã học chính thức không hủy được ở đây,
     * phải qua đơn khiếu nại để hệ thống tính tiền.
     */
    @Transactional
    public void cancel(Long id, CancelClassRequest request, HttpServletRequest httpRequest) {
        cancelRequest(id, request.getReason().trim(), false, httpRequest);
    }

    /** Hủy lớp theo đơn khiếu nại đã xác minh: nhận cả lớp đang học chính thức. */
    @Transactional
    public void cancelForComplaint(Long id, String reason, HttpServletRequest httpRequest) {
        cancelRequest(id, reason, true, httpRequest);
    }

    private void cancelRequest(Long id, String reason, boolean fromComplaint, HttpServletRequest httpRequest) {
        Map<String, Object> row = lockRequest(id);
        postingOwner.requireOwnsRequest(id);
        if ("CANCELLED".equalsIgnoreCase((String) row.get("status"))) {
            throw new AppException(ErrorCode.CLASS_REQUEST_ALREADY_CANCELLED);
        }

        Optional<ClassSnapshot> latestClass = lifecycle.findLatestClass(id);
        if (!fromComplaint && latestClass.filter(cl -> "ACTIVE".equalsIgnoreCase(cl.status())).isPresent()) {
            throw new AppException(ErrorCode.CLASS_REQUEST_CANCEL_EXPIRED);
        }

        Long currentUserId = getCurrentUserId();

        // Thông báo trước khi đổi APPLIED → REJECTED để giữ được danh sách người nhận.
        notifyApplicants(id, "Lớp cần gia sư đã bị hủy", "Lớp bạn ứng tuyển đã bị hủy. Lý do: " + reason);

        Optional<ClassSnapshot> openClass = latestClass.filter(ClassSnapshot::isOpen);
        lifecycle.closeOpenClasses(id);
        openClass.ifPresent(cl -> lifecycle.terminateTutor(id, cl.tutorId()));
        lifecycle.rejectPendingApplications(id);

        jdbcTemplate.update(
                "UPDATE class_requests SET status = 'CANCELLED', cancel_reason = ?, handled_by = ?, updated_at = NOW() WHERE id = ?",
                reason, currentUserId, id);

        auditLogService.log(currentUserId, "CANCEL_CLASS_REQUEST", "CLASS_REQUEST", id,
                Map.of("reason", reason), httpRequest);

        openClass.ifPresent(cl -> {
            String content = "Lớp " + safe(cl.className()) + " đã bị hủy. Lý do: " + reason;
            lifecycle.notifyUser(cl.tutorId(), "Lớp học đã bị hủy", content, "CLASS", cl.id());
            lifecycle.notifyUser(cl.studentId(), "Lớp học đã bị hủy", content, "CLASS", cl.id());
        });
    }

    // ---------------------------------------------------------------- HELPER

    private ClassRequestDetailResponse loadDetail(Long id) {
        return queryRepository.findDetailById(id)
                .orElseThrow(() -> new AppException(ErrorCode.CLASS_REQUEST_NOT_FOUND));
    }

    /** Lễ tân xem được mọi đơn (đơn người khác chỉ xem); thao tác bị chặn ở {@code requireOwnsRequest}. */
    private ClassRequestDetailResponse loadVisibleDetail(Long id) {
        ClassRequestDetailResponse detail = loadDetail(id);
        return detail;
    }

    private Map<String, Object> lockRequest(Long id) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT id, parent_id, student_id, class_requirement, teaching_mode,
                       price_per_session, fee_percentage, status,
                       student_name, student_grade, student_school, student_learning_goal, contact_name, contact_phone
                FROM class_requests
                WHERE id = ?
                FOR UPDATE
                """,
                id);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.CLASS_REQUEST_NOT_FOUND);
        }
        return rows.get(0);
    }

    private void requireActiveTutor(Long tutorId) {
        tutorRepository.findPublicByIdAndProfileStatus(tutorId, ProfileStatus.ACTIVE.name())
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_NOT_ACTIVE));
    }

    private static boolean touchesLockedField(UpdateClassRequest request) {
        return notBlank(request.getParentName())
                || notBlank(request.getParentEmail())
                || notBlank(request.getParentAddress())
                || notBlank(request.getStudentName())
                || notBlank(request.getGrade())
                || notBlank(request.getSchool())
                || notBlank(request.getContactPhone())
                || notBlank(request.getGenderRequirement())
                || notBlank(request.getDurationType())
                || notBlank(request.getProvince())
                || notBlank(request.getWard())
                || notBlank(request.getAddress())
                || notBlank(request.getPreferredSchedule());
    }

    /** Học sinh chưa có tài khoản thì lưu tạm trên đơn, đã có thì cập nhật hồ sơ học sinh. */
    private void updateParentAndStudentInfo(Map<String, Object> row, UpdateClassRequest request) {
        Long requestId = ((Number) row.get("id")).longValue();
        Long parentId = row.get("parent_id") != null ? ((Number) row.get("parent_id")).longValue() : null;
        Long studentId = row.get("student_id") != null ? ((Number) row.get("student_id")).longValue() : null;

        if (trimToNull(request.getContactPhone()) != null) {
            updatePhone(requestId, parentId, request.getContactPhone());
        }
        if (parentId == null && trimToNull(request.getParentName()) != null) {
            jdbcTemplate.update("UPDATE class_requests SET contact_name = ? WHERE id = ?",
                    trimToNull(request.getParentName()), requestId);
        }
        jdbcTemplate.update(
                """
                UPDATE parents SET
                    full_name  = COALESCE(?, full_name),
                    email      = COALESCE(?, email),
                    address    = COALESCE(?, address),
                    updated_at = NOW()
                WHERE id = ?
                """,
                trimToNull(request.getParentName()),
                trimToNull(request.getParentEmail()),
                trimToNull(request.getParentAddress()),
                parentId);

        String studentName = trimToNull(request.getStudentName());
        String grade = trimToNull(request.getGrade());
        String school = trimToNull(request.getSchool());
        String goal = trimToNull(request.getLearningGoal());

        if (studentId == null) {
            jdbcTemplate.update(
                    """
                    UPDATE class_requests SET
                        student_name          = COALESCE(?, student_name),
                        student_grade         = COALESCE(?, student_grade),
                        student_school        = COALESCE(?, student_school),
                        student_learning_goal = COALESCE(?, student_learning_goal)
                    WHERE id = ?
                    """,
                    studentName, grade, school, goal, requestId);
            return;
        }

        jdbcTemplate.update(
                """
                UPDATE students SET
                    grade         = COALESCE(?, grade),
                    school        = COALESCE(?, school),
                    learning_goal = COALESCE(?, learning_goal),
                    updated_at    = NOW()
                WHERE id = ?
                """,
                grade, school, goal, studentId);
        if (studentName != null) {
            jdbcTemplate.update(
                    "UPDATE users SET full_name = ?, updated_at = NOW() WHERE id = ?", studentName, studentId);
        }
    }

    /** Kết quả tìm/tạo học sinh: {@code created} = true khi vừa tạo tài khoản mới. */
    /**
     * Mật khẩu mặc định của học sinh, chỉ khi học sinh chưa đổi mật khẩu.
     * Cho Lễ tân xem lại khi lỡ đóng popup lúc tạo tài khoản.
     */
    private String findUnchangedDefaultPassword(Long requestId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT u.must_change_password, u.password_hash
                FROM class_requests cr
                JOIN users u ON u.id = cr.student_id
                WHERE cr.id = ?
                """,
                requestId);
        if (rows == null || rows.isEmpty()) {
            return null;
        }
        Map<String, Object> row = rows.get(0);
        boolean mustChange = Boolean.TRUE.equals(row.get("must_change_password"));
        String hash = (String) row.get("password_hash");
        if (!mustChange || hash == null) {
            return null;
        }
        if (passwordEncoder.matches(DEFAULT_STUDENT_PASSWORD, hash)) {
            return DEFAULT_STUDENT_PASSWORD;
        }
        return passwordEncoder.matches(StudentAccountService.LEGACY_STUDENT_PASSWORD, hash)
                ? StudentAccountService.LEGACY_STUDENT_PASSWORD
                : null;
    }

    private Long getCurrentUserId() {
        var context = SecurityContextHolder.getContext();
        if (context == null || context.getAuthentication() == null) {
            return null;
        }
        return userRepository.findByUsername(context.getAuthentication().getName())
                .map(User::getId)
                .orElse(null);
    }

    /** Tỷ lệ phí đóng băng trên bản nháp payment {@code NEW}: sửa đơn sau đó không làm đổi phí. */
    private BigDecimal paymentDraftFeePercentage(Long classId) {
        List<BigDecimal> fees = jdbcTemplate.queryForList(
                """
                SELECT fee_percentage FROM payments
                WHERE class_id = ? AND payer_type = 'TUTOR' AND status = 'NEW'
                ORDER BY id DESC LIMIT 1
                """,
                BigDecimal.class, classId);
        return fees.isEmpty() ? null : fees.get(0);
    }

    private void updatePhone(Long requestId, Long parentId, String rawPhone) {
        String phone = PhoneNumbers.normalize(rawPhone);
        if (phone == null || !ConsultationService.VN_PHONE.matcher(phone).matches()) {
            throw new AppException(ErrorCode.CHAT_INVALID_PHONE);
        }
        if (parentId == null) {
            jdbcTemplate.update("UPDATE class_requests SET contact_phone = ? WHERE id = ?", phone, requestId);
            return;
        }
        Integer taken = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM parents WHERE phone = ? AND id <> ?", Integer.class, phone, parentId);
        if (taken != null && taken > 0) {
            throw new AppException(ErrorCode.PARENT_PHONE_ALREADY_REGISTERED);
        }
        Integer usedByOtherAccount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*) FROM users
                WHERE (phone = ? OR username = ?) AND id IS DISTINCT FROM (SELECT user_id FROM parents WHERE id = ?)
                """,
                Integer.class, phone, phone, parentId);
        if (usedByOtherAccount != null && usedByOtherAccount > 0) {
            throw new AppException(ErrorCode.PHONE_EXISTED);
        }
        // Chạy trước khi đổi parents.phone để còn so được tên đăng nhập với số cũ.
        jdbcTemplate.update(
                """
                UPDATE users u SET phone = ?,
                    username = CASE WHEN u.username = p.phone OR u.username LIKE 'ph\\_%' THEN ? ELSE u.username END,
                    updated_at = NOW()
                FROM parents p WHERE p.id = ? AND u.id = p.user_id
                """,
                phone, phone, parentId);
        jdbcTemplate.update("UPDATE parents SET phone = ?, updated_at = NOW() WHERE id = ?", phone, parentId);
    }

    private void applyParentAccount(ClassRequestDetailResponse detail) {
        if (detail.getParentPhone() == null) {
            return;
        }
        ParentAccountService.PhoneStatus status = parentAccountService.lookup(detail.getParentPhone());
        if (status == null) {
            return;
        }
        detail.setAccountStatus(status.status());
        detail.setAccountParentName(status.parentName());
        detail.setAccountChildCount(status.childCount());
        if (status.parentId() != null) {
            detail.setAccountChildNames(parentAccountService.childNames(status.parentId()));
        }
        if (detail.getParentId() != null) {
            detail.setParentInitialPassword(parentAccountService.unchangedDefaultPassword(detail.getParentId()));
        }
    }

    /** Thông báo cho phụ huynh nếu hồ sơ đã có tài khoản. */
    private void notifyParent(Long parentId, String title, String content, Long classRequestId) {
        jdbcTemplate.update(
                """
                INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
                SELECT user_id, ?, ?, 'CLASS_REQUEST', ? FROM parents WHERE id = ? AND user_id IS NOT NULL
                """,
                title, content, classRequestId, parentId);
    }

    /** Thông báo cho các gia sư đang ứng tuyển lớp. */
    private void notifyApplicants(Long classRequestId, String title, String content) {
        jdbcTemplate.update(
                """
                INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
                SELECT tutor_id, ?, ?, 'CLASS_REQUEST', ?
                FROM class_applications
                WHERE class_request_id = ? AND status = 'APPLIED'
                """,
                title, content, classRequestId, classRequestId);
    }

    private static boolean notBlank(Object value) {
        return value != null && !value.toString().isBlank();
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static String limit(String value, int max) {
        return value == null || value.length() <= max ? value : value.substring(0, max);
    }

    private static String safe(String value) {
        return value == null ? "" : value;
    }
}
