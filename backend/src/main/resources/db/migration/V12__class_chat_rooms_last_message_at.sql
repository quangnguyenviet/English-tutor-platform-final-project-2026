-- Thời điểm tin nhắn gần nhất của phòng chat lớp, dùng để sắp xếp danh sách hội thoại.
ALTER TABLE public.class_chat_rooms ADD COLUMN last_message_at timestamp with time zone;
