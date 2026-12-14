-- Đơn giao dịch bất thường: Nhân viên hỗ trợ gửi, Kế toán xác minh, xác nhận thì sinh một khoản hoàn tiền.
CREATE TABLE public.abnormal_transactions (
    id BIGSERIAL PRIMARY KEY,
    class_id BIGINT NOT NULL REFERENCES public.classes (id),
    requester_role VARCHAR(20) NOT NULL,
    requester_name VARCHAR(100) NOT NULL,
    requester_phone VARCHAR(15) NOT NULL,
    amount NUMERIC(12,0) NOT NULL,
    reason TEXT NOT NULL,
    recipient_name VARCHAR(100) NOT NULL,
    bank_name VARCHAR(100) NOT NULL,
    bank_account_number VARCHAR(30) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    verify_proof_url VARCHAR(500),
    reject_reason TEXT,
    created_by BIGINT NOT NULL REFERENCES public.users (id),
    verified_by BIGINT REFERENCES public.users (id),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_abnormal_role CHECK (requester_role IN ('PARENT', 'TUTOR')),
    CONSTRAINT chk_abnormal_amount CHECK (amount > 0),
    CONSTRAINT chk_abnormal_status
        CHECK (status IN ('PENDING', 'AWAITING_REFUND', 'NEEDS_INFO', 'REJECTED', 'REFUNDED')),
    CONSTRAINT chk_abnormal_verified CHECK (
        status IN ('PENDING', 'REJECTED')
        OR (verify_proof_url IS NOT NULL AND verified_by IS NOT NULL AND verified_at IS NOT NULL)),
    CONSTRAINT chk_abnormal_rejected CHECK (status <> 'REJECTED' OR reject_reason IS NOT NULL),
    CONSTRAINT chk_abnormal_separation_of_duties CHECK (verified_by IS NULL OR verified_by <> created_by)
);

CREATE INDEX idx_abnormal_transactions_status ON public.abnormal_transactions (status);

-- Khoản hoàn của giao dịch bất thường không gắn với khoản phí hay khiếu nại nào.
ALTER TABLE public.disbursements
    ADD COLUMN abnormal_transaction_id BIGINT REFERENCES public.abnormal_transactions (id),
    ALTER COLUMN payment_id DROP NOT NULL,
    DROP CONSTRAINT chk_disbursements_type;

ALTER TABLE public.disbursements
    ADD CONSTRAINT chk_disbursements_type
        CHECK (type IN ('PARENT_REFUND', 'TUTOR_FEE_REFUND', 'TUTOR_PAYOUT', 'ABNORMAL_REFUND')),
    ADD CONSTRAINT chk_disbursements_source CHECK (
        CASE WHEN type = 'ABNORMAL_REFUND'
             THEN abnormal_transaction_id IS NOT NULL AND payment_id IS NULL AND complaint_id IS NULL
             ELSE abnormal_transaction_id IS NULL AND payment_id IS NOT NULL
        END);

CREATE UNIQUE INDEX uq_disbursements_one_open_or_paid_per_abnormal
    ON public.disbursements (abnormal_transaction_id) WHERE status IN ('PENDING', 'PAID');
