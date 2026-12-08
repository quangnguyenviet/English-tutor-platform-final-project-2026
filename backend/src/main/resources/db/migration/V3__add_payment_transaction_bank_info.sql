ALTER TABLE public.payment_transactions
    ADD COLUMN bank_bin character varying(20),
    ADD COLUMN bank_account_number character varying(50),
    ADD COLUMN bank_account_name character varying(200);
