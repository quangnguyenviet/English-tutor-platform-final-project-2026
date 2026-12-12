-- Thời lượng 1 buổi học (phút) khi phụ huynh đăng tin tìm gia sư; NULL là "thỏa thuận thêm".
ALTER TABLE public.class_requests ADD COLUMN session_duration_minutes smallint;
ALTER TABLE public.class_requests ADD CONSTRAINT chk_class_requests_session_duration
    CHECK (session_duration_minutes IS NULL OR session_duration_minutes > 0);
