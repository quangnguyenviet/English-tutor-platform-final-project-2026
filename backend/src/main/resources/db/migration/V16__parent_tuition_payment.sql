-- Học phí tháng đầu của phụ huynh (lớp Online): link thanh toán công khai gửi qua Zalo.
ALTER TABLE public.payments ADD COLUMN public_token VARCHAR(64);
CREATE UNIQUE INDEX uq_payments_public_token ON public.payments (public_token) WHERE public_token IS NOT NULL;
