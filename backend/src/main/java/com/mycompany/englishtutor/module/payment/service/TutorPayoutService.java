package com.mycompany.englishtutor.module.payment.service;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Duration;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.complaint.service.ComplaintSettlementCloser;
import com.mycompany.englishtutor.module.payment.api.response.TutorPayoutResponse;
import com.mycompany.englishtutor.module.payment.config.PaymentProperties;
import com.mycompany.englishtutor.module.tutor.service.StorageService;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.RequiredArgsConstructor;

/** Kế toán chuyển cho gia sư phần học phí tháng đầu sau khi trừ phí nhận lớp. */
@Service
@RequiredArgsConstructor
public class TutorPayoutService {
    private static final String PROOF_FOLDER = "payouts/proofs";

    private static final String SELECT = """
            SELECT o.id, c.id AS class_id, c.class_name, u.full_name AS tutor_name,
                   p.amount AS collected, p.fee_percentage, (p.status = 'PAID') AS parent_paid,
                   CASE WHEN o.complaint_id IS NOT NULL THEN o.amount
                        ELSE GREATEST(o.amount - COALESCE((SELECT SUM(r.paid_amount) FROM disbursements r
                                                 WHERE r.payment_id = p.id AND r.type <> 'TUTOR_PAYOUT'
                                                   AND r.status = 'PAID'), 0), 0) END AS payable,
                   (o.complaint_id IS NULL
                    AND EXISTS (SELECT 1 FROM disbursements r WHERE r.payment_id = p.id
                                AND r.type <> 'TUTOR_PAYOUT' AND r.status = 'PENDING')) AS refund_pending,
                   o.complaint_id, o.due_date, o.status, o.paid_amount,
                   COALESCE(o.recipient_name, t.bank_account_name) AS recipient_name,
                   COALESCE(o.bank_name, t.bank_name) AS bank_name,
                   COALESCE(o.bank_account_number, t.bank_account_number) AS bank_account_number,
                   o.proof_url, o.processed_at AS paid_at
            FROM disbursements o
            JOIN payments p ON p.id = o.payment_id AND o.type = 'TUTOR_PAYOUT'
            JOIN classes c ON c.id = p.class_id
            JOIN users u ON u.id = c.tutor_id
            LEFT JOIN tutors t ON t.id = c.tutor_id
            """;

    private final JdbcTemplate jdbcTemplate;
    private final StorageService storageService;
    private final PaymentProperties fileProperties;
    private final AuditLogService auditLogService;
    private final ComplaintSettlementCloser settlementCloser;

    @Transactional(readOnly = true)
    public List<TutorPayoutResponse> list(String status) {
        return jdbcTemplate.query(SELECT + " WHERE o.status = ? ORDER BY o.due_date, o.id",
                (rs, i) -> map(rs), "PAID".equals(status) ? "PAID" : "PENDING");
    }

    @Transactional(readOnly = true)
    public List<TutorPayoutResponse> listForTutor(Long tutorId) {
        return jdbcTemplate.query(SELECT + " WHERE c.tutor_id = ? ORDER BY o.id DESC", (rs, i) -> map(rs), tutorId);
    }

