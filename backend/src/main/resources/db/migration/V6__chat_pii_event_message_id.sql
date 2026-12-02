-- Id tin nhắn Rocket.Chat của tin bị chặn (đã gửi nhưng ẩn với bên kia); NULL với sự kiện cũ vì tin chưa từng được gửi.
ALTER TABLE chat_pii_events
    ADD COLUMN rc_message_id varchar(64);
