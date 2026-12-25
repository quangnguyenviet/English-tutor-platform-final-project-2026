package com.mycompany.englishtutor.module.complaint.repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.mycompany.englishtutor.module.complaint.api.response.ComplaintResponse;
import com.mycompany.englishtutor.module.complaint.api.response.EligibleClassResponse;
import com.mycompany.englishtutor.module.complaint.api.response.RefundResponse;
import com.mycompany.englishtutor.module.complaint.api.response.TutorPayoutLineResponse;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.RefundStatus;
import com.mycompany.englishtutor.shared.api.PageResponse;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Truy vấn đọc cho khiếu nại và hoàn tiền (JdbcTemplate, không khóa dòng). */
@Repository
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ComplaintQueryRepository {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter CODE_DATE = DateTimeFormatter.ofPattern("yyyyMMdd");

    /**
     * Đơn theo luồng mới gắn với lớp; đơn cũ có thể chỉ có lớp cần gia sư nên các nối đều là LEFT JOIN.
     * class_requests.student_id đã bỏ (dư thừa) — khi khiếu nại chưa gắn lớp cụ thể (cl là NULL), suy ra
     * học sinh qua lớp mới nhất của đơn, theo chuỗi classes.contract_id -> contracts.room_id ->
     * chat_rooms.class_application_id -> class_applications.class_request_id.
     */
    private static final String COMPLAINT_FROM = """
            FROM complaints c
            LEFT JOIN class_requests cr ON cr.id = c.class_request_id
            LEFT JOIN classes cl ON cl.id = c.class_id
            LEFT JOIN LATERAL (
                SELECT lc.student_id
                FROM classes lc
                JOIN contracts lctr ON lctr.id = lc.contract_id
                JOIN chat_rooms lcroom ON lcroom.id = lctr.room_id
                JOIN class_applications lca ON lca.id = lcroom.class_application_id
                WHERE lca.class_request_id = cr.id
                ORDER BY lc.id DESC LIMIT 1
            ) matched ON TRUE
            LEFT JOIN users su ON su.id = COALESCE(cl.student_id, matched.student_id)
            LEFT JOIN students st ON st.id = su.id
            LEFT JOIN parents pa ON pa.id = COALESCE(cr.parent_id, st.parent_id)
            LEFT JOIN users tu ON tu.id = cl.tutor_id
            """;

    private static final String COMPLAINT_SELECT = """
            SELECT c.id, c.complaint_type, c.status, c.complainant_name, c.complainant_phone,
                   c.complainant_role, c.complaint_content, c.desired_outcome, c.case_type, c.sessions_taught,
                   c.resolution, c.reject_reason, c.request_outcome,
                   c.class_request_id, cr.created_at AS cr_created_at,
                   su.full_name AS student_name,
                   pa.full_name AS parent_name, tu.full_name AS tutor_name,
                   c.class_id, cl.class_name,
                   COALESCE(cl.teaching_mode, cr.teaching_mode) AS teaching_mode,
                   c.received_by, ru.full_name AS received_by_name,
                   rsu.full_name AS resolved_by_name, c.resolved_at, c.created_at, c.updated_at,
                   lr.status AS latest_refund_status, lr.reject_reason AS latest_refund_reject_reason
            """ + COMPLAINT_FROM + """
            JOIN users ru ON ru.id = c.received_by
            LEFT JOIN users rsu ON rsu.id = c.resolved_by
            LEFT JOIN LATERAL (
                SELECT r.status, r.reject_reason FROM disbursements r
                WHERE r.complaint_id = c.id AND r.type <> 'TUTOR_PAYOUT' ORDER BY r.id DESC LIMIT 1
            ) lr ON TRUE
            """;

    private static final String REFUND_SELECT = """
            SELECT r.id, r.status, r.type AS transfer_type, r.complaint_id, r.abnormal_transaction_id,
                   COALESCE(c.complaint_content, a.reason) AS complaint_content,
                   COALESCE(c.complainant_name, a.requester_name) AS complainant_name,
                   COALESCE(c.complainant_phone, a.requester_phone) AS complainant_phone,
                   COALESCE(c.class_id, a.class_id) AS class_id, cl.class_name, cr.id AS class_request_id,
                   cr.created_at AS cr_created_at,
                   su.full_name AS student_name,
                   r.payment_id, COALESCE(p.amount, 0) AS received_amount,
                   COALESCE((SELECT SUM(r2.paid_amount) FROM disbursements r2
                             WHERE r2.payment_id = r.payment_id AND r2.status = 'PAID' AND r2.id <> r.id
                               AND r2.type <> 'TUTOR_PAYOUT'), 0)
                       AS refunded_amount,
                   r.amount AS requested_amount, r.paid_amount AS approved_amount, r.recipient_name, r.bank_name, r.bank_account_number,
                   r.reject_reason, r.proof_url,
                   r.requested_by, qu.full_name AS requested_by_name,
                   r.processed_by, pu.full_name AS processed_by_name, r.processed_at, r.created_at
            FROM disbursements r
            JOIN users qu ON qu.id = r.requested_by AND r.type <> 'TUTOR_PAYOUT'
            LEFT JOIN complaints c ON c.id = r.complaint_id
            LEFT JOIN abnormal_transactions a ON a.id = r.abnormal_transaction_id
            LEFT JOIN class_requests cr ON cr.id = c.class_request_id
            LEFT JOIN classes cl ON cl.id = COALESCE(c.class_id, a.class_id)
            LEFT JOIN LATERAL (
                SELECT lc.student_id
                FROM classes lc
                JOIN contracts lctr ON lctr.id = lc.contract_id
                JOIN chat_rooms lcroom ON lcroom.id = lctr.room_id
                JOIN class_applications lca ON lca.id = lcroom.class_application_id
                WHERE lca.class_request_id = cr.id
                ORDER BY lc.id DESC LIMIT 1
            ) matched ON TRUE
            LEFT JOIN users su ON su.id = COALESCE(cl.student_id, matched.student_id)
            LEFT JOIN payments p ON p.id = r.payment_id
            LEFT JOIN users pu ON pu.id = r.processed_by
            """;

    JdbcTemplate jdbcTemplate;

    // ------------------------------------------------------------- COMPLAINT

    public PageResponse<ComplaintResponse> search(List<ComplaintStatus> statuses, String keyword, int page, int size) {
        StringBuilder where = new StringBuilder(" WHERE 1 = 1");
        List<Object> params = new ArrayList<>();
        if (statuses != null && !statuses.isEmpty()) {
            where.append(" AND c.status IN (")
                    .append(String.join(", ", Collections.nCopies(statuses.size(), "?")))
                    .append(")");
            statuses.forEach(s -> params.add(s.name()));
        }
        if (keyword != null && !keyword.isBlank()) {
            String pattern = "%" + keyword.trim().toLowerCase() + "%";
            where.append("""
                     AND (LOWER(c.complainant_name) LIKE ?
                          OR c.complainant_phone LIKE ?
                          OR LOWER('KN-' || c.id) LIKE ?
                          OR LOWER(COALESCE(su.full_name, '')) LIKE ?
                          OR LOWER(COALESCE(pa.full_name, '')) LIKE ?
                          OR pa.phone LIKE ?
                          OR LOWER(COALESCE(tu.full_name, '')) LIKE ?
                          OR LOWER(COALESCE(cl.class_name, '')) LIKE ?)
                    """);
            for (int i = 0; i < 8; i++) {
                params.add(pattern);
            }
        }

        Long total = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) " + COMPLAINT_FROM + where, Long.class, params.toArray());

        List<Object> pageParams = new ArrayList<>(params);
        pageParams.add(size);
        pageParams.add((long) page * size);
        List<ComplaintResponse> items = jdbcTemplate.query(
                COMPLAINT_SELECT + where + " ORDER BY c.created_at DESC, c.id DESC LIMIT ? OFFSET ?",
                (rs, i) -> mapComplaint(rs),
                pageParams.toArray());
        return PageResponse.of(items, page, size, total == null ? 0 : total);
    }

    public Optional<ComplaintResponse> findComplaint(Long id) {
        return jdbcTemplate.query(COMPLAINT_SELECT + " WHERE c.id = ?", (rs, i) -> mapComplaint(rs), id)
                .stream().findFirst();
    }

    /** Số đơn theo trạng thái, kèm {@code TOTAL}. */
    public Map<String, Long> countByStatus() {
        Map<String, Long> counts = new LinkedHashMap<>();
        for (ComplaintStatus status : ComplaintStatus.values()) {
            counts.put(status.name(), 0L);
        }
        jdbcTemplate.query(
                "SELECT status, COUNT(*) AS total FROM complaints GROUP BY status",
                rs -> {
                    counts.put(rs.getString("status"), rs.getLong("total"));
                });
        counts.put("TOTAL", counts.values().stream().mapToLong(Long::longValue).sum());
        return counts;
    }

    /** Dữ liệu lớp cần để kiểm tra điều kiện và tính tiền; {@code forUpdate} khóa dòng lớp. */
    public Optional<ClassContext> loadClassContext(Long classId, boolean forUpdate) {
        if (classId == null) {
            return Optional.empty();
        }
        return jdbcTemplate.query(
                        """
                        SELECT c.id, c.class_name, c.status, c.teaching_mode, c.active_from, cr.id AS class_request_id,
                               c.tutor_id, c.student_id,
                               COALESCE(NULLIF((SELECT COUNT(*) FROM contract_schedule_slots s
                                   WHERE s.contract_id = c.contract_id), 0), cr.sessions_per_week) AS sessions_per_week,
                               COALESCE(c.price_per_session, cr.price_per_session) AS price_per_session,
                               COALESCE(ctr.fee_percentage, pp.fee_percentage, cr.fee_percentage) AS fee_percentage,
                               su.full_name AS student_name, tu.full_name AS tutor_name,
                               pa.full_name AS parent_name, pa.phone AS parent_phone,
                               pp.id AS parent_payment_id, pp.status AS parent_payment_status,
                               pp.amount AS parent_payment_amount,
                               tp.id AS tutor_payment_id, tp.status AS tutor_payment_status,
                               tp.amount AS tutor_payment_amount, tp.fee_percentage AS tutor_fee_percentage
                        FROM classes c
                        LEFT JOIN contracts ctr ON ctr.id = c.contract_id
                        LEFT JOIN chat_rooms room ON room.id = ctr.room_id
                        LEFT JOIN class_applications ca ON ca.id = room.class_application_id
                        LEFT JOIN class_requests cr ON cr.id = ca.class_request_id
                        JOIN users su ON su.id = c.student_id
                        LEFT JOIN students st ON st.id = c.student_id
                        LEFT JOIN parents pa ON pa.id = st.parent_id
                        LEFT JOIN users tu ON tu.id = c.tutor_id
                        LEFT JOIN LATERAL (
                            SELECT p.id, p.status, p.amount, p.fee_percentage FROM payments p
                            WHERE p.class_id = c.id AND p.payer_type = 'PARENT' AND p.status <> 'CANCELLED'
                            ORDER BY p.id DESC LIMIT 1) pp ON TRUE
                        LEFT JOIN LATERAL (
                            SELECT p.id, p.status, p.amount, p.fee_percentage FROM payments p
                            WHERE p.class_id = c.id AND p.payer_type = 'TUTOR' AND p.status <> 'CANCELLED'
                            ORDER BY p.id DESC LIMIT 1) tp ON TRUE
                        WHERE c.id = ?
                        """ + (forUpdate ? " FOR UPDATE OF c" : ""),
                        (rs, i) -> new ClassContext(
                                rs.getLong("id"),
                                rs.getString("class_name"),
                                rs.getString("status"),
                                rs.getString("teaching_mode"),
                                rs.getObject("active_from", LocalDate.class),
                                nullableLong(rs, "class_request_id"),
                                nullableLong(rs, "tutor_id"),
                                rs.getLong("student_id"),
                                nullableInt(rs, "sessions_per_week"),
                                rs.getBigDecimal("price_per_session"),
                                rs.getBigDecimal("fee_percentage"),
                                rs.getString("student_name"),
                                rs.getString("tutor_name"),
                                rs.getString("parent_name"),
                                rs.getString("parent_phone"),
                                nullableLong(rs, "parent_payment_id"),
                                rs.getString("parent_payment_status"),
                                rs.getBigDecimal("parent_payment_amount"),
                                nullableLong(rs, "tutor_payment_id"),
                                rs.getString("tutor_payment_status"),
                                rs.getBigDecimal("tutor_payment_amount"),
                                rs.getBigDecimal("tutor_fee_percentage")),
                        classId)
                .stream().findFirst();
    }

    /** Nhân viên hỗ trợ phụ trách lớp: theo đơn "Lớp cần gia sư", hoặc theo phòng chat nếu lớp tạo từ nhắn tin. */
    public record ResponsibleStaff(Long id, String fullName) {}

    public Optional<ResponsibleStaff> findResponsibleStaff(Long classId) {
        return jdbcTemplate.query(
                """
                SELECT u.id, u.full_name
                FROM classes c
                LEFT JOIN contracts pm ON pm.id = c.contract_id
                LEFT JOIN chat_rooms r ON r.id = pm.room_id
                LEFT JOIN class_applications ca ON ca.id = r.class_application_id
                LEFT JOIN class_requests cr ON cr.id = ca.class_request_id
                JOIN users u ON u.id = COALESCE(cr.assigned_staff_id, r.assigned_staff_id)
                WHERE c.id = ?
                """,
                (rs, i) -> new ResponsibleStaff(rs.getLong("id"), rs.getString("full_name")),
                classId).stream().findFirst();
    }

    /** Tài khoản nhận tiền trong hồ sơ gia sư: tên chủ tài khoản, ngân hàng, số tài khoản (trống khi chưa nhập). */
    public record TutorBank(String accountName, String bankName, String accountNumber) {}

    public Optional<TutorBank> findTutorBank(Long tutorId) {
        if (tutorId == null) {
            return Optional.empty();
        }
        return jdbcTemplate.query(
                "SELECT bank_account_name, bank_name, bank_account_number FROM tutors WHERE id = ?",
                (rs, i) -> new TutorBank(rs.getString("bank_account_name"), rs.getString("bank_name"),
                        rs.getString("bank_account_number")),
                tutorId).stream().findFirst();
    }

    /** Số buổi đã ghi trong nhật ký dạy của lớp, dùng gợi ý số buổi đã dạy. */
    public int countLoggedSessions(Long classId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM teaching_logs WHERE class_id = ?", Integer.class, classId);
        return count == null ? 0 : count;
    }

    /** Đơn chưa đóng (chờ xử lý, chờ kế toán, cần bổ sung) của lớp, khác {@code excludeId}. */
    public Optional<Long> findOpenComplaintId(Long classId, Long excludeId) {
        return jdbcTemplate.queryForList(
                        """
                        SELECT id FROM complaints
                        WHERE class_id = ? AND status IN ('PENDING', 'PROCESSING', 'NEEDS_INFO') AND id <> ?
                        ORDER BY id LIMIT 1
                        """,
                        Long.class, classId, excludeId == null ? -1L : excludeId)
                .stream().findFirst();
    }

    /** Lớp đang dạy thử hoặc còn trong tháng đầu học chính thức, để Nhân viên hỗ trợ chọn khi tạo đơn. */
    public List<EligibleClassResponse> findEligibleClasses(String keyword, LocalDate today) {
        List<Object> params = new ArrayList<>();
        params.add(today);
        String filter = "";
        if (keyword != null && !keyword.isBlank()) {
            String pattern = "%" + keyword.trim().toLowerCase() + "%";
            filter = """
                     AND (LOWER(c.class_name) LIKE ? OR LOWER(su.full_name) LIKE ?
                          OR LOWER(COALESCE(tu.full_name, '')) LIKE ?
                          OR LOWER(COALESCE(pa.full_name, '')) LIKE ? OR COALESCE(pa.phone, '') LIKE ?)
                    """;
            for (int i = 0; i < 5; i++) {
                params.add(pattern);
            }
        }
        return jdbcTemplate.query(
                """
                SELECT c.id, c.class_name, c.status, c.teaching_mode, c.active_from,
                       su.full_name AS student_name, tu.full_name AS tutor_name,
                       pa.full_name AS parent_name, pa.phone AS parent_phone,
                       EXISTS (SELECT 1 FROM complaints k WHERE k.class_id = c.id
                               AND k.status IN ('PENDING', 'PROCESSING', 'NEEDS_INFO')) AS has_open,
                       EXISTS (
                           SELECT 1 FROM contracts ctr
                           JOIN chat_rooms room ON room.id = ctr.room_id
                           WHERE ctr.id = c.contract_id AND room.class_application_id IS NOT NULL
                       ) AS rematchable
                FROM classes c
                JOIN users su ON su.id = c.student_id
                LEFT JOIN students st ON st.id = c.student_id
                LEFT JOIN parents pa ON pa.id = st.parent_id
                LEFT JOIN users tu ON tu.id = c.tutor_id
                WHERE (c.status = 'TRIAL'
                       OR (c.status = 'ACTIVE' AND (c.active_from IS NULL OR c.active_from + INTERVAL '1 month' >= ?)))
                """ + filter + " ORDER BY c.id DESC LIMIT 50",
                (rs, i) -> {
                    LocalDate activeFrom = rs.getObject("active_from", LocalDate.class);
                    return EligibleClassResponse.builder()
                            .classId(rs.getLong("id"))
                            .className(rs.getString("class_name"))
                            .status(rs.getString("status"))
                            .teachingMode(rs.getString("teaching_mode"))
                            .studentName(rs.getString("student_name"))
                            .parentName(rs.getString("parent_name"))
                            .parentPhone(rs.getString("parent_phone"))
                            .tutorName(rs.getString("tutor_name"))
                            .activeFrom(activeFrom)
                            .windowEnd(activeFrom == null ? null : activeFrom.plusMonths(1))
                            .hasOpenComplaint(rs.getBoolean("has_open"))
                            .rematchable(rs.getBoolean("rematchable"))
                            .build();
                },
                params.toArray());
    }

    /** Khoản chuyển tiền gần nhất của đơn. */
    public Optional<Long> findLatestRefundId(Long complaintId) {
        return jdbcTemplate.queryForList(
                        "SELECT id FROM disbursements WHERE complaint_id = ? AND type <> 'TUTOR_PAYOUT' ORDER BY id DESC LIMIT 1", Long.class, complaintId)
                .stream().findFirst();
    }

    /** Khoản chi công cho gia sư sinh từ đơn. */
    public List<TutorPayoutLineResponse> findPayoutsOfComplaint(Long complaintId) {
        return jdbcTemplate.query(
                """
                SELECT id, amount, status, due_date, processed_at AS paid_at, recipient_name, bank_name, bank_account_number, proof_url
                FROM disbursements WHERE complaint_id = ? AND type = 'TUTOR_PAYOUT' ORDER BY id
                """,
                (rs, i) -> TutorPayoutLineResponse.builder()
                        .id(rs.getLong("id"))
                        .amount(rs.getBigDecimal("amount"))
                        .status(rs.getString("status"))
                        .dueDate(rs.getObject("due_date", LocalDate.class))
                        .paidAt(rs.getObject("paid_at", OffsetDateTime.class))
                        .recipientName(rs.getString("recipient_name"))
                        .bankName(rs.getString("bank_name"))
                        .bankAccountNumber(rs.getString("bank_account_number"))
                        .proofUrl(rs.getString("proof_url"))
                        .build(),
                complaintId);
    }

    /** Tổng đã hoàn ({@code PAID}) từ một khoản phí, trừ yêu cầu {@code excludeRefundId}. */
    public BigDecimal sumPaidRefunds(Long paymentId, Long excludeRefundId) {
        BigDecimal sum = jdbcTemplate.queryForObject(
                """
                SELECT COALESCE(SUM(paid_amount), 0) FROM disbursements
                WHERE payment_id = ? AND type <> 'TUTOR_PAYOUT' AND status = 'PAID' AND id <> ?
                """,
                BigDecimal.class, paymentId, excludeRefundId == null ? -1L : excludeRefundId);
        return sum == null ? BigDecimal.ZERO : sum;
    }

    // ---------------------------------------------------------------- REFUND

    public PageResponse<RefundResponse> searchRefunds(RefundStatus tab, int page, int size) {
        RefundStatus status = tab == null ? RefundStatus.PENDING : tab;
        Long total = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM disbursements WHERE type <> 'TUTOR_PAYOUT' AND status = ?", Long.class, status.name());
        String order = status == RefundStatus.PENDING
                ? " ORDER BY r.created_at ASC, r.id ASC"
                : " ORDER BY r.processed_at DESC NULLS LAST, r.id DESC";
        List<RefundResponse> items = jdbcTemplate.query(
                REFUND_SELECT + " WHERE r.status = ?" + order + " LIMIT ? OFFSET ?",
                (rs, i) -> mapRefund(rs),
                status.name(), size, (long) page * size);
        return PageResponse.of(items, page, size, total == null ? 0 : total);
    }

    public Map<String, Long> countRefundsByStatus() {
        Map<String, Long> counts = new LinkedHashMap<>();
        for (RefundStatus status : RefundStatus.values()) {
            counts.put(status.name(), 0L);
        }
        jdbcTemplate.query(
                "SELECT status, COUNT(*) AS total FROM disbursements WHERE type <> 'TUTOR_PAYOUT' GROUP BY status",
                rs -> {
                    counts.put(rs.getString("status"), rs.getLong("total"));
                });
        return counts;
    }

    public Optional<RefundResponse> findRefund(Long id) {
        return jdbcTemplate.query(REFUND_SELECT + " WHERE r.id = ?", (rs, i) -> mapRefund(rs), id)
                .stream().findFirst();
    }

    public List<RefundResponse> findRefundsOfComplaint(Long complaintId) {
        return jdbcTemplate.query(
                REFUND_SELECT + " WHERE r.complaint_id = ? ORDER BY r.id DESC", (rs, i) -> mapRefund(rs), complaintId);
    }

    // ---------------------------------------------------------- NOTIFICATION

    public void notifyUser(Long userId, String title, String content, String entityType, Long entityId) {
        if (userId == null) {
            return;
        }
        jdbcTemplate.update(
                """
                INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
                VALUES (?, ?, ?, ?, ?)
                """,
                userId, title, content, entityType, entityId);
    }

    public void notifyRole(String role, String title, String content, String entityType, Long entityId) {
        jdbcTemplate.update(
                """
                INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
                SELECT id, ?, ?, ?, ? FROM users WHERE role = ? AND status = 'ACTIVE'
                """,
                title, content, entityType, entityId, role);
    }

    // ---------------------------------------------------------------- MAPPER

    public static String requestCode(long classRequestId, OffsetDateTime createdAt) {
        if (createdAt == null) {
            return "REQ-" + classRequestId;
        }
        return "REQ-" + createdAt.atZoneSameInstant(VN_ZONE).format(CODE_DATE) + "-" + classRequestId;
    }

    public static String complaintCode(Long id) {
        return id == null ? null : "KN-" + id;
    }

    private static ComplaintResponse mapComplaint(ResultSet rs) throws SQLException {
        long id = rs.getLong("id");
        Long classRequestId = nullableLong(rs, "class_request_id");
        return ComplaintResponse.builder()
                .id(id)
                .complaintCode(complaintCode(id))
                .complaintType(rs.getString("complaint_type"))
                .status(rs.getString("status"))
                .complainantName(rs.getString("complainant_name"))
                .complainantPhone(rs.getString("complainant_phone"))
                .complainantRole(rs.getString("complainant_role"))
                .complaintContent(rs.getString("complaint_content"))
                .desiredOutcome(rs.getString("desired_outcome"))
                .caseType(rs.getString("case_type"))
                .sessionsTaught((Integer) rs.getObject("sessions_taught"))
                .resolution(rs.getString("resolution"))
                .rejectReason(rs.getString("reject_reason"))
                .requestOutcome(rs.getString("request_outcome"))
                .classRequestId(classRequestId)
                .requestCode(classRequestId == null ? null
                        : requestCode(classRequestId, rs.getObject("cr_created_at", OffsetDateTime.class)))
                .studentName(rs.getString("student_name"))
                .parentName(rs.getString("parent_name"))
                .tutorName(rs.getString("tutor_name"))
                .classId(nullableLong(rs, "class_id"))
                .className(rs.getString("class_name"))
                .teachingMode(rs.getString("teaching_mode"))
                .receivedById(rs.getLong("received_by"))
                .receivedByName(rs.getString("received_by_name"))
                .resolvedByName(rs.getString("resolved_by_name"))
                .resolvedAt(rs.getObject("resolved_at", OffsetDateTime.class))
                .createdAt(rs.getObject("created_at", OffsetDateTime.class))
                .updatedAt(rs.getObject("updated_at", OffsetDateTime.class))
                .latestRefundStatus(rs.getString("latest_refund_status"))
                .latestRefundRejectReason(rs.getString("latest_refund_reject_reason"))
                .build();
    }

    private static RefundResponse mapRefund(ResultSet rs) throws SQLException {
        BigDecimal received = rs.getBigDecimal("received_amount");
        BigDecimal refunded = rs.getBigDecimal("refunded_amount");
        Long complaintId = nullableLong(rs, "complaint_id");
        Long abnormalId = nullableLong(rs, "abnormal_transaction_id");
        return RefundResponse.builder()
                .id(rs.getLong("id"))
                .status(rs.getString("status"))
                .transferType(rs.getString("transfer_type"))
                .complaintId(complaintId)
                .abnormalTransactionId(abnormalId)
                .complaintCode(abnormalId == null ? complaintCode(complaintId)
                        : AbnormalTransactionQueryRepository.code(abnormalId))
                .complaintContent(rs.getString("complaint_content"))
                .complainantName(rs.getString("complainant_name"))
                .complainantPhone(rs.getString("complainant_phone"))
                .classId(nullableLong(rs, "class_id"))
                .className(rs.getString("class_name"))
                .requestCode(nullableLong(rs, "class_request_id") == null ? null
                        : requestCode(rs.getLong("class_request_id"), rs.getObject("cr_created_at", OffsetDateTime.class)))
                .studentName(rs.getString("student_name"))
                .paymentId(nullableLong(rs, "payment_id"))
                .receivedAmount(received)
                .refundedAmount(refunded)
                .remainingAmount(received.subtract(refunded).max(BigDecimal.ZERO))
                .requestedAmount(rs.getBigDecimal("requested_amount"))
                .approvedAmount(rs.getBigDecimal("approved_amount"))
                .recipientName(rs.getString("recipient_name"))
                .bankName(rs.getString("bank_name"))
                .bankAccountNumber(rs.getString("bank_account_number"))
                .rejectReason(rs.getString("reject_reason"))
                .proofUrl(rs.getString("proof_url"))
                .requestedById(rs.getLong("requested_by"))
                .requestedByName(rs.getString("requested_by_name"))
                .processedById(nullableLong(rs, "processed_by"))
                .processedByName(rs.getString("processed_by_name"))
                .processedAt(rs.getObject("processed_at", OffsetDateTime.class))
                .createdAt(rs.getObject("created_at", OffsetDateTime.class))
                .build();
    }

    private static Long nullableLong(ResultSet rs, String column) throws SQLException {
        long value = rs.getLong(column);
        return rs.wasNull() ? null : value;
    }

    private static Integer nullableInt(ResultSet rs, String column) throws SQLException {
        Object value = rs.getObject(column);
        return value == null ? null : ((Number) value).intValue();
    }

    /** Ảnh chụp một lớp học cùng khoản học phí phụ huynh và phí nhận lớp gia sư (null khi không có). */
    public record ClassContext(
            Long id, String className, String status, String teachingMode, LocalDate activeFrom,
            Long classRequestId, Long tutorId, Long studentId,
            Integer sessionsPerWeek, BigDecimal pricePerSession, BigDecimal feePercentage,
            String studentName, String tutorName, String parentName, String parentPhone,
            Long parentPaymentId, String parentPaymentStatus, BigDecimal parentPaymentAmount,
            Long tutorPaymentId, String tutorPaymentStatus, BigDecimal tutorPaymentAmount,
            BigDecimal tutorFeePercentage) {

        public boolean online() {
            return "ONLINE".equalsIgnoreCase(teachingMode);
        }

        public boolean parentPaid() {
            return "PAID".equals(parentPaymentStatus);
        }

        public boolean tutorFeePaid() {
            return "PAID".equals(tutorPaymentStatus);
        }
    }
}
