-- Khiếu nại hủy lớp / ghép lại theo quy định mới: hệ thống tính tiền theo tình huống.

-- Đơn khiếu nại gắn thẳng với lớp; lớp tạo từ nhắn tin không có class_request_id.
ALTER TABLE public.complaints
    ADD COLUMN case_type character varying(30),
    ADD COLUMN desired_outcome character varying(20),
    ADD COLUMN sessions_taught integer,
    ADD COLUMN reject_reason text,
    ALTER COLUMN class_request_id DROP NOT NULL,
    ALTER COLUMN complaint_type DROP NOT NULL,
    DROP CONSTRAINT chk_complaints_status,
    DROP CONSTRAINT chk_complaints_outcome,
    DROP CONSTRAINT chk_complaints_refund_class;

ALTER TABLE public.complaints
    ADD CONSTRAINT chk_complaints_status
        CHECK (status IN ('PENDING', 'PROCESSING', 'NEEDS_INFO', 'RESOLVED', 'REJECTED', 'CANCELLED')),
    ADD CONSTRAINT chk_complaints_outcome
        CHECK (request_outcome IS NULL OR request_outcome IN ('REMATCH', 'CANCELLED')),
    ADD CONSTRAINT chk_complaints_desired_outcome
        CHECK (desired_outcome IS NULL OR desired_outcome IN ('REMATCH', 'CANCELLED')),
    ADD CONSTRAINT chk_complaints_case_type
        CHECK (case_type IS NULL OR case_type IN
            ('TRIAL', 'PARENT_REQUEST', 'TUTOR_PARENT_FAULT', 'TUTOR_FORCE_MAJEURE', 'TUTOR_ABANDONED')),
    ADD CONSTRAINT chk_complaints_sessions_taught CHECK (sessions_taught IS NULL OR sessions_taught >= 0),
    ADD CONSTRAINT chk_complaints_target CHECK (class_id IS NOT NULL OR class_request_id IS NOT NULL);

-- Chỉ áp cho đơn theo luồng mới (có desired_outcome) để dữ liệu cũ không làm migration thất bại.
CREATE UNIQUE INDEX uq_complaints_one_open_per_class ON public.complaints (class_id)
    WHERE desired_outcome IS NOT NULL AND status IN ('PENDING', 'PROCESSING', 'NEEDS_INFO');

-- Một đơn có thể phải chuyển tiền cho cả phụ huynh và gia sư.
ALTER TABLE public.refunds
    ADD COLUMN transfer_type character varying(30) DEFAULT 'PARENT_REFUND' NOT NULL,
    ADD CONSTRAINT chk_refunds_transfer_type CHECK (transfer_type IN ('PARENT_REFUND', 'TUTOR_FEE_REFUND'));

UPDATE public.refunds r SET transfer_type = 'TUTOR_FEE_REFUND'
    FROM public.payments p WHERE p.id = r.payment_id AND p.payer_type = 'TUTOR';

DROP INDEX public.uq_refunds_one_open_or_paid_per_complaint;
CREATE UNIQUE INDEX uq_refunds_one_open_or_paid_per_type ON public.refunds (complaint_id, transfer_type)
    WHERE status IN ('PENDING', 'PAID');

-- Khoản chi công gia sư được tính lại khi lớp dừng theo khiếu nại.
ALTER TABLE public.tutor_payouts
    ADD COLUMN complaint_id bigint REFERENCES public.complaints (id);
CREATE INDEX idx_tutor_payouts_complaint_id ON public.tutor_payouts (complaint_id);

-- Hạn nộp phí nhận lớp của gia sư (37 ngày).
ALTER TABLE public.payments ADD COLUMN due_date date;

-- Mức phí mặc định theo quy định mới; dữ liệu cũ giữ nguyên.
ALTER TABLE public.class_requests ALTER COLUMN fee_percentage SET DEFAULT 35;
