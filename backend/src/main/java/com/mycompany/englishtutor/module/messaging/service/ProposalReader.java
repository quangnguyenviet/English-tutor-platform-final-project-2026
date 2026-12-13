package com.mycompany.englishtutor.module.messaging.service;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Component;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.englishtutor.shared.util.TrialContactLock;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ProposalItem;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ScheduleSlot;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.StudentInfo;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Viewer;

import lombok.RequiredArgsConstructor;

/** Đọc đề xuất từ PostgreSQL và dựng DTO (kèm cờ trùng lịch học sinh). */
@Component
@RequiredArgsConstructor
public class ProposalReader {

    private static final String SELECT = """
            SELECT p.id, p.room_id, p.version, p.status, p.student_id,
                   COALESCE(su.full_name, p.student_name) AS student_name,
                   COALESCE(s.grade, p.student_grade) AS student_grade,
                   s.school AS student_school,
                   COALESCE(s.learning_goal, p.student_learning_goal) AS student_goal,
                   p.class_type, p.fee_percentage, p.price_per_session, p.start_date, p.policy_version,
                   p.policy_snapshot::text AS policy_snapshot,
                   ARRAY(SELECT day_of_week::text || ',' || to_char(start_time, 'HH24:MI') || ',' || to_char(end_time, 'HH24:MI')
                         FROM contract_schedule_slots WHERE contract_id = p.id ORDER BY day_of_week) AS schedule_slots,
                   COALESCE(tc.trial_date, p.trial_date) AS trial_date,
                   COALESCE(tc.trial_start_time, p.trial_time_from) AS trial_time_from,
                   COALESCE(tc.trial_end_time, p.trial_time_to) AS trial_time_to,
                   NULLIF(concat_ws(', ', NULLIF(lr.ward, ''), NULLIF(lr.province, '')), '') AS learning_area,
                   (lr.id IS NOT NULL) AS is_posting,
                   (p.status = 'ACCEPTED' AND lr.source = 'POSTING') AS address_unlocked,
                   """ + TrialContactLock.sql("tc") + """
                    AS contact_locked,
                   p.class_mode, p.learning_address, p.note, p.rejection_reason, p.decided_at, p.created_at, p.expires_at,
                   (p.created_by = 'STAFF') AS authored_by_staff,
                   staff.full_name AS staff_name,
                   (p.tutor_confirmed_at IS NOT NULL) AS tutor_confirmed,
                   (p.parent_confirmed_at IS NOT NULL) AS parent_confirmed,
                   CASE WHEN p.status = 'ACCEPTED' THEN par.phone END AS parent_phone,
                   tc.id AS class_id,
                   (p.status = 'PENDING' AND p.student_id IS NOT NULL AND EXISTS (
                        SELECT 1 FROM class_schedules cs JOIN classes c ON c.id = cs.class_id
                        JOIN contract_schedule_slots ps ON ps.contract_id = p.id AND ps.day_of_week = cs.day_of_week
                        WHERE c.student_id = p.student_id AND c.status IN ('TRIAL', 'ACTIVE')
                          AND cs.start_time < ps.end_time AND cs.end_time > ps.start_time
                   )) AS student_conflict
            FROM contracts p
            JOIN chat_rooms cr ON cr.id = p.room_id
            JOIN parents par ON par.id = cr.parent_id
            LEFT JOIN students s ON s.id = p.student_id
            LEFT JOIN users su ON su.id = s.id
            LEFT JOIN classes tc ON tc.contract_id = p.id
            LEFT JOIN users staff ON staff.id = p.staff_id
            LEFT JOIN class_applications lca ON lca.id = cr.class_application_id
            LEFT JOIN class_requests lr ON lr.id = lca.class_request_id
            """;

    private final JdbcTemplate jdbcTemplate;
    private final ObjectMapper objectMapper;

    public Optional<ProposalItem> findById(Long id, Viewer viewer) {
        return jdbcTemplate.query(SELECT + " WHERE p.id = ?", mapper(viewer), id).stream().findFirst();
    }

    public List<ProposalItem> findByRoom(Long roomId, Viewer viewer) {
        return jdbcTemplate.query(SELECT + " WHERE p.room_id = ? ORDER BY p.version DESC", mapper(viewer), roomId);
    }

