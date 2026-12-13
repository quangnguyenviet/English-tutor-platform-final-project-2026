package com.mycompany.englishtutor.module.messaging.service;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.PiiViolationItem;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ContractItem;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ContractRequest;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ScheduleSlot;
import com.mycompany.englishtutor.module.messaging.config.MessagingProperties;
import com.mycompany.englishtutor.module.messaging.pii.PiiDetector;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Access;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Viewer;
import com.mycompany.englishtutor.module.messaging.service.TrialSessionPlanner.TrialSession;
import com.mycompany.englishtutor.module.messaging.service.TrialSessionPlanner.WeeklySlot;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

/** Gia sư tạo/rút đề xuất, phụ huynh từ chối. Đồng ý đề xuất nằm ở {@link ContractAcceptService}. */
@Service
@RequiredArgsConstructor
public class ContractService {

    private final JdbcTemplate jdbcTemplate;
    private final MessagingActor actor;
    private final ChatRoomService rooms;
    private final ChatMessageService messages;
    private final RocketChatAccountService accounts;
    private final RocketChatClient client;
    private final FeePolicyService feePolicies;
    private final ContractPolicyService contractPolicy;
    private final ContractReader reader;
    private final ChatOutboxService outbox;
    private final PiiDetector piiDetector;
    private final AuditLogService auditLogService;
    private final MessagingProperties properties;
    private final ContractConflictChecker conflicts;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public List<ContractItem> listByRoom(Long roomId) {
        Access access = rooms.requireAccess(roomId, true);
        return reader.findByRoom(roomId, access.viewer());
    }

    /** Toàn bộ hợp đồng của phụ huynh đang đăng nhập, không phân biệt phòng chat. */
    @Transactional(readOnly = true)
    public List<ContractItem> listMine() {
        return reader.findByParent(actor.requireParent().parentId());
    }

