package com.mycompany.englishtutor.module.payment.service;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.shared.validation.ThousandVndValidator;
import com.mycompany.englishtutor.module.matching.service.StaffClassRequestService;
import com.mycompany.englishtutor.module.payment.api.response.TuitionResponse;
import com.mycompany.englishtutor.module.payment.domain.Payment;
import com.mycompany.englishtutor.module.payment.domain.enums.PayerType;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentStatus;
import com.mycompany.englishtutor.module.payment.repository.PaymentRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;
import com.mycompany.englishtutor.shared.util.TrialContactLock;

import lombok.RequiredArgsConstructor;

/** Học phí tháng đầu phụ huynh đóng cho trung tâm (chỉ lớp Online). */
@Service
@RequiredArgsConstructor
public class ParentTuitionService {
    private static final BigDecimal WEEKS_PER_MONTH = BigDecimal.valueOf(4);
    private static final SecureRandom RANDOM = new SecureRandom();

    private static final String SELECT = """
            SELECT p.id, p.class_id, p.amount, p.status, p.paid_at, p.public_token,
                   c.class_name, c.price_per_session, c.contract_id, su.full_name AS student_name,
                   (SELECT COUNT(*) FROM contract_schedule_slots s WHERE s.contract_id = c.contract_id) AS sessions_per_week,
                   tu.full_name AS tutor_name, pm.version AS contract_version, pm.decided_at AS contract_decided_at
            FROM payments p
            JOIN classes c ON c.id = p.class_id
            JOIN students s ON s.id = c.student_id
            JOIN users su ON su.id = s.id
            JOIN users tu ON tu.id = c.tutor_id
            LEFT JOIN contracts pm ON pm.id = c.contract_id
            JOIN parents pa ON pa.id = s.parent_id
            WHERE p.payer_type = 'PARENT'
            """;

    private final PaymentRepository paymentRepository;
    private final JdbcTemplate jdbcTemplate;
    private final StaffClassRequestService classRequestService;

    /** Học phí tháng đầu = học phí mỗi buổi × số buổi mỗi tuần × 4 tuần. */
    static BigDecimal firstMonthAmount(BigDecimal pricePerSession, int sessionsPerWeek) {
        return pricePerSession.multiply(BigDecimal.valueOf(sessionsPerWeek)).multiply(WEEKS_PER_MONTH);
    }

    /**
     * Nhân viên hỗ trợ xác nhận dạy thử đạt: tạo khoản học phí (lớp Online không tạo phí nào trước đó),
     * chốt số tiền, tạo link và báo phụ huynh. Lớp chỉ mở chính thức sau khi phụ huynh đóng đủ
     * ({@link #openClassAfterPaid}). Gọi lại không đổi số tiền đã có giao dịch.
     */
    @Transactional
    public TuitionResponse request(Long classId, BigDecimal pricePerSession) {
        // Giá nhân viên nhập tay phải tròn nghìn; giá đã lưu từ trước không bị chặn lại.
        if (pricePerSession != null && !ThousandVndValidator.isThousand(pricePerSession))
            throw new AppException(ErrorCode.PRICE_NOT_THOUSAND);
        Map<String, Object> cl = jdbcTemplate.queryForList(
                        """
                        SELECT c.status, c.teaching_mode, c.price_per_session,
                               COALESCE(ctr.fee_percentage, cr.fee_percentage) AS fee_percentage,
                               COALESCE(NULLIF((SELECT COUNT(*) FROM contract_schedule_slots s
                                   WHERE s.contract_id = c.contract_id), 0), cr.sessions_per_week) AS sessions_per_week
                        FROM classes c
                        LEFT JOIN contracts ctr ON ctr.id = c.contract_id
                        LEFT JOIN chat_rooms room ON room.id = ctr.room_id
                        LEFT JOIN class_applications ca ON ca.id = room.class_application_id
                        LEFT JOIN class_requests cr ON cr.id = ca.class_request_id
                        WHERE c.id = ? FOR UPDATE OF c
                        """, classId)
                .stream().findFirst().orElseThrow(() -> new AppException(ErrorCode.CLASS_NOT_FOUND));
        if (!"TRIAL".equals(cl.get("status"))) throw new AppException(ErrorCode.CLASS_NOT_TRIAL);
        if (!"ONLINE".equals(cl.get("teaching_mode"))) throw new AppException(ErrorCode.PARENT_TUITION_NOT_APPLICABLE);

        Optional<Payment> existing = activeTuition(classId);
        if (existing.isPresent() && existing.get().getStatus() == PaymentStatus.PAID)
            return findByPaymentId(existing.get().getId());

        // Nhân viên hỗ trợ chỉ duyệt thu tiền sau khi gia sư báo buổi dạy thử thành công.
        List<String> outcome = jdbcTemplate.queryForList(
                "SELECT tr.outcome FROM trial_reports tr WHERE tr.class_id = ? AND" + TrialContactLock.notRejected("tr")
                        + "ORDER BY tr.created_at DESC, tr.id DESC LIMIT 1",
                String.class, classId);
        if (outcome.isEmpty() || !"SUCCESS".equals(outcome.get(0)))
            throw new AppException(ErrorCode.TRIAL_SUCCESS_REPORT_REQUIRED);

        // Số buổi/tuần lấy từ lịch hợp đồng (contract_schedule_slots) — nguồn duy nhất, không cho sửa tay.
        Integer sessions = cl.get("sessions_per_week") == null ? null : ((Number) cl.get("sessions_per_week")).intValue();
        BigDecimal price = pricePerSession != null ? pricePerSession : (BigDecimal) cl.get("price_per_session");
        if (sessions == null || sessions <= 0 || price == null || price.signum() <= 0)
            throw new AppException(ErrorCode.CLASS_FEE_INCOMPLETE);

        jdbcTemplate.update(
                "UPDATE classes SET price_per_session = ?, updated_at = NOW() WHERE id = ?",
                price, classId);
        Payment payment = existing.orElseGet(() -> Payment.builder().classId(classId).payerType(PayerType.PARENT)
                .feePercentage((BigDecimal) cl.get("fee_percentage")).build());
        payment.setAmount(firstMonthAmount(price, sessions));
        payment.setStatus(PaymentStatus.UNPAID);
        if (payment.getPublicToken() == null) payment.setPublicToken(newToken());
        paymentRepository.saveAndFlush(payment);
        notifyParent(payment.getId(), "Đóng học phí tháng đầu",
                "Buổi dạy thử đã đạt. Vui lòng đóng học phí tháng đầu để lớp bắt đầu chính thức.");
        return findByPaymentId(payment.getId());
    }

