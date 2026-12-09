-- Tài khoản nhận tiền của gia sư: gia sư tự nhập một lần, hệ thống tự điền khi chuyển công / hoàn phí.
ALTER TABLE public.tutors
    ADD COLUMN bank_account_name character varying(100),
    ADD COLUMN bank_name character varying(100),
    ADD COLUMN bank_account_number character varying(30);
