package com.mycompany.englishtutor.module.notification;

import java.time.OffsetDateTime;
import java.util.List;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;

/** Đọc thông báo của chính người đang đăng nhập; mọi câu lệnh đều lọc theo username trong token. */
@Service
@RequiredArgsConstructor
public class NotificationService {

    public record Item(Long id, String title, String content, String linkUrl, String linkEntityType,
            Long linkEntityId, boolean read, OffsetDateTime createdAt) {}

    private static final String OWNER = "user_id = (SELECT id FROM users WHERE username = ?)";

    private final JdbcTemplate jdbcTemplate;

    public List<Item> list(String username) {
        return jdbcTemplate.query(
                "SELECT id, title, content, link_url, link_entity_type, link_entity_id, is_read, created_at "
                        + "FROM notifications WHERE " + OWNER + " ORDER BY created_at DESC, id DESC LIMIT 50",
                (rs, i) -> new Item(
                        rs.getLong("id"),
                        rs.getString("title"),
                        rs.getString("content"),
                        rs.getString("link_url"),
                        rs.getString("link_entity_type"),
                        rs.getObject("link_entity_id") == null ? null : rs.getLong("link_entity_id"),
                        rs.getBoolean("is_read"),
                        rs.getObject("created_at", OffsetDateTime.class)),
                username);
    }

    public long unreadCount(String username) {
        Long count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM notifications WHERE NOT is_read AND " + OWNER, Long.class, username);
        return count == null ? 0 : count;
    }

    public void markRead(String username, Long id) {
        jdbcTemplate.update("UPDATE notifications SET is_read = TRUE WHERE id = ? AND " + OWNER, id, username);
    }

    public void markAllRead(String username) {
        jdbcTemplate.update("UPDATE notifications SET is_read = TRUE WHERE NOT is_read AND " + OWNER, username);
    }
}
