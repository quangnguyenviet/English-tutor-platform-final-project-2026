package com.mycompany.englishtutor.module.matching.service;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.messaging.config.MessagingProperties;

import lombok.extern.slf4j.Slf4j;

/** Nhắc Quản trị viên (một lần mỗi đơn) khi đơn chưa có nhân viên hỗ trợ nhận quá ngưỡng phút cấu hình. */
@Slf4j
@Component
public class UnassignedClassRequestReminderJob {

    private final JdbcTemplate jdbcTemplate;
    private final MatchingLifecycleSupport lifecycle;
    private final MessagingProperties properties;
    private final int remindMinutes;

    public UnassignedClassRequestReminderJob(
            JdbcTemplate jdbcTemplate,
            MatchingLifecycleSupport lifecycle,
            MessagingProperties properties,
            @Value("${app.class-request.unassigned-remind-minutes:30}") int remindMinutes) {
        this.jdbcTemplate = jdbcTemplate;
        this.lifecycle = lifecycle;
        this.properties = properties;
        this.remindMinutes = remindMinutes;
    }

    /** Chạy nền mỗi 60 giây (sau lần khởi động 45 giây); bật/tắt bằng cấu hình jobs-enabled. */
    @Scheduled(fixedDelay = 60_000L, initialDelay = 45_000L)
    public void remindScheduled() {
        if (properties.isJobsEnabled()) {
            remind();
        }
    }

    /**
     * Một câu UPDATE ... RETURNING vừa đánh dấu đã nhắc vừa lấy danh sách đơn: chỉ đơn NEW, chưa có người phụ trách,
     * chưa nhắc lần nào và đã chờ quá ngưỡng (mặc định 30 phút). Cờ {@code unassigned_reminded_at} bảo đảm mỗi đơn chỉ nhắc một lần.
     * Rồi báo tất cả Quản trị viên. Trả về số đơn vừa nhắc.
     */
    @Transactional
    public int remind() {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                UPDATE class_requests cr SET unassigned_reminded_at = NOW()
                WHERE cr.assigned_staff_id IS NULL AND cr.status = 'NEW' AND cr.unassigned_reminded_at IS NULL
                  AND cr.created_at < NOW() - make_interval(mins => ?)
                RETURNING cr.id, COALESCE((SELECT p.full_name FROM parents p WHERE p.id = cr.parent_id), cr.contact_name) AS name
                """,
                remindMinutes);
        for (Map<String, Object> row : rows) {
            Long id = ((Number) row.get("id")).longValue();
            lifecycle.notifyAdmins(
                    "Đơn chưa có nhân viên hỗ trợ nhận",
                    "Đơn của " + row.get("name") + " đã chờ quá " + remindMinutes
                            + " phút mà chưa có nhân viên hỗ trợ nhận xử lý. Hãy kiểm tra hoặc phân công.",
                    "CLASS_REQUEST", id);
        }
        return rows.size();
    }
}
