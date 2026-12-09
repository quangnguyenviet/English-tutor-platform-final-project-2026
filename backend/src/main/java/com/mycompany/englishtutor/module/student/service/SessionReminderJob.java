package com.mycompany.englishtutor.module.student.service;

import java.time.LocalDate;
import java.time.ZoneId;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import lombok.RequiredArgsConstructor;

/** Từ 21:00 báo học sinh các ca học ngày mai: ca cố định, ca dời tới và ca thử; bỏ ca đã hủy hoặc dời đi. */
@Component
@RequiredArgsConstructor
public class SessionReminderJob {

    private static final String SQL =
            """
            WITH due AS (
                SELECT c.id AS class_id, c.student_id, c.class_name, s.start_time, s.end_time
                FROM classes c
                JOIN class_schedules s ON s.class_id = c.id
                WHERE c.status IN ('TRIAL', 'ACTIVE')
                  AND s.day_of_week = EXTRACT(ISODOW FROM CAST(:day AS date))
                  AND (s.valid_from IS NULL OR s.valid_from <= :day)
                  AND (s.valid_to IS NULL OR s.valid_to >= :day)
                  AND NOT EXISTS (SELECT 1 FROM schedule_exceptions e
                                  WHERE e.schedule_id = s.id AND e.exception_date = :day)
                UNION
                SELECT c.id, c.student_id, c.class_name,
                       COALESCE(e.new_start_time, s.start_time), COALESCE(e.new_end_time, s.end_time)
                FROM schedule_exceptions e
                JOIN class_schedules s ON s.id = e.schedule_id
                JOIN classes c ON c.id = e.class_id
                WHERE c.status IN ('TRIAL', 'ACTIVE') AND e.exception_type = 'RESCHEDULED' AND e.new_date = :day
                UNION
                SELECT c.id, c.student_id, c.class_name, c.trial_start_time, c.trial_end_time
                FROM classes c
                WHERE c.status = 'TRIAL' AND c.trial_date = :day AND c.trial_start_time IS NOT NULL
            ), message AS (
                SELECT student_id, class_id,
                       to_char(CAST(:day AS date), 'DD/MM') || ' ' || to_char(start_time, 'HH24:MI')
                           || ' · ' || class_name AS content
                FROM due
            )
            INSERT INTO notifications (user_id, title, content, link_entity_type, link_entity_id)
            SELECT m.student_id, 'Học ngày mai', m.content, 'CLASS_SCHEDULE', m.class_id
            FROM message m
            WHERE NOT EXISTS (SELECT 1 FROM notifications n
                              WHERE n.user_id = m.student_id AND n.link_entity_id = m.class_id
                                AND n.content = m.content)
            """;

    private final NamedParameterJdbcTemplate jdbc;

    /** Chạy lặp từ 21:00 đến 23:45 để máy chủ khởi động muộn vẫn gửi; điều kiện NOT EXISTS chặn gửi trùng. */
    @Scheduled(cron = "0 */15 21-23 * * *", zone = "Asia/Ho_Chi_Minh")
    public void remindTomorrow() {
        LocalDate tomorrow = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh")).plusDays(1);
        jdbc.update(SQL, new MapSqlParameterSource("day", tomorrow));
    }
}
