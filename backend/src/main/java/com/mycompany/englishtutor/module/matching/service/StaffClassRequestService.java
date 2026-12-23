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
import com.mycompany.englishtutor.module.matching.api.request.CreateClassRequest;
import com.mycompany.englishtutor.module.matching.api.request.ParentCheckRequest;
import com.mycompany.englishtutor.module.matching.api.request.RematchMatchRequest;
import com.mycompany.englishtutor.module.matching.api.request.UpdateClassRequest;
import com.mycompany.englishtutor.module.matching.api.response.ClassApplicationResponse;
import com.mycompany.englishtutor.module.matching.api.response.ClassRequestDetailResponse;
import com.mycompany.englishtutor.module.matching.api.response.InboxSummaryResponse;
import com.mycompany.englishtutor.module.matching.api.response.ClassRequestSummaryResponse;
import com.mycompany.englishtutor.module.matching.api.response.ParentCheckResponse;
import com.mycompany.englishtutor.module.matching.repository.StaffClassRequestQueryRepository;
import com.mycompany.englishtutor.module.matching.service.MatchingLifecycleSupport.ClassSnapshot;
import com.mycompany.englishtutor.module.payment.service.PaymentService;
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
 * Nghiệp vụ Nhân viên hỗ trợ/Admin quản lý Lớp cần gia sư.
 *
 * <p>Một lớp đi theo hai đường: có gia sư chỉ định thì Nhân viên hỗ trợ xác nhận và chuyển dạy thử, không có thì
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

    /**
     * Đơn (class_requests) mà một lớp (classes, alias {@code c}) sinh ra từ đó, suy ra qua chuỗi quan hệ
     * thật: classes.contract_id -> contracts.room_id -> chat_rooms.class_application_id ->
     * class_applications.class_request_id. NULL nghĩa là lớp tạo trực tiếp qua chat, không qua đơn đăng.
     */
    private static final String CLASS_REQUEST_ID_SUBQUERY = """
            (SELECT ca.class_request_id
             FROM contracts ctr
             JOIN chat_rooms room ON room.id = ctr.room_id
             JOIN class_applications ca ON ca.id = room.class_application_id
             WHERE ctr.id = c.contract_id)""";

    JdbcTemplate jdbcTemplate;
    StaffClassRequestQueryRepository queryRepository;
    UserRepository userRepository;
    AuditLogService auditLogService;
    PasswordEncoder passwordEncoder;
    PaymentService paymentService;
    MatchingLifecycleSupport lifecycle;
    ParentResolver parentResolver;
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
    /**
     * Đọc chi tiết một đơn để trả về FE: nạp đơn, tính cờ canOperate (người xem có được thao tác không),
     * và chỉ người được thao tác mới nhận mật khẩu khởi tạo của phụ huynh (để đọc cho phụ huynh qua điện thoại).
     */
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

    /** Nhân viên hỗ trợ kiểm tra SĐT trong lúc nhập form: SĐT đã có của phụ huynh nào, họ tên có khớp không. */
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

    /**
     * Nút "Tạo yêu cầu lớp": Nhân viên hỗ trợ lập đơn hộ phụ huynh (phụ huynh không tự đăng đơn trên web).
     * Đơn sinh ra ở trạng thái {@code WORKING} (chưa đăng), nằm trong một transaction.
     */
    @Transactional
    public ClassRequestDetailResponse create(CreateClassRequest request, HttpServletRequest httpRequest) {
        // Bước 1: tìm phụ huynh theo SĐT đã chuẩn hóa (0912... và +84912... là một); chưa có thì tạo hồ sơ phụ huynh.
        String parentName = request.getParentName().trim();
        ParentResolver.Parent parent =
                parentResolver.resolve(parentName, PhoneNumbers.normalize(request.getPhone()));
        // Bước 2: SĐT đã thuộc phụ huynh khác tên (so tên bỏ dấu, không phân biệt hoa thường) -> chặn nhập nhầm SĐT.
        if (!ParentResolver.sameName(parent.fullName(), parentName)) {
            throw new AppException(ErrorCode.PARENT_PHONE_BELONGS_TO_OTHER);
        }
        Long parentId = parent.id();
        // Bước 3: phụ huynh chưa có tài khoản thì tạo luôn để đăng nhập bằng SĐT.
        parentAccountService.ensureParent(parent.fullName(), PhoneNumbers.normalize(request.getPhone()));
        Long currentUserId = getCurrentUserId();
        // Bước 4: nhân viên hỗ trợ tạo đơn hộ phụ huynh thì tự phụ trách và đang xử lý luôn; Quản trị viên tạo thì chưa gán.
        Long ownerId = postingOwner.isAdminActor() ? null : currentUserId;

        // Bước 5: INSERT đơn, trạng thái 'WORKING' ngay (bỏ qua bước "NEW"). RETURNING id lấy mã đơn vừa tạo.
        // fee_percentage để trống thì mặc định 40 (COALESCE(?, 40)); assigned_at chỉ ghi khi có người phụ trách.
        Long classRequestId = jdbcTemplate.queryForObject(
                """
                INSERT INTO class_requests (
                    parent_id, class_requirement, gender_requirement, teaching_mode, price_per_session,
                    sessions_per_week, preferred_schedule, tutor_requirement, fee_percentage,
                    student_grade, purpose,
                    status, created_by, assigned_staff_id, assigned_at, duration_type,
                    province, ward, address
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, 40), ?, ?, 'WORKING', ?, ?, ?, ?, ?, ?, ?) RETURNING id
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
                trimToNull(request.getGrade()),
                trimToNull(request.getLearningGoal()),
                currentUserId,
                ownerId,
                ownerId == null ? null : java.sql.Timestamp.from(java.time.Instant.now()),
                request.getDurationType(),
                trimToNull(request.getProvince()),
                trimToNull(request.getWard()),
                trimToNull(request.getAddress()));

        // Bước 6: ghi nhật ký CREATE_CLASS_REQUEST (ai tạo đơn cho phụ huynh nào).
        Map<String, Object> details = new HashMap<>();
        details.put("parentName", request.getParentName());
        details.put("classRequirement", classRequirementOf(request));
        auditLogService.log(currentUserId, "CREATE_CLASS_REQUEST", "CLASS_REQUEST", classRequestId, details, httpRequest);
        // Bước 7: đọc lại đơn đầy đủ (kèm tên phụ huynh, người phụ trách...) để FE mở ngay ngăn chi tiết.
        return getClassRequest(classRequestId);
    }

    /** "Yêu cầu lớp học" không bắt buộc khi tạo; để trống thì sinh từ mục tiêu học (đơn cần nội dung này để đăng). */
    private static String classRequirementOf(CreateClassRequest request) {
        String text = trimToNull(request.getClassRequirement());
        if (text != null) return text;
        String goal = trimToNull(request.getLearningGoal());
        String fallback = goal != null ? goal : request.getParentName().trim();
        return "Tìm gia sư tiếng Anh 1 kèm 1 - " + fallback;
    }

    /**
     * Sửa thông tin lớp. {@code NEW}: mọi trường, thông tin học sinh lưu tạm trên đơn nếu chưa có tài khoản.
     * {@code REMATCH}: chỉ học phí, số buổi/tuần, thời lượng buổi, hình thức học, mục tiêu, yêu cầu gia sư,
     * và báo cho gia sư đang ứng tuyển.
     */
    @Transactional
    public ClassRequestDetailResponse update(Long id, UpdateClassRequest request, HttpServletRequest httpRequest) {
        // Bước 1: khóa dòng đơn (SELECT ... FOR UPDATE) rồi kiểm quyền: chỉ NV đang phụ trách hoặc Admin được sửa.
        Map<String, Object> row = lockRequest(id);
        postingOwner.requireOwnsRequest(id);
        // Bước 2: chỉ sửa đơn WORKING hoặc REMATCH. Đơn NEW phải "Bắt đầu xử lý" trước; các trạng thái khác không sửa được.
        String status = (String) row.get("status");
        boolean rematch = "REMATCH".equalsIgnoreCase(status);
        if (!rematch && !"WORKING".equalsIgnoreCase(status)) {
            // Đơn Chờ xử lý phải chuyển sang Đang xử lý trước khi sửa.
            throw new AppException("NEW".equalsIgnoreCase(status)
                    ? ErrorCode.CLASS_REQUEST_NOT_WORKING : ErrorCode.CLASS_REQUEST_NOT_EDITABLE);
        }
        // Bước 3: đơn ghép lại (REMATCH) đã có phụ huynh/học sinh nên chỉ được sửa vài trường (học phí, số buổi...).
        if (rematch && touchesLockedField(request)) {
            throw new AppException(ErrorCode.CLASS_REQUEST_FIELD_LOCKED);
        }

        // Bước 4: UPDATE các cột của đơn. COALESCE(?, cột) = chỉ ghi trường nào FE có gửi, trường null thì giữ nguyên.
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
        // Bước 5: cập nhật tên/SĐT phụ huynh và thông tin học sinh (hàm riêng bên dưới).
        updateParentAndStudentInfo(row, request);

        // Bước 6: ghi nhật ký UPDATE_CLASS_REQUEST.
        auditLogService.log(getCurrentUserId(), "UPDATE_CLASS_REQUEST", "CLASS_REQUEST", id, null, httpRequest);
        // Bước 7: đơn ghép lại đã có gia sư ứng tuyển lại từ trước -> báo họ xem lại học phí/yêu cầu mới trước khi nhận lớp.
        if (rematch) {
            notifyApplicants(id, "Lớp bạn ứng tuyển đã cập nhật thông tin",
                    "Lớp bạn đang ứng tuyển vừa được cập nhật học phí hoặc yêu cầu. Vui lòng xem lại trước khi nhận lớp.");
        }
        return getClassRequest(id);
    }

    /**
     * Nút "Đăng lớp": chuyển đơn WORKING -> OPEN để gia sư thấy và ứng tuyển.
     * Chạy trong một transaction: lỗi ở bất kỳ bước nào thì hủy toàn bộ (kể cả tài khoản phụ huynh vừa tạo).
     */
    @Transactional
    public ClassRequestDetailResponse publish(Long id, HttpServletRequest httpRequest) {
        // Bước 1: khóa dòng đơn (SELECT ... FOR UPDATE) và đọc dữ liệu mới nhất; không có đơn thì báo CLASS_REQUEST_NOT_FOUND.
        Map<String, Object> row = lockRequest(id);
        // Bước 2: chỉ nhân viên đang phụ trách đơn hoặc Admin được đăng; người khác (hoặc đơn chưa ai nhận) -> POSTING_NOT_OWNER.
        postingOwner.requireOwnsRequest(id);
        // Bước 3: đơn phải đang WORKING. Đơn NEW -> báo "phải Bắt đầu xử lý trước", trạng thái khác -> CLASS_REQUEST_NOT_NEW.
        if (!"WORKING".equalsIgnoreCase((String) row.get("status"))) {
            throw new AppException("NEW".equalsIgnoreCase((String) row.get("status"))
                    ? ErrorCode.CLASS_REQUEST_NOT_WORKING : ErrorCode.CLASS_REQUEST_NOT_NEW);
        }
        // Tên học sinh và học phí không bắt buộc ở bước đăng tuyển; được chốt sau ở bước "Tạo lớp" khi chọn gia sư (xem startTrial).
        // Bước 4: đủ thông tin tối thiểu để đăng = có "yêu cầu lớp" và "hình thức học" (notBlank: khác null và không toàn khoảng trắng).
        boolean ready = notBlank(row.get("class_requirement"))
                && notBlank(row.get("teaching_mode"));
        if (!ready) {
            throw new AppException(ErrorCode.CLASS_REQUEST_NOT_READY);
        }

        // Bước 5: id của nhân viên đang bấm đăng (lấy từ JWT), sẽ ghi vào cột handled_by.
        Long currentUserId = getCurrentUserId();
        // Bước 6: đơn từ form tư vấn chưa có phụ huynh (parent_id null) thì phải có tài khoản phụ huynh trước khi đăng.
        Long parentId = row.get("parent_id") != null ? ((Number) row.get("parent_id")).longValue() : null;
        if (parentId == null) {
            // Yêu cầu tư vấn: nhân viên hỗ trợ đã gọi xác nhận SĐT, gắn vào hồ sơ sẵn có hoặc tạo tài khoản mới.
            parentId = parentAccountService.ensureParent(
                    (String) row.get("contact_name"), (String) row.get("contact_phone"));
        }
        // Bước 7: đổi trạng thái sang OPEN, gắn phụ huynh (nếu vừa tạo/tìm thấy) và ghi người xử lý.
        jdbcTemplate.update(
                "UPDATE class_requests SET status = 'OPEN', parent_id = ?, handled_by = ?, updated_at = NOW() WHERE id = ?",
                parentId, currentUserId, id);
        // Bước 8: gửi thông báo trong hệ thống cho phụ huynh (chỉ khi phụ huynh có tài khoản).
        notifyParent(parentId, "Lớp của bạn đã được duyệt",
                "Trung tâm đã đăng lớp của bạn. Gia sư có thể bắt đầu ứng tuyển.", id);

        // Bước 9: ghi nhật ký thao tác (ai, làm gì, trên đơn nào, từ IP nào) vào bảng audit_logs.
        auditLogService.log(currentUserId, "PUBLISH_CLASS_REQUEST", "CLASS_REQUEST", id,
                Map.of("status", "OPEN"), httpRequest);
        // Bước 10: đọc lại đơn đầy đủ (kèm quyền thao tác, mật khẩu khởi tạo của phụ huynh) để FE cập nhật màn hình.
        return getClassRequest(id);
    }

    /**
     * Gỡ đăng tuyển để sửa lại thông tin: {@code OPEN} → {@code WORKING} (tiếp tục giữ xử lý) hoặc
     * {@code NEW} (trả về Chờ xử lý). Các lượt ứng tuyển còn {@code APPLIED} bị xóa (không phải từ
     * chối) và gia sư được thông báo, vì tin đăng không còn hiển thị cho đến khi đăng lại.
     */
    @Transactional
    public ClassRequestDetailResponse unpublish(Long id, String targetStatus, HttpServletRequest httpRequest) {
        // Bước 1: trạng thái đích mặc định là WORKING; chỉ chấp nhận WORKING hoặc NEW, giá trị khác -> lỗi.
        String target = targetStatus == null ? "WORKING" : targetStatus.toUpperCase();
        if (!"WORKING".equals(target) && !"NEW".equals(target)) {
            throw new AppException(ErrorCode.CLASS_REQUEST_INVALID_STATE);
        }

        // Bước 2: khóa đơn, kiểm quyền phụ trách, và đơn phải đang OPEN (đang đăng) mới gỡ được.
        Map<String, Object> row = lockRequest(id);
        postingOwner.requireOwnsRequest(id);
        if (!"OPEN".equalsIgnoreCase((String) row.get("status"))) {
            throw new AppException(ErrorCode.CLASS_REQUEST_NOT_PUBLISHED);
        }

        // Bước 3: báo các gia sư đang ứng tuyển, rồi XÓA hẳn các lượt APPLIED (không chuyển REJECTED) vì đơn sẽ đăng lại.
        Long currentUserId = getCurrentUserId();
        notifyApplicants(id, "Lớp cần gia sư đã gỡ đăng tuyển",
                "Lớp bạn đang ứng tuyển đã được trung tâm gỡ khỏi danh sách đăng tuyển để cập nhật lại thông tin.");
        lifecycle.deletePendingApplications(id);

        // Bước 4: đổi trạng thái OPEN -> WORKING (hoặc NEW).
        jdbcTemplate.update(
                "UPDATE class_requests SET status = ?, updated_at = NOW() WHERE id = ?", target, id);

        // Bước 5: ghi nhật ký UNPUBLISH_CLASS_REQUEST kèm trạng thái đích, rồi trả chi tiết đơn.
        auditLogService.log(currentUserId, "UNPUBLISH_CLASS_REQUEST", "CLASS_REQUEST", id,
                Map.of("status", target), httpRequest);
        return getClassRequest(id);
    }


    /**
     * Nút "Xác nhận dạy thử đạt": nhân viên chuyển lớp {@code TRIAL} sang {@code ACTIVE} (chính thức).
     * Đơn vẫn ở {@code MATCHED}; phần kích hoạt nằm ở {@link #activateTrialClass}.
     */
    @Transactional
    public ClassRequestDetailResponse complete(Long id, HttpServletRequest httpRequest) {
        // Bước 1: khóa đơn, kiểm quyền phụ trách; đơn đã hủy thì không xác nhận nữa.
        Map<String, Object> row = lockRequest(id);
        postingOwner.requireOwnsRequest(id);
        if ("CANCELLED".equalsIgnoreCase((String) row.get("status"))) {
            throw new AppException(ErrorCode.CLASS_REQUEST_ALREADY_CANCELLED);
        }

        // Bước 2: tìm lớp mới nhất của đơn (đi theo chuỗi hợp đồng -> phòng chat -> lượt ứng tuyển -> đơn) và khóa dòng lớp.
        List<Map<String, Object>> classRows = jdbcTemplate.queryForList(
                """
                SELECT c.id, c.tutor_id, c.student_id, c.class_name, c.status, c.contract_id
                FROM classes c
                JOIN contracts ctr ON ctr.id = c.contract_id
                JOIN chat_rooms room ON room.id = ctr.room_id
                JOIN class_applications ca ON ca.id = room.class_application_id
                WHERE ca.class_request_id = ?
                ORDER BY c.id DESC LIMIT 1
                FOR UPDATE
                """,
                id);
        // Bước 3: lớp phải đang TRIAL (chưa có lớp hoặc đã ACTIVE rồi -> MATCH_REQUEST_NOT_TRIAL).
        if (classRows.isEmpty() || !"TRIAL".equalsIgnoreCase((String) classRows.get(0).get("status"))) {
            throw new AppException(ErrorCode.MATCH_REQUEST_NOT_TRIAL);
        }

        // Bước 4: kích hoạt lớp chính thức (ACTIVE, sinh khoản phí...), rồi trả chi tiết đơn.
        activateTrialClass(classRows.get(0), id, httpRequest);

        return getClassRequest(id);
    }

    /** Lớp tạo từ đề xuất (không có đơn): Nhân viên hỗ trợ xác nhận sau dạy thử thành công. */
    @Transactional
    public void completeDirectClass(Long classId, HttpServletRequest httpRequest) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT c.id, c.tutor_id, c.student_id, c.class_name, c.status, c.contract_id,
                       """ + CLASS_REQUEST_ID_SUBQUERY + """
                        AS class_request_id
                FROM classes c WHERE c.id = ? FOR UPDATE
                """,
                classId);
        if (rows.isEmpty() || !"TRIAL".equalsIgnoreCase((String) rows.get(0).get("status"))
                || rows.get(0).get("class_request_id") != null) {
            throw new AppException(ErrorCode.MATCH_REQUEST_NOT_TRIAL);
        }
        activateTrialClass(rows.get(0), null, httpRequest);
    }

    /**
     * Hủy lớp tạo từ nhắn tin theo đơn khiếu nại (dạy thử hoặc đang học chính thức). Lớp dạy thử bị hủy thì
     * hủy luôn khoản phí chưa đóng và ẩn bài giảng; khoản tiền của lớp chính thức do khiếu nại xử lý.
     */
    @Transactional
    public void cancelDirectClassForComplaint(Long classId, String reason, HttpServletRequest httpRequest) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT c.id, c.tutor_id, c.student_id, c.class_name, c.status, " + CLASS_REQUEST_ID_SUBQUERY
                        + " AS class_request_id FROM classes c WHERE c.id = ? FOR UPDATE",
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
            // Lớp Online còn cổng học phí phụ huynh (payer PARENT, chưa có phí gia sư trong TRIAL) cần hủy theo.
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

    /**
     * Lớp Online thu học phí phụ huynh thì gia sư báo thành công chưa kích hoạt: chờ nhân viên hỗ trợ
     * duyệt và phụ huynh đóng (xem {@code ParentTuitionService#request}, tạo khoản phí lúc đó, không
     * tạo sớm khi nhận lớp).
     */
    public boolean requiresParentTuition(Long classId) {
        return "ONLINE".equals(jdbcTemplate.queryForObject(
                "SELECT teaching_mode FROM classes WHERE id = ?", String.class, classId));
    }

    /**
     * Gia sư kích hoạt lớp sau khi báo dạy thử thành công (trial_report, V31).
     *
     * <p>Khóa dòng lớp FOR UPDATE (chống 2 tutor bấm chồng) rồi gọi {@link #activateTrialClass}.</p>
     *
     * <p>Callee nằm trong transaction của {@code TrialReportService} (propagation REQUIRED).</p>
     */
    @Transactional
    public void tutorActivateTrial(Long classId, HttpServletRequest httpRequest) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT c.id, c.tutor_id, c.student_id, c.class_name, c.status, c.contract_id,
                       """ + CLASS_REQUEST_ID_SUBQUERY + """
                        AS class_request_id
                FROM classes c WHERE c.id = ? FOR UPDATE
                """,
                classId);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.CLASS_NOT_FOUND);
        }
        Map<String, Object> cl = rows.get(0);
        if (!"TRIAL".equalsIgnoreCase((String) cl.get("status"))) {
            throw new AppException(ErrorCode.CLASS_NOT_TRIAL);
        }
        Long classRequestId = cl.get("class_request_id") != null
                ? ((Number) cl.get("class_request_id")).longValue()
                : null;

        activateTrialClass(cl, classRequestId, httpRequest);
    }

    /** Dạy thử thất bại với lớp tạo từ đề xuất: hủy lớp và phí nháp, phụ huynh nhắn lại gia sư khác. */
    @Transactional
    public void cancelDirectTrialClass(Long classId, String reason, HttpServletRequest httpRequest) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT c.id, c.tutor_id, c.student_id, c.class_name, c.status, " + CLASS_REQUEST_ID_SUBQUERY
                        + " AS class_request_id FROM classes c WHERE c.id = ? FOR UPDATE",
                classId);
        if (rows.isEmpty() || !"TRIAL".equalsIgnoreCase((String) rows.get(0).get("status"))
                || rows.get(0).get("class_request_id") != null) {
            throw new AppException(ErrorCode.MATCH_REQUEST_NOT_TRIAL);
        }
        // Lớp Online còn cổng học phí phụ huynh (payer PARENT, chưa có phí gia sư trong TRIAL) cần hủy theo.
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
    private void activateTrialClass(Map<String, Object> cl, Long id, HttpServletRequest httpRequest) {
        // Bước 1: lấy thông tin lớp từ dòng đã khóa ở hàm gọi (id = mã đơn, null nếu lớp tạo thẳng từ đề xuất).
        Long classId = ((Number) cl.get("id")).longValue();
        Long tutorId = ((Number) cl.get("tutor_id")).longValue();
        Long studentId = ((Number) cl.get("student_id")).longValue();
        String className = (String) cl.get("class_name");
        // Lớp chưa có hợp đồng thì chưa đủ căn cứ tính tiền -> CLASS_FEE_INCOMPLETE.
        if (cl.get("contract_id") == null) {
            throw new AppException(ErrorCode.CLASS_FEE_INCOMPLETE);
        }
        Long contractId = ((Number) cl.get("contract_id")).longValue();

        // Bước 2: lấy giá, tỷ lệ phí, số buổi/tuần (= số ca trong lịch hợp đồng) từ HỢP ĐỒNG.
        // Số tiền phải đúng như hợp đồng gia sư đã ký — không cho sửa qua form, tránh tranh chấp
        // "không giống hợp đồng" nếu dữ liệu trên lớp bị chỉnh sau khi tạo.
        Map<String, Object> contract = jdbcTemplate.queryForMap(
                """
                SELECT fee_percentage, price_per_session,
                       (SELECT COUNT(*) FROM contract_schedule_slots s WHERE s.contract_id = c.id) AS sessions_per_week
                FROM contracts c WHERE c.id = ?
                """,
                contractId);
        int sessionsPerWeek = ((Number) contract.get("sessions_per_week")).intValue();
        BigDecimal pricePerSession = new BigDecimal(contract.get("price_per_session").toString());
        BigDecimal feePercentage = new BigDecimal(contract.get("fee_percentage").toString());

        if (sessionsPerWeek <= 0 || pricePerSession == null) {
            throw new AppException(ErrorCode.CLASS_FEE_INCOMPLETE);
        }

        // Bước 3: lớp thu học phí phụ huynh (có khoản payer PARENT, tức lớp online): bắt buộc đã đóng tháng đầu mới được chính thức.
        // Danh sách `tuition` rỗng nghĩa là lớp offline (không có khoản học phí qua trung tâm); biến này còn dùng ở bước 6.
        List<String> tuition = jdbcTemplate.queryForList(
                "SELECT status FROM payments WHERE class_id = ? AND payer_type = 'PARENT' ORDER BY id DESC LIMIT 1",
                String.class, classId);
        if (!tuition.isEmpty() && !"PAID".equals(tuition.get(0))) {
            throw new AppException(ErrorCode.PARENT_TUITION_UNPAID);
        }

        // Ghi lại giá đã chốt lên lớp để hiển thị/vận hành (lịch dạy, báo cáo...); số buổi/tuần và phí vẫn tính từ hợp đồng.
        jdbcTemplate.update(
                "UPDATE classes SET price_per_session = ?, updated_at = NOW() WHERE id = ?",
                pricePerSession, classId);

        // Bước 4: đổi lớp TRIAL -> ACTIVE, ghi ngày chính thức active_from (mốc tính hạn khiếu nại 1 tháng);
        // lớp ngắn hạn (SHORT_TERM) còn được đặt end_date = ngày chính thức + 3 tháng.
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
        // Bước 5: đơn (nếu có) chỉ chạm updated_at và ghi người xử lý; trạng thái đơn vẫn là MATCHED.
        if (id != null) {
            jdbcTemplate.update(
                    "UPDATE class_requests SET updated_at = NOW(), handled_by = COALESCE(handled_by, ?) WHERE id = ?",
                    currentUserId, id);
        }

        // Bước 6: sinh khoản tiền theo loại lớp.
        // Lớp Offline: đây là lần đầu tạo phí nhận lớp của gia sư (tính amount theo số buổi thực tế).
        if (tuition.isEmpty()) {
            paymentService.createForClassWithFeeInfo(classId, feePercentage, sessionsPerWeek, pricePerSession);
        }

        // Lớp Online (phụ huynh đã đóng): ghi khoản chi công gia sư TUTOR_PAYOUT cho Kế toán (D1).
        // Lớp Offline: đặt hạn nộp phí nhận lớp.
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

        // Bước 7: ghi nhật ký COMPLETE_CLASS_REQUEST (gắn vào đơn nếu có đơn, không thì gắn vào lớp).
        auditLogService.log(currentUserId, "COMPLETE_CLASS_REQUEST", id != null ? "CLASS_REQUEST" : "CLASS",
                id != null ? id : classId,
                Map.of("classId", classId, "tutorId", tutorId, "status", "ACTIVE"), httpRequest);

        // Bước 8: báo gia sư và học sinh lớp đã chính thức.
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
        // Bước 1: khóa đơn, kiểm quyền phụ trách; đơn đã hủy thì không ghép lại được.
        Map<String, Object> row = lockRequest(id);
        postingOwner.requireOwnsRequest(id);
        String status = (String) row.get("status");
        if ("CANCELLED".equalsIgnoreCase(status)) {
            throw new AppException(ErrorCode.CLASS_REQUEST_ALREADY_CANCELLED);
        }

        // Bước 2: tìm lớp mới nhất của đơn (khóa dòng) và kiểm tra có được ghép lại không:
        //  - đơn phải MATCHED (trừ khi skipStatusGuard, dùng cho hàng đợi dạy thử thất bại);
        //  - lớp phải TRIAL; hoặc TRIAL_FAIL khi skipStatusGuard; hoặc ACTIVE khi gọi từ khiếu nại (allowActive).
        // Không thỏa -> MATCH_REQUEST_NOT_TRIAL.
        ClassSnapshot trial = lifecycle.findLatestClass(id)
                .filter(cl -> skipStatusGuard || "MATCHED".equalsIgnoreCase(status))
                .filter(cl -> cl.isTrial()
                        || (skipStatusGuard && cl.isTrialFail())
                        || (allowActive && "ACTIVE".equalsIgnoreCase(cl.status())))
                .orElseThrow(() -> new AppException(ErrorCode.MATCH_REQUEST_NOT_TRIAL));
        boolean fromActive = "ACTIVE".equalsIgnoreCase(trial.status());

        Long currentUserId = getCurrentUserId();

        // Bước 3: dọn lớp cũ.
        //  - closeOpenClasses: lớp TRIAL/ACTIVE -> CANCELLED, hủy khoản phí nháp, ẩn bài giảng của lớp TRIAL;
        //  - terminateTutor: gia sư cũ vào trạng thái TERMINATED (UNIQUE chặn họ ứng tuyển lại đơn này);
        //  - reopenRejectedApplications: các gia sư từng bị loại vì người khác được chọn quay lại APPLIED.
        lifecycle.closeOpenClasses(id);
        lifecycle.terminateTutor(id, trial.tutorId());
        List<Long> reopenedTutors = lifecycle.reopenRejectedApplications(id);

        // Bước 4: đơn chuyển sang REMATCH (đăng lại để tìm gia sư mới).
        jdbcTemplate.update(
                """
                UPDATE class_requests
                SET status = 'REMATCH', handled_by = ?, updated_at = NOW()
                WHERE id = ?
                """,
                currentUserId, id);

        // Bước 5: ghi nhật ký REMATCH_CLASS_REQUEST kèm lý do, gia sư cũ, lớp bị hủy.
        auditLogService.log(currentUserId, "REMATCH_CLASS_REQUEST", "CLASS_REQUEST", id,
                Map.of("reason", reason, "oldTutorId", trial.tutorId(), "cancelledClassId", trial.id()),
                httpRequest);

        // Bước 6: gửi thông báo. Lời nhắn khác nhau tùy lớp đang ACTIVE (do khiếu nại) hay TRIAL (dạy thử không đạt).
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

    /**
     * Hủy đơn dùng chung cho nút "Hủy" ({@code fromComplaint = false}) và giải quyết khiếu nại ({@code true}).
     * Đơn chuyển {@code CANCELLED} và không thể mở lại.
     */
    private void cancelRequest(Long id, String reason, boolean fromComplaint, HttpServletRequest httpRequest) {
        // Bước 1: khóa đơn, kiểm quyền phụ trách; đã hủy rồi thì không hủy lại.
        Map<String, Object> row = lockRequest(id);
        postingOwner.requireOwnsRequest(id);
        if ("CANCELLED".equalsIgnoreCase((String) row.get("status"))) {
            throw new AppException(ErrorCode.CLASS_REQUEST_ALREADY_CANCELLED);
        }

        // Bước 2: lớp đã học chính thức (ACTIVE) không hủy được từ trang đơn, vì còn phải tính tiền hoàn
        // -> phải đi qua khiếu nại (C3). Gọi từ khiếu nại thì bỏ qua kiểm tra này.
        Optional<ClassSnapshot> latestClass = lifecycle.findLatestClass(id);
        if (!fromComplaint && latestClass.filter(cl -> "ACTIVE".equalsIgnoreCase(cl.status())).isPresent()) {
            throw new AppException(ErrorCode.CLASS_REQUEST_CANCEL_EXPIRED);
        }

        Long currentUserId = getCurrentUserId();

        // Bước 3: báo các gia sư đang ứng tuyển.
        // Thông báo trước khi đổi APPLIED → REJECTED để giữ được danh sách người nhận.
        notifyApplicants(id, "Lớp cần gia sư đã bị hủy", "Lớp bạn ứng tuyển đã bị hủy. Lý do: " + reason);

        // Bước 4: dọn lớp và ứng viên: đóng lớp TRIAL/ACTIVE đang mở, chấm dứt gia sư của lớp đó (TERMINATED),
        // chuyển các lượt còn APPLIED sang REJECTED.
        Optional<ClassSnapshot> openClass = latestClass.filter(ClassSnapshot::isOpen);
        lifecycle.closeOpenClasses(id);
        openClass.ifPresent(cl -> lifecycle.terminateTutor(id, cl.tutorId()));
        lifecycle.rejectPendingApplications(id);

        // Bước 5: đơn thành CANCELLED, lưu lý do (cancel_reason) và người xử lý.
        jdbcTemplate.update(
                "UPDATE class_requests SET status = 'CANCELLED', cancel_reason = ?, handled_by = ?, updated_at = NOW() WHERE id = ?",
                reason, currentUserId, id);

        // Bước 6: ghi nhật ký CANCEL_CLASS_REQUEST; rồi báo gia sư và học sinh của lớp vừa bị đóng (nếu có lớp).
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

    /** Nhân viên hỗ trợ xem được mọi đơn (đơn người khác chỉ xem); thao tác bị chặn ở {@code requireOwnsRequest}. */
    private ClassRequestDetailResponse loadVisibleDetail(Long id) {
        ClassRequestDetailResponse detail = loadDetail(id);
        return detail;
    }

    private Map<String, Object> lockRequest(Long id) { 
        // lockRequest(id) làm ba việc trong một câu lệnh: kiểm đơn có tồn tại, đọc dữ liệu hiện tại, và khóa trạng thái đơn
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT id, parent_id, class_requirement, teaching_mode,
                       price_per_session, fee_percentage, status,
                       student_grade, contact_name, contact_phone
                FROM class_requests
                WHERE id = ?
                FOR UPDATE
                """,
                id);
        if (rows.isEmpty()) { // kiểm tra xem đơn có tồn tại ko
            throw new AppException(ErrorCode.CLASS_REQUEST_NOT_FOUND);
        }
        return rows.get(0);
    }

    private static boolean touchesLockedField(UpdateClassRequest request) {
        return notBlank(request.getParentName())
                || notBlank(request.getParentEmail())
                || notBlank(request.getParentAddress())
                || notBlank(request.getGrade())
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
        Long studentId = lifecycle.findLatestClass(requestId).map(ClassSnapshot::studentId).orElse(null);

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

        String grade = trimToNull(request.getGrade());
        String goal = trimToNull(request.getLearningGoal());

        if (studentId == null) {
            // purpose đã được cập nhật ở câu UPDATE chính phía trên; ở đây chỉ còn cần lưu khối lớp tạm.
            jdbcTemplate.update(
                    "UPDATE class_requests SET student_grade = COALESCE(?, student_grade) WHERE id = ?",
                    grade, requestId);
            return;
        }

        jdbcTemplate.update(
                """
                UPDATE students SET
                    grade         = COALESCE(?, grade),
                    learning_goal = COALESCE(?, learning_goal),
                    updated_at    = NOW()
                WHERE id = ?
                """,
                grade, goal, studentId);
    }

    /** Kết quả tìm/tạo học sinh: {@code created} = true khi vừa tạo tài khoản mới. */
    /**
     * Mật khẩu mặc định của học sinh, chỉ khi học sinh chưa đổi mật khẩu.
     * Cho Nhân viên hỗ trợ xem lại khi lỡ đóng popup lúc tạo tài khoản.
     */
    private String findUnchangedDefaultPassword(Long requestId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT u.must_change_password, u.password_hash
                FROM classes c
                JOIN contracts ctr ON ctr.id = c.contract_id
                JOIN chat_rooms room ON room.id = ctr.room_id
                JOIN class_applications ca ON ca.id = room.class_application_id
                JOIN users u ON u.id = c.student_id
                WHERE ca.class_request_id = ?
                ORDER BY c.id DESC LIMIT 1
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

    /**
     * Id của người đang đăng nhập. Spring Security đã giải mã JWT và đặt username vào SecurityContext;
     * hàm này tra username đó trong bảng users để lấy id. Chưa đăng nhập hoặc không thấy thì trả null.
     */
    private Long getCurrentUserId() {
        var context = SecurityContextHolder.getContext();
        if (context == null || context.getAuthentication() == null) {
            return null;
        }
        return userRepository.findByUsername(context.getAuthentication().getName())
                .map(User::getId)
                .orElse(null);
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

    /**
     * Thông báo cho phụ huynh nếu hồ sơ đã có tài khoản. Thêm một dòng vào bảng notifications cho phụ huynh, kèm liên kết tới đơn (link_entity_*).
     * Dùng INSERT ... SELECT từ bảng parents: phụ huynh chưa có tài khoản (user_id null) thì không chèn gì, không báo lỗi.
     */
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

    /** true khi giá trị khác null và không rỗng / không toàn khoảng trắng. Nhận Object vì giá trị lấy từ Map của JdbcTemplate. */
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
