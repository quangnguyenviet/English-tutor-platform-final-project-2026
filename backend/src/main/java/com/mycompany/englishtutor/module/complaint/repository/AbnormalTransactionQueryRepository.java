package com.mycompany.englishtutor.module.complaint.repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import com.mycompany.englishtutor.module.complaint.api.response.AbnormalClassResponse;
import com.mycompany.englishtutor.module.complaint.api.response.AbnormalClassResponse.BankAccount;
import com.mycompany.englishtutor.module.complaint.api.response.AbnormalClassResponse.Party;
import com.mycompany.englishtutor.module.complaint.api.response.AbnormalResponse;
import com.mycompany.englishtutor.module.complaint.domain.enums.AbnormalStatus;
import com.mycompany.englishtutor.shared.api.PageResponse;

import lombok.RequiredArgsConstructor;

/** Truy vấn đọc cho đơn giao dịch bất thường. */
@Repository
@RequiredArgsConstructor
public class AbnormalTransactionQueryRepository {

    private static final String SELECT = """
            SELECT a.*, c.class_name, su.full_name AS student_name,
                   cu.full_name AS created_by_name, vu.full_name AS verified_by_name,
                   d.reject_reason AS refund_reject_reason, d.proof_url AS refund_proof_url,
                   CASE WHEN d.status = 'PAID' THEN d.processed_at END AS refunded_at
            FROM abnormal_transactions a
            JOIN classes c ON c.id = a.class_id
            LEFT JOIN users su ON su.id = c.student_id
            JOIN users cu ON cu.id = a.created_by
            LEFT JOIN users vu ON vu.id = a.verified_by
            LEFT JOIN disbursements d ON d.id =
                (SELECT MAX(x.id) FROM disbursements x WHERE x.abnormal_transaction_id = a.id)
            """;

    private static final String CLASS_SELECT = """
            SELECT c.id, c.class_name, c.status, c.tutor_id, su.full_name AS student_name,
                   pa.id AS parent_id, pa.full_name AS parent_name, pa.phone AS parent_phone,
                   tu.full_name AS tutor_name, tu.phone AS tutor_phone,
                   t.bank_account_name, t.bank_name, t.bank_account_number
            FROM classes c
            JOIN users su ON su.id = c.student_id
            LEFT JOIN students st ON st.id = c.student_id
            LEFT JOIN parents pa ON pa.id = st.parent_id
            LEFT JOIN users tu ON tu.id = c.tutor_id
            LEFT JOIN tutors t ON t.id = c.tutor_id
            """;

    private final JdbcTemplate jdbcTemplate;

    public static String code(Long id) {
        return "BT-" + id;
    }

    public PageResponse<AbnormalResponse> search(List<AbnormalStatus> statuses, int page, int size) {
        List<Object> params = new ArrayList<>();
        String where = "";
        if (statuses != null && !statuses.isEmpty()) {
            where = " WHERE a.status IN (" + String.join(",", statuses.stream().map(s -> "?").toList()) + ")";
            statuses.forEach(s -> params.add(s.name()));
        }
        Long total = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM abnormal_transactions a" + where, Long.class, params.toArray());
        params.add(size);
        params.add((long) page * size);
        List<AbnormalResponse> items = jdbcTemplate.query(
                SELECT + where + " ORDER BY a.id DESC LIMIT ? OFFSET ?", (rs, i) -> map(rs), params.toArray());
        return PageResponse.of(items, page, size, total == null ? 0 : total);
    }

    public Map<String, Long> counts() {
        Map<String, Long> counts = new LinkedHashMap<>();
        for (AbnormalStatus status : AbnormalStatus.values()) {
            counts.put(status.name(), 0L);
        }
        jdbcTemplate.query("SELECT status, COUNT(*) AS total FROM abnormal_transactions GROUP BY status",
                rs -> {
                    counts.put(rs.getString("status"), rs.getLong("total"));
                });
        return counts;
    }

    public Optional<AbnormalResponse> findById(Long id) {
        return jdbcTemplate.query(SELECT + " WHERE a.id = ?", (rs, i) -> map(rs), id).stream().findFirst();
    }

