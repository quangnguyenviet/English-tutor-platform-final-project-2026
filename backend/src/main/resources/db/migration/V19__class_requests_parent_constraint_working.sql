-- Đơn tư vấn (CONSULT) chưa có phụ huynh vẫn phải chuyển được sang "Đang xử lý" (WORKING)
-- khi lễ tân bắt đầu xử lý, trước khi được gắn vào phụ huynh thực sự.
ALTER TABLE public.class_requests DROP CONSTRAINT IF EXISTS chk_class_requests_parent;
ALTER TABLE public.class_requests ADD CONSTRAINT chk_class_requests_parent
    CHECK (parent_id IS NOT NULL OR (source = 'CONSULT' AND status IN ('NEW', 'WORKING', 'CANCELLED') AND contact_phone IS NOT NULL));
