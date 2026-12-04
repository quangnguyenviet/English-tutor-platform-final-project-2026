-- Đơn tư vấn (khách chỉ để lại họ tên + SĐT), phụ huynh xóa tin, gom thông báo ứng tuyển, không giới hạn số tin.

ALTER TABLE public.class_requests ADD COLUMN contact_name character varying(100);
ALTER TABLE public.class_requests ADD COLUMN contact_phone character varying(15);
ALTER TABLE public.class_requests ADD COLUMN parent_hidden_at timestamp with time zone;
ALTER TABLE public.class_requests ADD COLUMN applicant_notified_at timestamp with time zone;

ALTER TABLE public.class_requests DROP CONSTRAINT chk_class_requests_source;
ALTER TABLE public.class_requests ADD CONSTRAINT chk_class_requests_source
    CHECK (source IN ('STAFF', 'POSTING', 'CONSULT'));

-- Đơn tư vấn của khách chưa gắn phụ huynh cho tới khi lễ tân đăng lớp.
ALTER TABLE public.class_requests ALTER COLUMN parent_id DROP NOT NULL;
ALTER TABLE public.class_requests ADD CONSTRAINT chk_class_requests_parent
    CHECK (parent_id IS NOT NULL
           OR (source = 'CONSULT' AND status IN ('NEW', 'CANCELLED') AND contact_phone IS NOT NULL));

DROP INDEX public.uq_class_requests_one_live_posting;

CREATE INDEX idx_class_requests_contact_phone ON public.class_requests (contact_phone) WHERE contact_phone IS NOT NULL;