    /** Lớp (mọi trạng thái) có phụ huynh hoặc gia sư khớp số điện thoại. */
    public List<AbnormalClassResponse> findClassesByPhone(String digits) {
        String pattern = "%" + digits + "%";
        return jdbcTemplate.query(
                CLASS_SELECT + """
                        WHERE REPLACE(COALESCE(pa.phone, ''), ' ', '') LIKE ?
                           OR REPLACE(COALESCE(tu.phone, ''), ' ', '') LIKE ?
                        ORDER BY c.id DESC LIMIT 30
                        """,
                (rs, i) -> mapClass(rs), pattern, pattern);
    }

    public Optional<AbnormalClassResponse> findClass(Long classId) {
        return jdbcTemplate.query(CLASS_SELECT + " WHERE c.id = ?", (rs, i) -> mapClass(rs), classId)
                .stream().findFirst();
    }

    /** Tài khoản phụ huynh đã từng nhận hoàn tiền, mới nhất trước. */
    private List<BankAccount> parentAccounts(long parentId) {
        return jdbcTemplate.query(
                """
                SELECT d.recipient_name, d.bank_name, d.bank_account_number
                FROM disbursements d
                LEFT JOIN complaints k ON k.id = d.complaint_id
                LEFT JOIN abnormal_transactions a ON a.id = d.abnormal_transaction_id
                JOIN classes c ON c.id = COALESCE(k.class_id, a.class_id)
                JOIN students st ON st.id = c.student_id
                WHERE st.parent_id = ?
                  AND (d.type = 'PARENT_REFUND' OR (d.type = 'ABNORMAL_REFUND' AND a.requester_role = 'PARENT'))
                  AND d.status <> 'REJECTED'
                GROUP BY d.recipient_name, d.bank_name, d.bank_account_number
                ORDER BY MAX(d.id) DESC LIMIT 3
                """,
                (rs, i) -> new BankAccount(
                        rs.getString("recipient_name"), rs.getString("bank_name"), rs.getString("bank_account_number")),
                parentId);
    }

    private AbnormalClassResponse mapClass(ResultSet rs) throws SQLException {
        long parentId = rs.getLong("parent_id");
        Party parent = rs.wasNull() ? null
                : new Party(rs.getString("parent_name"), rs.getString("parent_phone"), parentAccounts(parentId));
        Party tutor = null;
        if (rs.getString("tutor_name") != null) {
            String number = rs.getString("bank_account_number");
            String bank = rs.getString("bank_name");
            List<BankAccount> accounts = number == null || bank == null ? List.of()
                    : List.of(new BankAccount(rs.getString("bank_account_name"), bank, number));
            tutor = new Party(rs.getString("tutor_name"), rs.getString("tutor_phone"), accounts);
        }
        return new AbnormalClassResponse(rs.getLong("id"), rs.getString("class_name"), rs.getString("status"),
                rs.getString("student_name"), parent, tutor);
    }

    private static AbnormalResponse map(ResultSet rs) throws SQLException {
        long id = rs.getLong("id");
        return AbnormalResponse.builder()
                .id(id)
                .code(code(id))
                .status(rs.getString("status"))
                .classId(rs.getLong("class_id"))
                .className(rs.getString("class_name"))
                .studentName(rs.getString("student_name"))
                .requesterRole(rs.getString("requester_role"))
                .requesterName(rs.getString("requester_name"))
                .requesterPhone(rs.getString("requester_phone"))
                .amount(rs.getBigDecimal("amount"))
                .reason(rs.getString("reason"))
                .recipientName(rs.getString("recipient_name"))
                .bankName(rs.getString("bank_name"))
                .bankAccountNumber(rs.getString("bank_account_number"))
                .verifyProofUrl(rs.getString("verify_proof_url"))
                .rejectReason(rs.getString("reject_reason"))
                .createdByName(rs.getString("created_by_name"))
                .createdAt(rs.getObject("created_at", OffsetDateTime.class))
                .verifiedByName(rs.getString("verified_by_name"))
                .verifiedAt(rs.getObject("verified_at", OffsetDateTime.class))
                .refundRejectReason(rs.getString("refund_reject_reason"))
                .refundProofUrl(rs.getString("refund_proof_url"))
                .refundedAt(rs.getObject("refunded_at", OffsetDateTime.class))
                .build();
    }
}