    /** Toàn bộ hợp đồng của phụ huynh trong mọi phòng chat, mới nhất trước. */
    public List<ProposalItem> findByParent(Long parentId) {
        return jdbcTemplate.query(SELECT + " WHERE cr.parent_id = ? ORDER BY p.created_at DESC", mapper(Viewer.PARENT), parentId);
    }

    /** Đề xuất theo id tin nhắn Rocket.Chat (thẻ đề xuất nằm trong luồng chat). */
    public List<ProposalItem> findByRocketMessageIds(Collection<String> ids, Viewer viewer) {
        if (ids.isEmpty()) {
            return List.of();
        }
        String placeholders = String.join(",", ids.stream().map(i -> "?").toList());
        return jdbcTemplate.query(
                SELECT + " WHERE p.rocket_message_id IN (" + placeholders + ")", mapper(viewer), ids.toArray());
    }

    public Optional<String> rocketMessageId(Long proposalId) {
        return jdbcTemplate
                .queryForList("SELECT rocket_message_id FROM contracts WHERE id = ?", String.class, proposalId)
                .stream()
                .filter(java.util.Objects::nonNull)
                .findFirst();
    }

    private RowMapper<ProposalItem> mapper(Viewer viewer) {
        return (rs, rowNum) -> map(rs, viewer);
    }

    private ProposalItem map(ResultSet rs, Viewer viewer) throws SQLException {
        Long studentId = rs.getObject("student_id") == null ? null : rs.getLong("student_id");
        return new ProposalItem(
                rs.getLong("id"),
                rs.getLong("room_id"),
                rs.getInt("version"),
                rs.getString("status"),
                new StudentInfo(studentId, rs.getString("student_name"), rs.getString("student_grade"),
                        rs.getString("student_school"), rs.getString("student_goal"), studentId == null),
                rs.getString("class_type"),
                rs.getBigDecimal("fee_percentage"),
                rs.getBigDecimal("price_per_session"),
                rs.getString("start_date"),
                rs.getInt("policy_version"),
                policySnapshot(rs),
                scheduleSlots(rs),
                rs.getString("trial_date"),
                rs.getString("trial_time_from"),
                rs.getString("trial_time_to"),
                rs.getString("class_mode"),
                rs.getString("note"),
                rs.getString("rejection_reason"),
                rs.getTimestamp("decided_at") == null ? null : rs.getTimestamp("decided_at").toInstant().toString(),
                rs.getTimestamp("created_at").toInstant().toString(),
                rs.getTimestamp("expires_at").toInstant().toString(),
                rs.getObject("class_id") == null ? null : rs.getLong("class_id"),
                rs.getBoolean("student_conflict"),
                visibleAddress(rs, viewer),
                viewer == Viewer.TUTOR && rs.getBoolean("contact_locked") ? null : rs.getString("parent_phone"),
                rs.getBoolean("authored_by_staff"),
                rs.getString("staff_name"),
                rs.getBoolean("tutor_confirmed"),
                rs.getBoolean("parent_confirmed"));
    }

    private Map<String, Object> policySnapshot(ResultSet rs) throws SQLException {
        try {
            return objectMapper.readValue(rs.getString("policy_snapshot"), Map.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Mỗi phần tử mảng có dạng {@code thứ,HH:mm,HH:mm}. */
    private static List<ScheduleSlot> scheduleSlots(ResultSet rs) throws SQLException {
        String[] rows = (String[]) rs.getArray("schedule_slots").getArray();
        return Arrays.stream(rows)
                .map(row -> row.split(","))
                .map(part -> new ScheduleSlot(Integer.valueOf(part[0]), part[1], part[2]))
                .toList();
    }

    /** Gia sư chỉ thấy phường/xã, tỉnh/thành cho tới khi đề xuất của tin đăng được đồng ý. */
    private static String visibleAddress(ResultSet rs, Viewer viewer) throws SQLException {
        String address = rs.getString("learning_address");
        if (address == null || viewer != Viewer.TUTOR || !rs.getBoolean("is_posting")
                || (rs.getBoolean("address_unlocked") && !rs.getBoolean("contact_locked"))) {
            return address;
        }
        return rs.getString("learning_area");
    }
}