    /** Phụ huynh xem tài khoản đăng nhập của con tạo từ đề xuất đã đồng ý. */
    @Transactional(readOnly = true)
    public com.mycompany.englishtutor.module.messaging.api.ChatDtos.StudentAccountInfo studentAccount(Long contractId) {
        com.mycompany.englishtutor.module.messaging.service.MessagingActor.ParentRef parent = actor.requireParent();
        var rows = jdbcTemplate.queryForList(
                """
                SELECT u.full_name, u.username, u.must_change_password, u.password_hash
                FROM contracts p
                JOIN chat_rooms r ON r.id = p.room_id
                JOIN classes c ON c.contract_id = p.id
                JOIN users u ON u.id = c.student_id
                WHERE p.id = ? AND r.parent_id = ? AND p.status = 'ACCEPTED'
                """,
                contractId, parent.parentId());
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.CONTRACT_NOT_FOUND);
        }
        var row = rows.get(0);
        boolean mustChange = Boolean.TRUE.equals(row.get("must_change_password"));
        return new com.mycompany.englishtutor.module.messaging.api.ChatDtos.StudentAccountInfo(
                (String) row.get("full_name"), (String) row.get("username"),
                mustChange ? defaultPasswordOf((String) row.get("password_hash")) : null,
                !mustChange);
    }

    /** Học sinh tạo trước khi đổi mật khẩu mặc định vẫn đang dùng mật khẩu cũ. */
    private static String defaultPasswordOf(String hash) {
        var legacy = com.mycompany.englishtutor.module.matching.service.StudentAccountService.LEGACY_STUDENT_PASSWORD;
        return hash != null && hash.startsWith("$2") && org.springframework.security.crypto.bcrypt.BCrypt.checkpw(legacy, hash)
                ? legacy
                : com.mycompany.englishtutor.module.matching.service.StudentAccountService.DEFAULT_STUDENT_PASSWORD;
    }

    @Transactional
    public ContractItem create(Long roomId, ContractRequest request, HttpServletRequest http) {
        Long tutorId = actor.requireTutorId();
        Access access = rooms.requireAccess(roomId, false);
        if (access.viewer() != Viewer.TUTOR) {
            throw new AppException(ErrorCode.CHAT_TUTOR_ONLY);
        }
        if (!access.room().writable()) {
            throw new AppException(ErrorCode.CHAT_ROOM_CLOSED);
        }
        if (!messages.hasTwoWayConversation(access)) {
            throw new AppException(ErrorCode.CONTRACT_NEEDS_CONVERSATION);
        }

        Parsed parsed = validate(request, access.room().parentId());
        requireNoCurrentClass(tutorId, access.room().parentId(), request);
        String learningAddress = "AT_HOME".equals(request.classMode())
                ? (access.room().classRequestId() != null
                        ? postingAddress(access.room().classRequestId())
                        : trim(request.learningAddress()))
                : null;
        scanForContactInfo(request);
        TrialSession trial = parsed.trial();
        ContractConflictChecker.Slot slot = new ContractConflictChecker.Slot(parsed.slots(), trial.date(),
                trial.start(), trial.end());
        if (conflicts.tutorBusy(tutorId, slot)) {
            throw new AppException(ErrorCode.CONTRACT_TUTOR_BUSY,
                    "Khung giờ học hoặc dạy thử trùng lịch hiện có của bạn, vui lòng chọn khung giờ khác");
        }
        if (request.studentId() != null && conflicts.studentBusy(request.studentId(), slot)) {
            throw new AppException(ErrorCode.CONTRACT_STUDENT_BUSY,
                    "Khung giờ học hoặc dạy thử trùng lịch học hiện có của học sinh, vui lòng chọn khung giờ khác");
        }
        BigDecimal fee = feePolicies.currentPercentage(request.classType());
        ContractPolicyService.PolicyVersion policy = contractPolicy.current();

        jdbcTemplate.queryForObject("SELECT id FROM chat_rooms WHERE id = ? FOR UPDATE", Long.class, roomId);
        Integer version = jdbcTemplate.queryForObject(
                "SELECT COALESCE(MAX(version), 0) + 1 FROM contracts WHERE room_id = ?", Integer.class, roomId);
        Long contractId;
        try {
            contractId = jdbcTemplate.queryForObject(
                    """
                    INSERT INTO contracts (
                        room_id, tutor_id, version, student_id, student_name, student_grade,
                        student_learning_goal, class_type, fee_percentage, price_per_session, start_date,
                        trial_date, trial_time_from, trial_time_to, class_mode, learning_address, note, expires_at,
                        created_by, tutor_confirmed_at, policy_version, policy_snapshot
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                              NOW() + (? || ' days')::interval, 'TUTOR', NOW(), ?, ?::jsonb) RETURNING id
                    """,
                    Long.class, roomId, tutorId, version, request.studentId(),
                    request.studentId() == null ? trim(request.studentName()) : null,
                    request.studentId() == null ? trim(request.studentGrade()) : null,
                    request.studentId() == null ? trim(request.studentLearningGoal()) : null,
                    request.classType(), fee, request.pricePerSession(), parsed.startDate(),
                    trial.date(), trial.start(), trial.end(),
                    request.classMode(), learningAddress, trim(request.note()), String.valueOf(properties.getContractExpireDays()),
                    policy.version(), policySnapshotJson(policy, request.classMode(), fee));
        } catch (DuplicateKeyException e) {
            throw new AppException(ErrorCode.CONTRACT_DUPLICATE_PENDING);
        }

        for (WeeklySlot weekly : parsed.slots()) {
            jdbcTemplate.update(
                    "INSERT INTO contract_schedule_slots (contract_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)",
                    contractId, weekly.dayOfWeek(), weekly.start(), weekly.end());
        }

        String cardText = cardText(version, request, parsed);
        String messageId = accounts.withUserAuth(
                tutorId, auth -> client.sendMessage(auth, access.room().rocketRoomId(), cardText));
        jdbcTemplate.update("UPDATE contracts SET rocket_message_id = ? WHERE id = ?", messageId, contractId);
        jdbcTemplate.update("UPDATE chat_rooms SET last_message_at = NOW(), updated_at = NOW() WHERE id = ?", roomId);

        auditLogService.log(tutorId, "CREATE_CONTRACT", "CONTRACT", contractId,
                Map.of("roomId", roomId, "version", version, "classType", request.classType()), http);
        outbox.notifyUser(access.room().parentUserId(), "Đề xuất lớp học mới",
                "Gia sư vừa gửi đề xuất lớp học #" + version + ". Vui lòng xem và phản hồi.", "CHAT_ROOM", roomId);
        outbox.publishAfterCommit(access.room().participantUserIds(), "contract", Map.of("roomId", roomId, "contractId", contractId));
        return reader.findById(contractId, access.viewer()).orElseThrow();
    }

    /**
     * Nhân viên hỗ trợ tạo hợp đồng cho một lượt ứng tuyển (chọn gia sư cho lớp cần gia sư). Khác {@link #create}: không
     * cần hội thoại hai chiều trước, và hợp đồng cần cả gia sư ({@link ContractAcceptService#tutorConfirm}) và
     * phụ huynh ({@link ContractAcceptService#accept}) cùng xác nhận mới tạo lớp dạy thử.
     */
    @Transactional
    public ContractItem createByStaff(Long applicationId, ContractRequest request, HttpServletRequest http) {
        Long staffId = actor.currentUserId();
        List<Map<String, Object>> apps = jdbcTemplate.queryForList(
                """
                SELECT ca.tutor_id, ca.status AS app_status, cr.status AS request_status
                FROM class_applications ca JOIN class_requests cr ON cr.id = ca.class_request_id
                WHERE ca.id = ? FOR UPDATE OF cr
                """,
                applicationId);
        if (apps.isEmpty()) {
            throw new AppException(ErrorCode.CHAT_APPLICATION_NOT_AVAILABLE);
        }
        Map<String, Object> app = apps.get(0);
        if (!List.of("OPEN", "REMATCH").contains((String) app.get("request_status"))
                || !"APPLIED".equals(app.get("app_status"))) {
            throw new AppException(ErrorCode.CHAT_APPLICATION_NOT_AVAILABLE);
        }
        Long tutorId = ((Number) app.get("tutor_id")).longValue();

        Long roomId = rooms.ensureApplicationRoomForStaff(applicationId, staffId);
        Access access = rooms.requireAccess(roomId, true);

        Parsed parsed = validate(request, access.room().parentId());
        requireNoCurrentClass(tutorId, access.room().parentId(), request);
        String learningAddress = "AT_HOME".equals(request.classMode())
                ? postingAddress(access.room().classRequestId())
                : null;
        scanForContactInfo(request);
        TrialSession trial = parsed.trial();
        ContractConflictChecker.Slot slot = new ContractConflictChecker.Slot(parsed.slots(), trial.date(),
                trial.start(), trial.end());
        if (conflicts.tutorBusy(tutorId, slot)) {
            throw new AppException(ErrorCode.CONTRACT_TUTOR_BUSY,
                    "Khung giờ học hoặc dạy thử trùng lịch hiện có của gia sư, vui lòng chọn khung giờ khác");
        }
        if (request.studentId() != null && conflicts.studentBusy(request.studentId(), slot)) {
            throw new AppException(ErrorCode.CONTRACT_STUDENT_BUSY,
                    "Khung giờ học hoặc dạy thử trùng lịch học hiện có của học sinh, vui lòng chọn khung giờ khác");
        }
        BigDecimal fee = feePolicies.currentPercentage(request.classType());
        ContractPolicyService.PolicyVersion policy = contractPolicy.current();

        jdbcTemplate.queryForObject("SELECT id FROM chat_rooms WHERE id = ? FOR UPDATE", Long.class, roomId);
        Integer version = jdbcTemplate.queryForObject(
                "SELECT COALESCE(MAX(version), 0) + 1 FROM contracts WHERE room_id = ?", Integer.class, roomId);
        Long contractId;
        try {
            contractId = jdbcTemplate.queryForObject(
                    """
                    INSERT INTO contracts (
                        room_id, tutor_id, version, student_id, student_name, student_grade,
                        student_learning_goal, class_type, fee_percentage, price_per_session, start_date,
                        trial_date, trial_time_from, trial_time_to, class_mode, learning_address, note, expires_at,
                        created_by, staff_id, policy_version, policy_snapshot
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
                              NOW() + (? || ' days')::interval, 'STAFF', ?, ?, ?::jsonb) RETURNING id
                    """,
                    Long.class, roomId, tutorId, version, request.studentId(),
                    request.studentId() == null ? trim(request.studentName()) : null,
                    request.studentId() == null ? trim(request.studentGrade()) : null,
                    request.studentId() == null ? trim(request.studentLearningGoal()) : null,
                    request.classType(), fee, request.pricePerSession(), parsed.startDate(),
                    trial.date(), trial.start(), trial.end(),
                    request.classMode(), learningAddress, trim(request.note()),
                    String.valueOf(properties.getContractExpireDays()), staffId, policy.version(),
                    policySnapshotJson(policy, request.classMode(), fee));
        } catch (DuplicateKeyException e) {
            throw new AppException(ErrorCode.CONTRACT_DUPLICATE_PENDING);
        }

        for (WeeklySlot weekly : parsed.slots()) {
            jdbcTemplate.update(
                    "INSERT INTO contract_schedule_slots (contract_id, day_of_week, start_time, end_time) VALUES (?, ?, ?, ?)",
                    contractId, weekly.dayOfWeek(), weekly.start(), weekly.end());
        }

        String cardText = cardText(version, request, parsed);
        Map<String, Object> cardFields = Map.of("fromStaff", true, "audience", MessageAudience.ALL);
        String messageId = accounts.withUserAuth(
                staffId, auth -> client.sendMessage(auth, access.room().rocketRoomId(), cardText, cardFields));
        jdbcTemplate.update("UPDATE contracts SET rocket_message_id = ? WHERE id = ?", messageId, contractId);
        jdbcTemplate.update("UPDATE chat_rooms SET last_message_at = NOW(), updated_at = NOW() WHERE id = ?", roomId);

        auditLogService.log(staffId, "STAFF_CREATE_CONTRACT", "CONTRACT", contractId,
                Map.of("roomId", roomId, "version", version, "classType", request.classType(), "tutorId", tutorId), http);
        outbox.notifyUser(access.room().parentUserId(), "Hợp đồng lớp học mới",
                "Trung tâm vừa tạo hợp đồng lớp học #" + version + ". Vui lòng xem và ký.", "CHAT_ROOM", roomId);
        outbox.notifyUser(tutorId, "Hợp đồng lớp học mới",
                "Trung tâm vừa tạo hợp đồng lớp học #" + version + " cho bạn. Vui lòng xem và xác nhận.",
                "CHAT_ROOM", roomId);
        outbox.publishAfterCommit(access.room().participantUserIds(), "contract", Map.of("roomId", roomId, "contractId", contractId));
        return reader.findById(contractId, access.viewer()).orElseThrow();
    }

    @Transactional
    public ContractItem reject(Long contractId, String reason, HttpServletRequest http) {
        Locked locked = lockPending(contractId);
        Access access = rooms.requireAccess(locked.roomId(), false);
        if (access.viewer() != Viewer.PARENT) {
            throw new AppException(ErrorCode.CHAT_PARENT_ONLY);
        }
        jdbcTemplate.update(
                "UPDATE contracts SET status = 'REJECTED', rejection_reason = ?, decided_at = NOW() WHERE id = ?",
                trim(reason), contractId);
        outbox.enqueueSystemMessage(locked.roomId(), "CONTRACT_REJECTED",
                "Phụ huynh đã từ chối đề xuất #" + locked.version() + (trim(reason) == null ? "." : ": " + trim(reason)));
        outbox.notifyUser(access.room().tutorId(), "Đề xuất bị từ chối",
                "Phụ huynh đã từ chối đề xuất #" + locked.version() + ". Bạn có thể trao đổi thêm và gửi đề xuất mới.",
                "CHAT_ROOM", locked.roomId());
        if (locked.staffId() != null) {
            outbox.notifyUser(locked.staffId(), "Hợp đồng bị từ chối",
                    "Phụ huynh đã từ chối hợp đồng #" + locked.version() + " do bạn tạo.", "CHAT_ROOM", locked.roomId());
        }
        auditLogService.log(access.userId(), "REJECT_CONTRACT", "CONTRACT", contractId, null, http);
        outbox.publishAfterCommit(access.room().participantUserIds(), "contract", Map.of("roomId", locked.roomId(), "contractId", contractId));
        return reader.findById(contractId, access.viewer()).orElseThrow();
    }

    @Transactional
    public ContractItem withdraw(Long contractId, String reason, HttpServletRequest http) {
        String clean = trim(reason);
        if (clean == null || clean.length() < 5) {
            throw new AppException(ErrorCode.CONTRACT_WITHDRAW_REASON_REQUIRED);
        }
        Locked locked = lockPending(contractId);
        Access access = rooms.requireAccess(locked.roomId(), false);
        if (access.viewer() != Viewer.TUTOR) {
            throw new AppException(ErrorCode.CHAT_TUTOR_ONLY);
        }
        if (!"TUTOR".equals(locked.createdBy())) {
            throw new AppException(ErrorCode.CONTRACT_NOT_TUTOR_AUTHORED);
        }
        jdbcTemplate.update(
                "UPDATE contracts SET status = 'CANCELLED', rejection_reason = ?, decided_at = NOW() WHERE id = ?",
                clean, contractId);
        outbox.enqueueSystemMessage(locked.roomId(), "CONTRACT_WITHDRAWN",
                "Gia sư đã rút đề xuất #" + locked.version() + ": " + clean);
        auditLogService.log(access.userId(), "WITHDRAW_CONTRACT", "CONTRACT", contractId, null, http);
        outbox.publishAfterCommit(access.room().participantUserIds(), "contract", Map.of("roomId", locked.roomId(), "contractId", contractId));
        return reader.findById(contractId, access.viewer()).orElseThrow();
    }

    /** Gia sư từ chối hợp đồng do nhân viên hỗ trợ tạo (không "rút" được vì không phải người tạo). */
    @Transactional
    public ContractItem tutorDecline(Long contractId, String reason, HttpServletRequest http) {
        Locked locked = lockPending(contractId);
        Access access = rooms.requireAccess(locked.roomId(), false);
        if (access.viewer() != Viewer.TUTOR) {
            throw new AppException(ErrorCode.CHAT_TUTOR_ONLY);
        }
        if (!"STAFF".equals(locked.createdBy())) {
            throw new AppException(ErrorCode.CONTRACT_NOT_STAFF_AUTHORED);
        }
        String clean = trim(reason);
        jdbcTemplate.update(
                "UPDATE contracts SET status = 'REJECTED', rejection_reason = ?, decided_at = NOW() WHERE id = ?",
                clean, contractId);
        outbox.enqueueSystemMessage(locked.roomId(), "CONTRACT_REJECTED",
                "Gia sư đã từ chối hợp đồng #" + locked.version() + (clean == null ? "." : ": " + clean));
        outbox.notifyUser(access.room().parentUserId(), "Hợp đồng bị từ chối",
                "Gia sư đã từ chối hợp đồng #" + locked.version() + ". Trung tâm sẽ liên hệ lại với bạn.",
                "CHAT_ROOM", locked.roomId());
        if (locked.staffId() != null) {
            outbox.notifyUser(locked.staffId(), "Hợp đồng bị từ chối",
                    "Gia sư đã từ chối hợp đồng #" + locked.version() + " do bạn tạo.", "CHAT_ROOM", locked.roomId());
        }
        auditLogService.log(access.userId(), "DECLINE_CONTRACT", "CONTRACT", contractId, null, http);
        outbox.publishAfterCommit(access.room().participantUserIds(), "contract", Map.of("roomId", locked.roomId(), "contractId", contractId));
        return reader.findById(contractId, access.viewer()).orElseThrow();
    }

    // ------------------------------------------------------------ nội bộ

    record Locked(Long roomId, int version, String createdBy, Long staffId) {}

    private Locked lockPending(Long contractId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT room_id, version, status, created_by, staff_id, expires_at < NOW() AS expired FROM contracts WHERE id = ? FOR UPDATE",
                contractId);
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.CONTRACT_NOT_FOUND);
        }
        Map<String, Object> row = rows.get(0);
        if (!"PENDING".equals(row.get("status")) || Boolean.TRUE.equals(row.get("expired"))) {
            throw new AppException(ErrorCode.CONTRACT_NOT_PENDING);
        }
        return new Locked(((Number) row.get("room_id")).longValue(), ((Number) row.get("version")).intValue(),
                (String) row.get("created_by"), row.get("staff_id") == null ? null : ((Number) row.get("staff_id")).longValue());
    }

    /** {@code slots} đã sắp theo thứ trong tuần. */
    record Parsed(List<WeeklySlot> slots, LocalDate startDate, TrialSession trial) {}

    /**
     * Học sinh đang học thử hoặc đang học với gia sư này thì không đề xuất thêm lớp. Học sinh nhập tên được đối chiếu
     * theo họ tên trong cùng phụ huynh, giống cách nhận lại hồ sơ khi đồng ý đề xuất.
     */
    private void requireNoCurrentClass(Long tutorId, Long parentId, ContractRequest r) {
        Integer current = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*) FROM classes c
                JOIN students s ON s.id = c.student_id
                JOIN users u ON u.id = s.id
                WHERE c.tutor_id = ? AND s.parent_id = ? AND c.status IN ('TRIAL', 'ACTIVE')
                  AND (s.id = ?::bigint OR LOWER(u.full_name) = LOWER(?::text))
                """,
                Integer.class, tutorId, parentId, r.studentId(), r.studentId() == null ? trim(r.studentName()) : null);
        if (current != null && current > 0) {
            throw new AppException(ErrorCode.CONTRACT_STUDENT_ALREADY_WITH_TUTOR);
        }
    }

    private Parsed validate(ContractRequest r, Long parentId) {
        if (!List.of("SHORT_TERM", "REGULAR").contains(r.classType())
                || !List.of("AT_HOME", "ONLINE").contains(r.classMode())) {
            throw new AppException(ErrorCode.CONTRACT_INVALID_SCHEDULE, "Loại lớp hoặc hình thức dạy không hợp lệ");
        }
        if (r.pricePerSession().compareTo(BigDecimal.valueOf(10_000)) < 0) {
            throw new AppException(ErrorCode.CONTRACT_INVALID_SCHEDULE, "Học phí mỗi buổi tối thiểu 10.000 VNĐ");
        }
        if (r.studentId() != null) {
            Integer owns = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM students WHERE id = ? AND parent_id = ?", Integer.class, r.studentId(), parentId);
            if (owns == null || owns == 0) {
                throw new AppException(ErrorCode.CONTRACT_STUDENT_NOT_OF_PARENT);
            }
        } else if (trim(r.studentName()) == null || trim(r.studentName()).length() < 2) {
            throw new AppException(ErrorCode.CONTRACT_STUDENT_REQUIRED);
        }
        List<WeeklySlot> slots = parseSlots(r.scheduleSlots());
        LocalDate startDate = parseStartDate(r.startDate());
        return new Parsed(slots, startDate, TrialSessionPlanner.firstSession(slots, startDate));
    }

    /** Mỗi thứ đúng một khung giờ; kết quả sắp theo thứ trong tuần. */
    private static List<WeeklySlot> parseSlots(List<ScheduleSlot> requested) {
        TreeMap<Integer, WeeklySlot> byDay = new TreeMap<>();
        for (ScheduleSlot slot : requested) {
            int day = slot.dayOfWeek();
            if (day < 1 || day > 7) {
                throw invalidSchedule("Thứ trong tuần không hợp lệ");
            }
            LocalTime from;
            LocalTime to;
            try {
                from = LocalTime.parse(slot.startTime());
                to = LocalTime.parse(slot.endTime());
            } catch (DateTimeParseException e) {
                throw invalidSchedule("Định dạng giờ không hợp lệ");
            }
            if (!from.isBefore(to)) {
                throw invalidSchedule(dayLabel(day) + ": giờ kết thúc phải sau giờ bắt đầu");
            }
            if (byDay.put(day, new WeeklySlot(day, from, to)) != null) {
                throw invalidSchedule(dayLabel(day) + " bị chọn nhiều lần");
            }
        }
        if (byDay.isEmpty()) {
            throw invalidSchedule("Vui lòng chọn thứ trong tuần");
        }
        return List.copyOf(byDay.values());
    }

    private static LocalDate parseStartDate(String value) {
        LocalDate startDate;
        try {
            startDate = LocalDate.parse(value);
        } catch (DateTimeParseException e) {
            throw invalidSchedule("Ngày bắt đầu học không hợp lệ");
        }
        if (startDate.isBefore(TrialSessionPlanner.today())) {
            throw invalidSchedule("Ngày bắt đầu học không được ở trong quá khứ");
        }
        return startDate;
    }

    private static AppException invalidSchedule(String message) {
        return new AppException(ErrorCode.CONTRACT_INVALID_SCHEDULE, message);
    }

    private static String dayLabel(int day) {
        return day == 7 ? "CN" : "T" + (day + 1);
    }

    /** Các trường văn bản tự do của đề xuất cũng không được chứa thông tin liên hệ. */
    private void scanForContactInfo(ContractRequest r) {
        for (String field : new String[] {r.note(), r.studentName(), r.studentLearningGoal(), r.learningAddress()}) {
            PiiDetector.Detection detection = piiDetector.detect(field);
            if (detection.blocked()) {
                throw new PiiBlockedException(detection.violations().stream()
                        .map(v -> new PiiViolationItem(v.type().name(), v.start(), v.end()))
                        .toList());
            }
        }
    }

    private String cardText(int version, ContractRequest r, Parsed p) {
        String student = r.studentId() == null
                ? trim(r.studentName())
                : jdbcTemplate.queryForObject("SELECT full_name FROM users WHERE id = ?", String.class, r.studentId());
        String type = "SHORT_TERM".equals(r.classType()) ? "Lớp ngắn hạn (dưới 3 tháng)" : "Lớp thông thường (trên 3 tháng)";
        String schedule = p.slots().stream()
                .map(s -> dayLabel(s.dayOfWeek()) + " (" + s.start() + "–" + s.end() + ")")
                .collect(Collectors.joining(", "));
        DateTimeFormatter dateFormat = DateTimeFormatter.ofPattern("dd/MM/yyyy");
        String price = NumberFormat.getInstance(Locale.of("vi", "VN")).format(r.pricePerSession());
        return "Đề xuất lớp học #" + version + " cho học sinh " + student + " — " + type + ", " + price
                + " đ/buổi, học " + schedule + ", bắt đầu từ " + p.startDate().format(dateFormat)
                + ". Buổi học thử dự kiến: " + p.trial().date().format(dateFormat) + ".";
    }

    /**
     * Địa chỉ học tại nhà lấy theo tin đăng mà gia sư đã ứng tuyển, không liên quan địa chỉ trong hồ sơ phụ huynh.
     * Phòng nhắn trực tiếp (hoặc tin không ghi địa chỉ) thì để trống, không chặn tạo đề xuất.
     */
    private String postingAddress(Long classRequestId) {
        if (classRequestId == null) {
            return null;
        }
        return jdbcTemplate
                .queryForList(
                        """
                        SELECT NULLIF(CONCAT_WS(', ', NULLIF(address, ''), NULLIF(ward, ''), NULLIF(province, '')), '')
                        FROM class_requests WHERE id = ?
                        """,
                        String.class, classRequestId)
                .stream()
                .filter(java.util.Objects::nonNull)
                .findFirst()
                .map(value -> value.length() <= 500 ? value : value.substring(0, 500))
                .orElse(null);
    }


    private static String trim(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }

    private String policySnapshotJson(ContractPolicyService.PolicyVersion policy, String classMode, BigDecimal fee) {
        try {
            return objectMapper.writeValueAsString(contractPolicy.render(policy.content(), classMode, fee));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }
}
