package com.mycompany.englishtutor.module.complaint.repository;

import java.math.BigDecimal;
import java.util.Optional;

import com.mycompany.englishtutor.module.complaint.service.ComplaintService;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Ghi các khoản tiền phát sinh khi giải quyết khiếu nại: công gia sư và phí nhận lớp. */
@Repository
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class SettlementRepository {

    JdbcTemplate jdbcTemplate;

    /** Trạng thái khoản chi công gắn với khoản học phí phụ huynh, null khi chưa có. */
    public Optional<String> findPayoutStatus(Long parentPaymentId) {
        return jdbcTemplate.queryForList(
                        "SELECT status FROM disbursements WHERE payment_id = ? AND type = 'TUTOR_PAYOUT'", String.class, parentPaymentId)
                .stream().findFirst();
    }

    /**
     * Đặt công gia sư theo khiếu nại khi phụ huynh đã đóng: sửa khoản chưa chi (hoặc tạo nếu chưa có), đến hạn ngay,
     * gắn với đơn để Kế toán chi đúng số đã tính. Công bằng 0 thì xóa khoản chưa chi.
     */
    public void setComplaintPayout(Long parentPaymentId, BigDecimal amount, Long complaintId,
            ComplaintService.BankInfo bank) {
        if (amount.signum() <= 0) {
            deletePendingPayout(parentPaymentId);
            return;
        }
        jdbcTemplate.update(
                """
                INSERT INTO disbursements (payment_id, complaint_id, type, amount, due_date,
                                           recipient_name, bank_name, bank_account_number)
                VALUES (?, ?, 'TUTOR_PAYOUT', ?, CURRENT_DATE, ?, ?, ?)
                ON CONFLICT (payment_id, type) WHERE status IN ('PENDING', 'PAID') DO UPDATE
                SET amount = EXCLUDED.amount, due_date = EXCLUDED.due_date, complaint_id = EXCLUDED.complaint_id,
                    recipient_name = EXCLUDED.recipient_name, bank_name = EXCLUDED.bank_name,
                    bank_account_number = EXCLUDED.bank_account_number, updated_at = NOW()
                WHERE disbursements.status = 'PENDING'
                """,
                parentPaymentId, complaintId, amount,
                bank == null ? null : bank.recipientName().trim(),
                bank == null ? null : bank.bankName().trim(),
                bank == null ? null : bank.bankAccountNumber().trim());
    }

    /**
     * Phụ huynh chưa đóng: chỉ đổi số công gia sư theo học phí đã tính lại, chưa gắn với đơn vì chưa có gì để chi.
     * Công bằng 0 thì xóa khoản chưa chi.
     */
    public void setPendingPayoutAmount(Long parentPaymentId, BigDecimal amount) {
        if (amount.signum() <= 0) {
            deletePendingPayout(parentPaymentId);
            return;
        }
        jdbcTemplate.update(
                """
                UPDATE disbursements SET amount = ?, updated_at = NOW()
                WHERE payment_id = ? AND type = 'TUTOR_PAYOUT' AND status = 'PENDING'
                """,
                amount, parentPaymentId);
    }

    private void deletePendingPayout(Long parentPaymentId) {
        jdbcTemplate.update(
                "DELETE FROM disbursements WHERE payment_id = ? AND type = 'TUTOR_PAYOUT' AND status = 'PENDING'",
                parentPaymentId);
    }

    /** Khóa tài khoản gia sư: không đăng nhập được và ẩn khỏi danh sách. */
    public void lockTutor(Long tutorId) {
        jdbcTemplate.update("UPDATE users SET status = 'INACTIVE', updated_at = NOW() WHERE id = ?", tutorId);
        jdbcTemplate.update("UPDATE tutors SET profile_status = 'INACTIVE', updated_at = NOW() WHERE id = ?", tutorId);
    }

    public boolean isTutorLocked(Long tutorId) {
        return tutorId != null && jdbcTemplate.queryForList(
                "SELECT status FROM users WHERE id = ?", String.class, tutorId)
                .stream().anyMatch(s -> !"ACTIVE".equals(s));
    }

    /** Các lớp đang dạy thử hoặc chính thức khác của gia sư. */
    public java.util.List<com.mycompany.englishtutor.module.complaint.api.response.TutorClassLineResponse>
            findOtherOpenClasses(Long tutorId, Long excludeClassId) {
        return jdbcTemplate.query(
                """
                SELECT id, class_name, status FROM classes
                WHERE tutor_id = ? AND id <> ? AND status IN ('TRIAL', 'ACTIVE') ORDER BY id
                """,
                (rs, i) -> com.mycompany.englishtutor.module.complaint.api.response.TutorClassLineResponse.builder()
                        .classId(rs.getLong("id")).className(rs.getString("class_name"))
                        .status(rs.getString("status")).build(),
                tutorId, excludeClassId);
    }

    /** Đổi số tiền phí nhận lớp gia sư chưa nộp theo số buổi đã dạy. */
    public void setUnpaidPaymentAmount(Long paymentId, BigDecimal amount) {
        jdbcTemplate.update(
                "UPDATE payments SET amount = ?, updated_at = NOW() WHERE id = ? AND status <> 'PAID'",
                amount, paymentId);
    }
}
