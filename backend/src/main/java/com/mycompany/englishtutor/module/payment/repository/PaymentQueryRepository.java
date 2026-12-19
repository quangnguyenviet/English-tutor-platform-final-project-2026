package com.mycompany.englishtutor.module.payment.repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.mycompany.englishtutor.shared.util.TrialContactLock;
import com.mycompany.englishtutor.module.payment.api.response.PaymentResponse;
import com.mycompany.englishtutor.module.payment.api.response.PaymentTransferResponse;
import com.mycompany.englishtutor.module.payment.domain.enums.PayerType;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentMethod;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentStatus;
import com.mycompany.englishtutor.shared.api.PageResponse;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Truy vấn đọc cho phí nhận lớp: ghép {@code payments} với lớp, gia sư, học sinh, phụ huynh bằng SQL
 * để module này không phụ thuộc entity của module lớp học.
 */
@Repository
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PaymentQueryRepository {
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private static final String SELECT_COLUMNS =
            """
            SELECT p.id, p.class_id, p.payer_type, p.fee_percentage, p.amount, p.payment_method,
                   p.status, p.paid_at, p.paid_transaction_id, p.created_at, p.due_date,
                   c.class_name, c.teaching_mode, c.price_per_session, c.active_from, c.tutor_id,
                   tu.full_name AS tutor_name, tu.phone AS tutor_phone,
                   su.full_name AS student_name, pa.full_name AS parent_name, pa.phone AS parent_phone,
                   (SELECT COUNT(*) FROM contract_schedule_slots s WHERE s.contract_id = c.contract_id) AS slots_per_week,
                   """ + TrialContactLock.sql("c") + """
                    AS contact_locked
            """;

    private static final String FROM_JOINS =
            """
            FROM payments p
            JOIN classes c ON c.id = p.class_id
            JOIN users tu ON tu.id = c.tutor_id
            JOIN students s ON s.id = c.student_id
            JOIN users su ON su.id = s.id
            JOIN parents pa ON pa.id = s.parent_id
            """;

    JdbcTemplate jdbcTemplate;

    /** Thông tin lớp dùng để tính phí. */
    public record ClassFeeInfo(Long classId, Long tutorId, BigDecimal pricePerSession, long slotsPerWeek) {}

    /**
     * slotsPerWeek đếm từ {@code contract_schedule_slots} của hợp đồng tạo lớp — nguồn duy nhất tính phí
     * (kế hoạch mục 4.5.1, ràng buộc 6.1). Lớp chưa có hợp đồng/lịch → 0.
     */
    public Optional<ClassFeeInfo> findClassFeeInfo(Long classId) {
        return jdbcTemplate
                .query(
                        """
                        SELECT c.id, c.tutor_id, c.price_per_session,
                               (SELECT COUNT(*) FROM contract_schedule_slots s WHERE s.contract_id = c.contract_id) AS slots
                        FROM classes c WHERE c.id = ?
                        """,
                        (rs, i) -> new ClassFeeInfo(
                                rs.getLong("id"),
                                rs.getLong("tutor_id"),
                                rs.getBigDecimal("price_per_session"),
                                rs.getLong("slots")),
                        classId)
                .stream()
                .findFirst();
    }

    /**
     * Tỷ lệ phí gốc của đơn (class_requests.fee_percentage, V10: NOT NULL DEFAULT 40, CHECK 0–50),
     * giải quyết qua class_request_id của lớp. Trả NULL nếu đơn chưa có giá trị (trường hợp hiếm).
     */
    public BigDecimal findRequestFeePercentageForClass(Long classId) {
        return jdbcTemplate.query(
                        """
                        SELECT cr.fee_percentage
                        FROM classes c
                        JOIN contracts ctr ON ctr.id = c.contract_id
                        JOIN chat_rooms room ON room.id = ctr.room_id
                        JOIN class_applications ca ON ca.id = room.class_application_id
                        JOIN class_requests cr ON cr.id = ca.class_request_id
                        WHERE c.id = ?
                        """,
                        new Object[] {classId},
                        rs -> rs.next() ? rs.getBigDecimal(1) : null);
    }

    /**
     * Khoản công gia sư của lớp Online, tạo ngay khi lớp chính thức: học phí phụ huynh trừ phí nhận lớp (làm tròn
     * nghìn, cùng cách với {@code FeeCalculator}), đến hạn sau tháng đầu. Phụ huynh đã đóng trước khi lớp mở;
     * đơn khiếu nại hủy lớp sẽ sửa số này theo số buổi thực tế.
     */
    public void createTutorPayout(Long classId) {
        jdbcTemplate.update(
                """
                INSERT INTO disbursements (payment_id, type, amount, due_date)
                SELECT p.id, 'TUTOR_PAYOUT', p.amount - ROUND(p.amount * p.fee_percentage / 100, -3),
                       (c.active_from + INTERVAL '1 month')::date
                FROM payments p JOIN classes c ON c.id = p.class_id
                WHERE p.class_id = ? AND p.payer_type = 'PARENT' AND p.status = 'PAID'
                  AND p.amount IS NOT NULL AND p.fee_percentage IS NOT NULL
                ON CONFLICT (payment_id, type) WHERE status IN ('PENDING', 'PAID') DO NOTHING
                """,
                classId);
    }

    public Optional<PaymentResponse> findDetail(Long paymentId) {
        return jdbcTemplate
                .query(SELECT_COLUMNS + FROM_JOINS + " WHERE p.id = ?", (rs, i) -> mapRow(rs), paymentId)
                .stream()
                .findFirst();
    }

    /** Tài khoản đăng nhập của phụ huynh trong lớp của khoản phí; rỗng khi phụ huynh chưa có tài khoản. */
    public Optional<Long> findParentUserId(Long paymentId) {
        return jdbcTemplate
                .query(
                        """
                        SELECT pa.user_id FROM payments p
                        JOIN classes c ON c.id = p.class_id
                        JOIN students s ON s.id = c.student_id
                        JOIN parents pa ON pa.id = s.parent_id
                        WHERE p.id = ? AND pa.user_id IS NOT NULL
                        """,
                        (rs, i) -> rs.getLong(1),
                        paymentId)
                .stream()
                .findFirst();
    }

    public PageResponse<PaymentResponse> search(
            String keyword, PaymentStatus status, YearMonth month, Long tutorId, PayerType payerType,
            boolean overdue, int page, int size) {
        return search(keyword, status == null ? null : List.of(status), month, tutorId, payerType, overdue, page, size);
    }

    /**
     * Lọc theo nhiều trạng thái cùng lúc (IN), dùng khi tab hiển thị gộp nhiều trạng thái nội bộ.
     * {@code overdue} chỉ lấy khoản chưa thanh toán đã qua hạn nộp (theo ngày giờ Việt Nam).
     * Kết quả xếp khoản quá hạn trước, rồi khoản chưa thanh toán theo hạn nộp gần nhất, rồi mới nhất.
     */
    public PageResponse<PaymentResponse> search(
            String keyword, List<PaymentStatus> statuses, YearMonth month, Long tutorId, PayerType payerType,
            boolean overdue, int page, int size) {
        return search(keyword, statuses, month, tutorId, payerType, overdue, null, null, false, page, size);
    }

    /**
     * Bản đầy đủ: thêm khoảng ngày thu tiền [paidFrom, paidTo] theo giờ Việt Nam.
     * {@code byPayer}: từ khoá là SĐT thì chỉ so với SĐT của người phải đóng khoản đó.
     */
    public PageResponse<PaymentResponse> search(
            String keyword, List<PaymentStatus> statuses, YearMonth month, Long tutorId, PayerType payerType,
            boolean overdue, LocalDate paidFrom, LocalDate paidTo, boolean byPayer, int page, int size) {
        LocalDate today = LocalDate.now(VN_ZONE);
        List<Object> params = new ArrayList<>();
        String where = buildWhere(
                keyword, statuses, month, tutorId, payerType, overdue, paidFrom, paidTo, byPayer, params);
        String orderBy =
                """
                 ORDER BY CASE WHEN p.status = 'UNPAID' AND p.due_date < ? THEN 0
                               WHEN p.status = 'UNPAID' THEN 1 ELSE 2 END,
                          CASE WHEN p.status = 'UNPAID' THEN p.due_date END ASC NULLS LAST,
                          p.paid_at DESC NULLS LAST, p.created_at DESC, p.id DESC
                """;

        Long total = jdbcTemplate.queryForObject("SELECT COUNT(*) " + FROM_JOINS + where, Long.class, params.toArray());

        List<Object> pageParams = new ArrayList<>(params);
        pageParams.add(today);
        pageParams.add(size);
        pageParams.add((long) page * size);
        List<PaymentResponse> items = jdbcTemplate.query(
                SELECT_COLUMNS + FROM_JOINS + where + orderBy + " LIMIT ? OFFSET ?",
                (rs, i) -> mapRow(rs),
                pageParams.toArray());

        return PageResponse.of(items, page, size, total == null ? 0 : total);
    }

    /** Tổng tiền của các khoản khớp bộ lọc (dùng cho doanh thu và số tiền đang chờ thu). */
    public BigDecimal sumAmount(String keyword, PaymentStatus status, LocalDate paidFrom, LocalDate paidTo) {
        List<Object> params = new ArrayList<>();
        String where = buildWhere(keyword, List.of(status), null, null, null, false, paidFrom, paidTo, true, params);
        return jdbcTemplate.queryForObject(
                "SELECT COALESCE(SUM(p.amount), 0) " + FROM_JOINS + where, BigDecimal.class, params.toArray());
    }

    /** Chỉ lấy giao dịch đã nhận tiền (bỏ mã QR hết hạn, huỷ, đang chờ), cũ nhất đứng trước. */
    public List<PaymentTransferResponse> findTransfers(List<Long> paymentIds) {
        if (paymentIds.isEmpty()) return List.of();
        String placeholders = String.join(",", java.util.Collections.nCopies(paymentIds.size(), "?"));
        return jdbcTemplate.query(
                """
                SELECT id, payment_id, received_amount, status, anomaly_note,
                       COALESCE(paid_at, notified_at, created_at) AS received_at
                FROM payment_transactions
                WHERE received_amount IS NOT NULL AND payment_id IN (%s)
                ORDER BY received_at, id
                """.formatted(placeholders),
                (rs, i) -> new PaymentTransferResponse(
                        rs.getLong("id"),
                        rs.getLong("payment_id"),
                        rs.getBigDecimal("received_amount"),
                        rs.getString("status"),
                        rs.getString("anomaly_note"),
                        rs.getObject("received_at", OffsetDateTime.class)),
                paymentIds.toArray());
    }

    private String buildWhere(
            String keyword, List<PaymentStatus> statuses, YearMonth month, Long tutorId, PayerType payerType,
            boolean overdue, LocalDate paidFrom, LocalDate paidTo, boolean byPayer, List<Object> params) {
        List<String> conditions = new ArrayList<>();
        // Học phí phụ huynh chưa được yêu cầu đóng (chưa có số tiền) thì chưa phải khoản thu.
        conditions.add("p.amount IS NOT NULL");
        if (payerType != null) {
            conditions.add("p.payer_type = ?");
            params.add(payerType.name());
        }

        if (keyword != null && !keyword.isBlank()) {
            String trimmed = keyword.trim();
            String like = "%" + trimmed.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
            String phone = normalizePhone(trimmed);
            String phoneLike = phone == null ? like : "%" + phone + "%";
            if (byPayer && phone != null) {
                conditions.add(
                        """
                        (CAST(c.id AS TEXT) = ? OR (p.payer_type = 'PARENT' AND pa.phone LIKE ?)
                         OR (p.payer_type = 'TUTOR' AND tu.phone LIKE ?))
                        """);
            } else {
                conditions.add(
                        """
                        (CAST(c.id AS TEXT) = ? OR unaccent(tu.full_name) ILIKE unaccent(?) ESCAPE '\\'
                         OR pa.phone LIKE ? ESCAPE '\\' OR tu.phone LIKE ? ESCAPE '\\')
                        """);
            }
            params.add(trimmed);
            if (!(byPayer && phone != null)) params.add(like);
            params.add(phoneLike);
            params.add(phoneLike);
        }
        if (statuses != null && !statuses.isEmpty()) {
            String placeholders = statuses.stream().map(s -> "?").reduce((a, b) -> a + "," + b).orElse("");
            conditions.add("p.status IN (" + placeholders + ")");
            statuses.forEach(s -> params.add(s.name()));
        }
        if (month != null) {
            conditions.add("p.created_at >= ? AND p.created_at < ?");
            params.add(month.atDay(1).atStartOfDay(VN_ZONE).toOffsetDateTime());
            params.add(month.plusMonths(1).atDay(1).atStartOfDay(VN_ZONE).toOffsetDateTime());
        }
        if (tutorId != null) {
            conditions.add("c.tutor_id = ?");
            params.add(tutorId);
        }
        if (overdue) {
            conditions.add("p.status = 'UNPAID' AND p.due_date < ?");
            params.add(LocalDate.now(VN_ZONE));
        }
        if (paidFrom != null) {
            conditions.add("p.paid_at >= ?");
            params.add(paidFrom.atStartOfDay(VN_ZONE).toOffsetDateTime());
        }
        if (paidTo != null) {
            conditions.add("p.paid_at < ?");
            params.add(paidTo.plusDays(1).atStartOfDay(VN_ZONE).toOffsetDateTime());
        }
        return " WHERE " + String.join(" AND ", conditions);
    }

    /** "0988 000.022" hay "+84988000022" -> "0988000022"; null khi từ khoá không phải số điện thoại. */
    static String normalizePhone(String keyword) {
        String compact = keyword.replaceAll("[\\s.()-]", "");
        if (!compact.matches("\\+?\\d+")) return null;
        if (compact.startsWith("+84")) return "0" + compact.substring(3);
        return compact.replace("+", "");
    }

    /** Bản tạm: ghi thẳng bảng notifications, sẽ thay bằng NotificationService (T8-A1). */
    public void notifyUser(Long userId, String title, String content, Long paymentId) {
        jdbcTemplate.update(
                """
                INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
                VALUES (?, ?, ?, 'PAYMENT', ?)
                """,
                userId,
                title,
                content,
                paymentId);
    }

    public void notifyRole(String role, String title, String content, Long paymentId) {
        jdbcTemplate.update(
                """
                INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
                SELECT id, ?, ?, 'PAYMENT', ? FROM users WHERE role = ? AND status = 'ACTIVE'
                """,
                title,
                content,
                paymentId,
                role);
    }

    private static PaymentResponse mapRow(ResultSet rs) throws SQLException {
        PaymentStatus status = PaymentStatus.valueOf(rs.getString("status"));
        String method = rs.getString("payment_method");
        return PaymentResponse.builder()
                .id(rs.getLong("id"))
                .classId(rs.getLong("class_id"))
                .className(rs.getString("class_name"))
                .teachingMode(rs.getString("teaching_mode"))
                .activeFrom(rs.getObject("active_from", LocalDate.class))
                .tutorId(rs.getLong("tutor_id"))
                .tutorName(rs.getString("tutor_name"))
                .tutorPhone(rs.getString("tutor_phone"))
                .studentName(rs.getString("student_name"))
                .parentName(rs.getString("parent_name"))
                .parentPhone(rs.getString("parent_phone"))
                .contactLocked(rs.getBoolean("contact_locked"))
                .payerType(PayerType.valueOf(rs.getString("payer_type")))
                .feePercentage(rs.getBigDecimal("fee_percentage"))
                .pricePerSession(rs.getBigDecimal("price_per_session"))
                .slotsPerWeek(rs.getLong("slots_per_week"))
                .amount(rs.getBigDecimal("amount"))
                .paymentMethod(method == null ? null : PaymentMethod.valueOf(method))
                .status(status)
                .dueDate(rs.getObject("due_date", LocalDate.class))
                .paidAt(rs.getObject("paid_at", OffsetDateTime.class))
                .paidTransactionId(rs.getObject("paid_transaction_id", Long.class))
                .createdAt(rs.getObject("created_at", OffsetDateTime.class))
                .build();
    }
}
