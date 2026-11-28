ALTER TABLE payment_transactions ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_payment_transactions_payment_pending
    ON payment_transactions(payment_id, status, created_at DESC);
