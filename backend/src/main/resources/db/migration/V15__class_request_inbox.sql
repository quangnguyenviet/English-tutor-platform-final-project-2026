-- Hộp thư lớp cần gia sư: thêm trạng thái WORKING (Đang xử lý), thời điểm gán, mốc nhắc Admin và lịch sử xử lý.

ALTER TABLE public.class_requests DROP CONSTRAINT chk_class_requests_status;
ALTER TABLE public.class_requests ADD CONSTRAINT chk_class_requests_status
    CHECK (status IN ('NEW', 'WORKING', 'OPEN', 'MATCHED', 'REMATCH', 'CANCELLED'));

-- WORKING chưa bắt buộc class_requirement / student_id (lễ tân đang bổ sung thông tin cùng phụ huynh).
ALTER TABLE public.class_requests DROP CONSTRAINT chk_class_requests_ready;
ALTER TABLE public.class_requests ADD CONSTRAINT chk_class_requests_ready CHECK (
    (status IN ('NEW', 'WORKING', 'CANCELLED') OR class_requirement IS NOT NULL)
    AND (status IN ('NEW', 'WORKING', 'OPEN', 'CANCELLED') OR student_id IS NOT NULL)
);

ALTER TABLE public.class_requests
    ADD COLUMN assigned_at TIMESTAMPTZ,
    ADD COLUMN unassigned_reminded_at TIMESTAMPTZ;

UPDATE public.class_requests SET assigned_at = created_at WHERE assigned_staff_id IS NOT NULL;

CREATE INDEX idx_class_requests_status_assigned ON public.class_requests (status, assigned_staff_id);

CREATE TABLE public.class_request_events (
    id BIGSERIAL PRIMARY KEY,
    class_request_id BIGINT NOT NULL REFERENCES public.class_requests (id) ON DELETE CASCADE,
    actor_id BIGINT REFERENCES public.users (id),
    target_staff_id BIGINT REFERENCES public.users (id),
    action VARCHAR(20) NOT NULL
        CHECK (action IN ('AUTO_ASSIGN', 'CLAIM', 'RELEASE', 'START', 'TRANSFER')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_class_request_events_request ON public.class_request_events (class_request_id, created_at);