    /** Phụ huynh vừa đóng đủ học phí tháng đầu: lớp đang dạy thử chuyển sang chính thức. */
    @Transactional
    public void openClassAfterPaid(Long paymentId) {
        List<Long> classIds = jdbcTemplate.queryForList(
                """
                SELECT c.id FROM payments p JOIN classes c ON c.id = p.class_id
                WHERE p.id = ? AND p.payer_type = 'PARENT' AND c.status = 'TRIAL'
                """, Long.class, paymentId);
        for (Long classId : classIds) classRequestService.tutorActivateTrial(classId, null);
    }

    /** Rỗng khi lớp không thu học phí phụ huynh (lớp Tại nhà). */
    @Transactional(readOnly = true)
    public Optional<TuitionResponse> findByClass(Long classId) {
        Optional<TuitionResponse> existing = jdbcTemplate
                .query(SELECT + " AND p.class_id = ? AND p.status <> 'CANCELLED' ORDER BY p.id DESC LIMIT 1",
                        (rs, i) -> map(rs), classId)
                .stream().findFirst();
        return existing.isPresent() ? existing : pendingTuitionPlaceholder(classId);
    }

    /**
     * Lớp Online đang TRIAL chưa từng được nhân viên hỗ trợ duyệt nên chưa có khoản phí nào ({@link #request}
     * mới tạo) — trả placeholder (amount/status/token đều null) để màn hình nhân viên hỗ trợ vẫn hiện được
     * panel "Duyệt và yêu cầu đóng học phí" thay vì rỗng.
     */
    private Optional<TuitionResponse> pendingTuitionPlaceholder(Long classId) {
        return jdbcTemplate.query(
                        """
                        SELECT c.id AS class_id, c.class_name, c.price_per_session,
                               (SELECT COUNT(*) FROM contract_schedule_slots s WHERE s.contract_id = c.contract_id) AS sessions_per_week,
                               su.full_name AS student_name, tu.full_name AS tutor_name
                        FROM classes c
                        JOIN students s ON s.id = c.student_id
                        JOIN users su ON su.id = s.id
                        JOIN users tu ON tu.id = c.tutor_id
                        WHERE c.id = ? AND c.teaching_mode = 'ONLINE' AND c.status = 'TRIAL'
                        """,
                        (rs, i) -> TuitionResponse.builder()
                                .classId(rs.getLong("class_id"))
                                .className(rs.getString("class_name"))
                                .studentName(rs.getString("student_name"))
                                .tutorName(rs.getString("tutor_name"))
                                .pricePerSession(rs.getBigDecimal("price_per_session"))
                                .sessionsPerWeek(rs.getObject("sessions_per_week") == null ? null : rs.getInt("sessions_per_week"))
                                .build(),
                        classId)
                .stream().findFirst();
    }