    /**
     * Kế toán đã chuyển khoản ngoài hệ thống rồi nộp biên lai. Khoản thường chỉ chi khi hết tháng đầu và không còn
     * chờ hoàn tiền; khoản theo khiếu nại chi đúng số đã tính, không phải chờ.
     */
    @Transactional
    public TutorPayoutResponse pay(Long id, String recipientName, String bankName, String accountNumber,
            MultipartFile file, Long actorId) {
        if (isBlank(recipientName) || isBlank(bankName) || isBlank(accountNumber))
            throw new AppException(ErrorCode.PAYOUT_BANK_REQUIRED);
        if (file == null || file.isEmpty()) throw new AppException(ErrorCode.PAYMENT_PROOF_REQUIRED);
        if (file.getSize() > fileProperties.getProofMaxBytes()) throw new AppException(ErrorCode.FILE_TOO_LARGE);
        if (file.getContentType() == null || !fileProperties.getProofAllowedTypes().contains(file.getContentType()))
            throw new AppException(ErrorCode.FILE_INVALID_TYPE);

        // Khóa khoản chi rồi khoản thu, để hoàn tiền (khóa khoản thu) không chạy chen giữa.
        List<Map<String, Object>> locked = jdbcTemplate.queryForList(
                """
                SELECT o.payment_id, c.tutor_id FROM disbursements o
                JOIN payments p ON p.id = o.payment_id
                JOIN classes c ON c.id = p.class_id
                WHERE o.id = ? AND o.type = 'TUTOR_PAYOUT' FOR UPDATE OF o
                """, id);
        if (locked.isEmpty()) throw new AppException(ErrorCode.PAYOUT_NOT_FOUND);
        jdbcTemplate.queryForList("SELECT id FROM payments WHERE id = ? FOR UPDATE", locked.get(0).get("payment_id"));
        TutorPayoutResponse payout = find(id);
        if (!"PENDING".equals(payout.getStatus()) || !payout.isDue() || payout.isRefundPending() || !payout.isParentPaid())
            throw new AppException(ErrorCode.PAYOUT_NOT_READY);

        String proofUrl = storageService.uploadFile(PROOF_FOLDER, file);
        jdbcTemplate.update(
                """
                UPDATE disbursements SET status = 'PAID', paid_amount = ?, recipient_name = ?, bank_name = ?,
                    bank_account_number = ?, proof_url = ?, processed_by = ?, processed_at = NOW(), updated_at = NOW()
                WHERE id = ?
                """,
                payout.getPayableAmount(), recipientName.strip(), bankName.strip(), accountNumber.strip(),
                proofUrl, actorId, id);
        auditLogService.log(actorId, "PAY_TUTOR_PAYOUT", "TUTOR_PAYOUT", id,
                Map.of("amount", payout.getPayableAmount()), null);
        if (payout.getComplaintId() != null) {
            settlementCloser.closeIfSettled(payout.getComplaintId(), actorId);
        }
        jdbcTemplate.update(
                """
                INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
                VALUES (?, 'Trung tâm đã chuyển học phí tháng đầu', ?, 'TUTOR_PAYOUT', ?)
                """,
                locked.get(0).get("tutor_id"),
                "Đã chuyển học phí tháng đầu của lớp " + payout.getClassName() + " vào tài khoản của bạn.", id);
        return find(id);
    }

    private TutorPayoutResponse find(Long id) {
        return jdbcTemplate.query(SELECT + " WHERE o.id = ?", (rs, i) -> map(rs), id).stream()
                .findFirst().orElseThrow(() -> new AppException(ErrorCode.PAYOUT_NOT_FOUND));
    }

    private TutorPayoutResponse map(ResultSet rs) throws SQLException {
        String status = rs.getString("status");
        LocalDate dueDate = rs.getObject("due_date", LocalDate.class);
        BigDecimal paidAmount = rs.getBigDecimal("paid_amount");
        String proof = rs.getString("proof_url");
        return TutorPayoutResponse.builder()
                .id(rs.getLong("id"))
                .complaintId((Long) rs.getObject("complaint_id"))
                .classId(rs.getLong("class_id"))
                .className(rs.getString("class_name"))
                .tutorName(rs.getString("tutor_name"))
                .collectedAmount(rs.getBigDecimal("collected"))
                .feePercentage(rs.getBigDecimal("fee_percentage"))
                .payableAmount(paidAmount != null ? paidAmount : rs.getBigDecimal("payable"))
                .dueDate(dueDate)
                .due(!dueDate.isAfter(LocalDate.now()))
                .refundPending(rs.getBoolean("refund_pending"))
                .parentPaid(rs.getBoolean("parent_paid"))
                .status(status)
                .recipientName(rs.getString("recipient_name"))
                .bankName(rs.getString("bank_name"))
                .bankAccountNumber(rs.getString("bank_account_number"))
                .proofUrl(proof == null ? null
                        : storageService.presignedUrl(proof, Duration.ofSeconds(fileProperties.getProofLinkTtlSeconds())))
                .paidAt(rs.getObject("paid_at", OffsetDateTime.class))
                .build();
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
