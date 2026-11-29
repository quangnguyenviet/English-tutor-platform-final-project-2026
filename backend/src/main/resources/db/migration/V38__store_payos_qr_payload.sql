ALTER TABLE payment_transactions
    ADD COLUMN IF NOT EXISTS checkout_url TEXT,
    ADD COLUMN IF NOT EXISTS qr_code TEXT;
