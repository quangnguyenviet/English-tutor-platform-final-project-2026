-- =============================================================================
-- V33: Chuyển khoản phí gia sư sang thanh toán tự động PayOS QR
--
-- Dữ liệu payment hiện tại là dữ liệu phát triển và được phép làm mới theo
-- business_description. Các bảng nghiệp vụ phụ thuộc payment phải được dọn
-- trước khi xoá payments để không vi phạm khoá ngoại.
-- =============================================================================

-- Dọn dữ liệu phát triển phụ thuộc payments trước khi làm mới khoản phí.
DELETE FROM refunds
WHERE payment_id IS NOT NULL;

DELETE FROM payments;

-- Loại bỏ quy trình minh chứng thủ công.
ALTER TABLE payments DROP CONSTRAINT IF EXISTS chk_payments_separation_of_duties;
ALTER TABLE payments DROP CONSTRAINT IF EXISTS chk_payments_approved;
ALTER TABLE payments DROP CONSTRAINT IF EXISTS chk_payments_method;
ALTER TABLE payments DROP CONSTRAINT IF EXISTS chk_payments_status;

ALTER TABLE payments DROP COLUMN IF EXISTS proof_url;
ALTER TABLE payments DROP COLUMN IF EXISTS uploaded_by;
ALTER TABLE payments DROP COLUMN IF EXISTS uploaded_at;
ALTER TABLE payments DROP COLUMN IF EXISTS reviewed_by;
ALTER TABLE payments DROP COLUMN IF EXISTS reviewed_at;
ALTER TABLE payments DROP COLUMN IF EXISTS received_amount;
ALTER TABLE payments DROP COLUMN IF EXISTS reject_reason;

ALTER TABLE payments ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS paid_transaction_id BIGINT;

ALTER TABLE payments ADD CONSTRAINT chk_payments_method
    CHECK (payment_method IS NULL OR payment_method IN ('PAYOS_QR'));
ALTER TABLE payments ADD CONSTRAINT chk_payments_status
    CHECK (status IN ('UNPAID', 'PENDING', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED'));
ALTER TABLE payments ADD CONSTRAINT chk_payments_paid_state
    CHECK (
        (status = 'PAID' AND paid_at IS NOT NULL AND paid_transaction_id IS NOT NULL)
        OR (status <> 'PAID' AND paid_transaction_id IS NULL)
    );

CREATE UNIQUE INDEX uq_payments_paid_transaction_id
    ON payments(paid_transaction_id)
    WHERE paid_transaction_id IS NOT NULL;

CREATE TABLE payment_transactions (
    id                    BIGSERIAL PRIMARY KEY,
    payment_id            BIGINT REFERENCES payments(id),
    provider              VARCHAR(20) NOT NULL,
    provider_order_code   VARCHAR(100) NOT NULL,
    requested_amount      DECIMAL(12, 0) NOT NULL,
    received_amount      DECIMAL(12, 0),
    payer_account         VARCHAR(200),
    transfer_description  TEXT,
    status                VARCHAR(20) NOT NULL,
    raw_payload           JSONB,
    anomaly_note          TEXT,
    linked_by             BIGINT REFERENCES users(id),
    linked_at             TIMESTAMPTZ,
    created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    notified_at           TIMESTAMPTZ,
    paid_at               TIMESTAMPTZ,
    cancelled_at          TIMESTAMPTZ,
    expired_at            TIMESTAMPTZ,
    updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_payment_transactions_provider_order UNIQUE (provider, provider_order_code),
    CONSTRAINT chk_payment_transactions_provider CHECK (provider IN ('PAYOS')),
    CONSTRAINT chk_payment_transactions_status CHECK (
        status IN ('PENDING', 'PAID', 'FAILED', 'CANCELLED', 'EXPIRED',
                   'ORPHAN', 'ANOMALY', 'REFUNDED')
    ),
    CONSTRAINT chk_payment_transactions_amount CHECK (
        requested_amount >= 0 AND (received_amount IS NULL OR received_amount >= 0)
    )
);

CREATE INDEX idx_payment_transactions_status
    ON payment_transactions(status);
CREATE INDEX idx_payment_transactions_payment_id
    ON payment_transactions(payment_id);
CREATE INDEX idx_payment_transactions_created_at
    ON payment_transactions(created_at DESC);
CREATE INDEX idx_payment_transactions_paid_at
    ON payment_transactions(paid_at DESC);

CREATE TABLE payment_transaction_events (
    id                 BIGSERIAL PRIMARY KEY,
    transaction_id     BIGINT NOT NULL REFERENCES payment_transactions(id) ON DELETE CASCADE,
    previous_status    VARCHAR(20),
    new_status         VARCHAR(20) NOT NULL,
    event_type         VARCHAR(40) NOT NULL,
    provider_event_id  VARCHAR(150),
    idempotency_key    VARCHAR(200) NOT NULL,
    normalized_payload JSONB,
    actor_id           BIGINT REFERENCES users(id),
    created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_payment_transaction_events_idempotency UNIQUE (idempotency_key)
);

CREATE INDEX idx_payment_transaction_events_transaction
    ON payment_transaction_events(transaction_id, created_at DESC);
CREATE UNIQUE INDEX uq_payment_transaction_events_provider_event
    ON payment_transaction_events(transaction_id, provider_event_id)
    WHERE provider_event_id IS NOT NULL;
