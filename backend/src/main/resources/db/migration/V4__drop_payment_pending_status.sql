UPDATE public.payments SET status = 'UNPAID' WHERE status = 'PENDING';

ALTER TABLE public.payments DROP CONSTRAINT chk_payments_status;
ALTER TABLE public.payments ADD CONSTRAINT chk_payments_status
    CHECK (((status)::text = ANY ((ARRAY['UNPAID'::character varying, 'PAID'::character varying,
        'FAILED'::character varying, 'CANCELLED'::character varying, 'EXPIRED'::character varying])::text[])));
