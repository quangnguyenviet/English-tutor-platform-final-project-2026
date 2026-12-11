-- Gộp refunds và tutor_payouts thành một bảng khoản chi: mọi khoản trung tâm chuyển tiền ra ngoài
-- (hoàn phụ huynh, hoàn phí nhận lớp cho gia sư, công gia sư) cùng cấu trúc và cùng quy trình Kế toán.

CREATE TABLE public.disbursements (
    id BIGSERIAL PRIMARY KEY,
    -- Khoản thu gốc: học phí phụ huynh (Online) hoặc phí nhận lớp gia sư (Offline).
    payment_id BIGINT NOT NULL REFERENCES public.payments (id),
    -- Null với công gia sư theo lịch bình thường, có giá trị khi khoản sinh ra hoặc được tính lại từ khiếu nại.
    complaint_id BIGINT REFERENCES public.complaints (id),
    type VARCHAR(30) NOT NULL,
    amount NUMERIC(12,0) NOT NULL,
    paid_amount NUMERIC(12,0),
    -- Hạn chuyển, chỉ dùng cho công gia sư.
    due_date DATE,
    recipient_name VARCHAR(100),
    bank_name VARCHAR(100),
    bank_account_number VARCHAR(30),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    reject_reason TEXT,
    proof_url VARCHAR(500),
    -- Người tạo khoản (Lễ tân); null với khoản hệ thống tự tạo.
    requested_by BIGINT REFERENCES public.users (id),
    -- Người xử lý: chuyển khoản hoặc trả lại.
    processed_by BIGINT REFERENCES public.users (id),
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_disbursements_type CHECK (type IN ('PARENT_REFUND', 'TUTOR_FEE_REFUND', 'TUTOR_PAYOUT')),
    CONSTRAINT chk_disbursements_status CHECK (status IN ('PENDING', 'PAID', 'REJECTED')),
    CONSTRAINT chk_disbursements_amount CHECK (amount > 0 OR (type = 'TUTOR_PAYOUT' AND amount = 0)),
    CONSTRAINT chk_disbursements_paid_amount CHECK (
        paid_amount IS NULL OR type = 'TUTOR_PAYOUT' OR (paid_amount > 0 AND paid_amount <= amount)),
    CONSTRAINT chk_disbursements_paid CHECK (
        status <> 'PAID'
        OR (paid_amount IS NOT NULL AND proof_url IS NOT NULL AND processed_by IS NOT NULL AND processed_at IS NOT NULL)),
    CONSTRAINT chk_disbursements_rejected CHECK (status <> 'REJECTED' OR reject_reason IS NOT NULL),
    CONSTRAINT chk_disbursements_bank CHECK (
        type = 'TUTOR_PAYOUT'
        OR (recipient_name IS NOT NULL AND bank_name IS NOT NULL AND bank_account_number IS NOT NULL)),
    CONSTRAINT chk_disbursements_separation_of_duties CHECK (
        processed_by IS NULL OR requested_by IS NULL OR processed_by <> requested_by)
);

CREATE INDEX idx_disbursements_payment_id ON public.disbursements (payment_id);
CREATE INDEX idx_disbursements_complaint_id ON public.disbursements (complaint_id);
CREATE INDEX idx_disbursements_status ON public.disbursements (status, type);
CREATE UNIQUE INDEX uq_disbursements_one_open_or_paid_per_type
    ON public.disbursements (payment_id, type) WHERE status IN ('PENDING', 'PAID');

-- Giữ nguyên id của refunds; công gia sư cộng thêm độ lệch để không trùng, rồi sửa thông báo trỏ tới chúng.
DO $$
DECLARE
    shift BIGINT;
BEGIN
    SELECT COALESCE(MAX(id), 0) INTO shift FROM public.refunds;

    INSERT INTO public.disbursements (id, payment_id, complaint_id, type, amount, paid_amount, recipient_name,
                                      bank_name, bank_account_number, status, reject_reason, proof_url,
                                      requested_by, processed_by, processed_at, created_at, updated_at)
    SELECT id, payment_id, complaint_id, transfer_type, requested_amount, approved_amount, recipient_name,
           bank_name, bank_account_number, status, reject_reason, proof_url,
           requested_by, processed_by, processed_at, created_at, updated_at
    FROM public.refunds;

    INSERT INTO public.disbursements (id, payment_id, complaint_id, type, amount, paid_amount, due_date,
                                      recipient_name, bank_name, bank_account_number, status, proof_url,
                                      processed_by, processed_at, created_at, updated_at)
    SELECT id + shift, payment_id, complaint_id, 'TUTOR_PAYOUT', amount, paid_amount, due_date,
           recipient_name, bank_name, bank_account_number, status, proof_url,
           paid_by, paid_at, created_at, COALESCE(paid_at, created_at)
    FROM public.tutor_payouts;

    UPDATE public.notifications SET link_entity_id = link_entity_id + shift WHERE link_entity_type = 'TUTOR_PAYOUT';

    PERFORM setval(pg_get_serial_sequence('public.disbursements', 'id'),
                   GREATEST((SELECT COALESCE(MAX(id), 0) FROM public.disbursements), 1));
END $$;

DROP TABLE public.refunds;
DROP TABLE public.tutor_payouts;
