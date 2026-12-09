package com.mycompany.englishtutor.module.complaint.service;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

/** Đóng đơn khiếu nại khi mọi khoản Kế toán phải chuyển (hoàn phụ huynh, hoàn phí, chi công) đã xong. */
@Component
@RequiredArgsConstructor
public class ComplaintSettlementCloser {

    private final JdbcTemplate jdbcTemplate;

    /** Chuyển {@code PROCESSING → RESOLVED} nếu không còn khoản nào chờ chuyển; trả về true khi đã đóng. */
    public boolean closeIfSettled(Long complaintId, Long actorId) {
        return jdbcTemplate.update(
                """
                UPDATE complaints SET status = 'RESOLVED', resolved_by = ?, resolved_at = NOW(), updated_at = NOW()
                WHERE id = ? AND status = 'PROCESSING'
                  AND NOT EXISTS (SELECT 1 FROM refunds r WHERE r.complaint_id = complaints.id AND r.status = 'PENDING')
                  AND NOT EXISTS (SELECT 1 FROM tutor_payouts o WHERE o.complaint_id = complaints.id AND o.status = 'PENDING')
                """,
                actorId, complaintId) > 0;
    }
}
