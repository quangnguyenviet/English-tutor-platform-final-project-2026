-- Khoản trung tâm chi cho gia sư: học phí tháng đầu phụ huynh đã đóng trừ phí nhận lớp.
CREATE TABLE public.tutor_payouts (
    id bigserial PRIMARY KEY,
    payment_id bigint NOT NULL UNIQUE REFERENCES public.payments (id),
    tutor_id bigint NOT NULL REFERENCES public.users (id),
    amount numeric(12,0) NOT NULL CHECK (amount >= 0),
    due_date date NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PAID')),
    paid_amount numeric(12,0),
    recipient_name varchar(100),
    bank_name varchar(100),
    bank_account_number varchar(30),
    proof_url varchar(500),
    paid_by bigint REFERENCES public.users (id),
    paid_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_tutor_payouts_tutor_id ON public.tutor_payouts (tutor_id);
