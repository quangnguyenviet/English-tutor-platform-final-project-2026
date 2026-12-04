-- Lễ tân phụ trách hoặc Quản trị viên vô hiệu từng đoạn chat; disabled_at NULL nghĩa là đang mở.
ALTER TABLE chat_rooms
    ADD COLUMN disabled_at timestamp with time zone,
    ADD COLUMN disabled_by bigint REFERENCES users(id),
    ADD COLUMN disabled_reason varchar(500);
