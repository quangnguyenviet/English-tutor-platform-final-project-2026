-- Phụ huynh "xóa" đoạn chat = ẩn khỏi danh sách của họ; gia sư và lễ tân vẫn giữ lịch sử.
-- Đoạn chat tự hiện lại khi có tin nhắn mới hơn mốc ẩn hoặc khi phụ huynh mở lại phòng.
ALTER TABLE chat_rooms
    ADD COLUMN parent_hidden_at timestamp with time zone;
