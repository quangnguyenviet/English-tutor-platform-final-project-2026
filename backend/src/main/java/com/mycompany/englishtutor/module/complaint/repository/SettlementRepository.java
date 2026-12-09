package com.mycompany.englishtutor.module.complaint.repository;

import java.math.BigDecimal;
import java.util.Optional;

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
                        "SELECT status FROM tutor_payouts WHERE payment_id = ?", String.class, parentPaymentId)
                .stream().findFirst();
    }

    /**
     * Đặt công gia sư theo khiếu nại: tạo mới hoặc ghi đè khoản chưa chi, đến hạn ngay.
     * Công bằng 0 thì xóa khoản chưa chi.
     */
    public void setComplaintPayout(Long parentPaymentId, Long tutorId, BigDecimal amount, Long complaintId) {
        if (amount.signum() <= 0) {
            jdbcTemplate.update(
                    "DELETE FROM tutor_payouts WHERE payment_id = ? AND status = 'PENDING'", parentPaymentId);
            return;
        }
        jdbcTemplate.update(
                """
                INSERT INTO tutor_payouts (payment_id, tutor_id, amount, due_date, complaint_id)
                VALUES (?, ?, ?, CURRENT_DATE, ?)
                ON CONFLICT (payment_id) DO UPDATE
                SET amount = EXCLUDED.amount, due_date = EXCLUDED.due_date, complaint_id = EXCLUDED.complaint_id
                WHERE tutor_payouts.status = 'PENDING'
                """,
                parentPaymentId, tutorId, amount, complaintId);
    }

    /** Đổi số tiền phí nhận lớp gia sư chưa nộp theo số buổi đã dạy. */
    public void setUnpaidPaymentAmount(Long paymentId, BigDecimal amount) {
        jdbcTemplate.update(
                "UPDATE payments SET amount = ?, updated_at = NOW() WHERE id = ? AND status <> 'PAID'",
                amount, paymentId);
    }
}