    @Transactional(readOnly = true)
    public List<TuitionResponse> listForParent(Long userId) {
        return jdbcTemplate.query(
                        SELECT + " AND pa.user_id = ? AND p.amount IS NOT NULL AND p.status <> 'CANCELLED' ORDER BY p.id DESC",
                        (rs, i) -> map(rs), userId)
                .stream().map(item -> item.toBuilder().scheduleSlots(scheduleOf(item.getClassId())).build()).toList();
    }

    /** Lịch học cố định theo đề xuất đã chấp nhận; lớp tạo từ yêu cầu nhận lớp dùng lịch của lớp. */
    private List<TuitionResponse.ScheduleSlot> scheduleOf(Long classId) {
        List<TuitionResponse.ScheduleSlot> slots = jdbcTemplate.query(
                """
                SELECT s.day_of_week, s.start_time, s.end_time
                FROM classes c JOIN contract_schedule_slots s ON s.contract_id = c.contract_id
                WHERE c.id = ? ORDER BY s.day_of_week, s.start_time
                """,
                (rs, i) -> new TuitionResponse.ScheduleSlot(rs.getInt(1), rs.getObject(2, java.time.LocalTime.class),
                        rs.getObject(3, java.time.LocalTime.class)),
                classId);
        if (!slots.isEmpty()) return slots;
        return jdbcTemplate.query(
                """
                SELECT day_of_week, start_time, end_time FROM class_schedules
                WHERE class_id = ? AND valid_to IS NULL ORDER BY day_of_week, start_time
                """,
                (rs, i) -> new TuitionResponse.ScheduleSlot(rs.getInt(1), rs.getObject(2, java.time.LocalTime.class),
                        rs.getObject(3, java.time.LocalTime.class)),
                classId);
    }

    @Transactional(readOnly = true)
    public void requireOwnedByParent(Long paymentId, Long userId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM (" + SELECT + " AND p.id = ? AND pa.user_id = ?) t", Integer.class, paymentId, userId);
        if (count == null || count == 0) throw new AppException(ErrorCode.PAYMENT_ACCESS_DENIED);
    }

    @Transactional(readOnly = true)
    public TuitionResponse findByToken(String token) {
        return jdbcTemplate.query(SELECT + " AND p.public_token = ?", (rs, i) -> map(rs), token).stream()
                .findFirst().orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
    }

    /** Khoản học phí còn hiệu lực của lớp, nếu lớp thuộc diện thu. */
    Optional<Payment> activeTuition(Long classId) {
        return paymentRepository.findFirstByClassIdAndPayerType(classId, PayerType.PARENT)
                .filter(payment -> payment.getStatus() != PaymentStatus.CANCELLED);
    }

    private TuitionResponse findByPaymentId(Long paymentId) {
        return jdbcTemplate.query(SELECT + " AND p.id = ?", (rs, i) -> map(rs), paymentId).stream()
                .findFirst().orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
    }

    /** Phụ huynh chưa có tài khoản thì chỉ nhận link qua nhân viên hỗ trợ. */
    private void notifyParent(Long paymentId, String title, String content) {
        jdbcTemplate.update(
                """
                INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
                SELECT pa.user_id, ?, ?, 'PAYMENT', p.id
                FROM payments p
                JOIN classes c ON c.id = p.class_id
                JOIN students s ON s.id = c.student_id
                JOIN parents pa ON pa.id = s.parent_id
                WHERE p.id = ? AND pa.user_id IS NOT NULL
                """,
                title, content, paymentId);
    }

    private static String newToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static TuitionResponse map(ResultSet rs) throws SQLException {
        return TuitionResponse.builder()
                .paymentId(rs.getLong("id"))
                .classId(rs.getLong("class_id"))
                .className(rs.getString("class_name"))
                .studentName(rs.getString("student_name"))
                .pricePerSession(rs.getBigDecimal("price_per_session"))
                .sessionsPerWeek(rs.getObject("sessions_per_week") == null ? null : rs.getInt("sessions_per_week"))
                .amount(rs.getBigDecimal("amount"))
                .status(rs.getString("status"))
                .paidAt(rs.getObject("paid_at", OffsetDateTime.class))
                .token(rs.getString("public_token"))
                .tutorName(rs.getString("tutor_name"))
                .contractVersion(rs.getObject("contract_version") == null ? null : rs.getInt("contract_version"))
                .contractAcceptedAt(rs.getObject("contract_decided_at", OffsetDateTime.class))
                .build();
    }
}
