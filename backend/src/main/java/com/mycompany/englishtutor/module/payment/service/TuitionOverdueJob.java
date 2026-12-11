package com.mycompany.englishtutor.module.payment.service;

import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.matching.service.MatchingLifecycleSupport;
import com.mycompany.englishtutor.module.messaging.config.MessagingProperties;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Khóa lớp Online còn chính thức mà phụ huynh quá hạn đóng học phí tháng đầu (7 ngày kể từ lúc mở lớp).
 * Phụ huynh đóng đủ về sau thì {@code PaymentService.markPaid} mở lại lớp.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class TuitionOverdueJob {

    private final JdbcTemplate jdbcTemplate;
    private final MatchingLifecycleSupport lifecycle;
    private final MessagingProperties properties;

    @Scheduled(cron = "0 5 0 * * *", zone = "Asia/Ho_Chi_Minh")
    public void lockScheduled() {
        if (properties.isJobsEnabled()) {
            lockOverdueClasses();
        }
    }

    /** Trả về số lớp vừa bị khóa. */
    @Transactional
    public int lockOverdueClasses() {
        List<Map<String, Object>> locked = jdbcTemplate.queryForList(
                """
                UPDATE classes c SET status = 'LOCKED', updated_at = NOW()
                WHERE c.status = 'ACTIVE'
                  AND EXISTS (SELECT 1 FROM payments p
                              WHERE p.class_id = c.id AND p.payer_type = 'PARENT'
                                AND p.status NOT IN ('PAID', 'CANCELLED')
                                AND p.due_date IS NOT NULL AND p.due_date < CURRENT_DATE)
                RETURNING c.id, c.class_name, c.tutor_id, c.student_id
                """);
        for (Map<String, Object> row : locked) {
            Long classId = ((Number) row.get("id")).longValue();
            String name = String.valueOf(row.get("class_name"));
            lifecycle.notifyUser(((Number) row.get("student_id")).longValue(), "Lớp học bị khóa",
                    "Lớp " + name + " bị khóa vì chưa đóng học phí tháng đầu đúng hạn. Đóng học phí để mở lại lớp.",
                    "CLASS", classId);
            lifecycle.notifyUser(((Number) row.get("tutor_id")).longValue(), "Lớp học bị khóa",
                    "Lớp " + name + " tạm khóa vì phụ huynh chưa đóng học phí đúng hạn.", "CLASS", classId);
            lifecycle.notifyReceptionists("Lớp bị khóa do quá hạn học phí",
                    "Lớp " + name + " bị khóa vì phụ huynh chưa đóng học phí tháng đầu đúng hạn.", "CLASS", classId);
        }
        if (!locked.isEmpty()) {
            log.info("Đã khóa {} lớp quá hạn đóng học phí", locked.size());
        }
        return locked.size();
    }
}
