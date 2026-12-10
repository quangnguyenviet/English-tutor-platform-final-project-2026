-- Chuyên ngành (một phần của Học vấn) và danh sách Kinh nghiệm giảng dạy (nhiều dòng).
ALTER TABLE public.tutors
    ADD COLUMN major character varying(200);

CREATE TABLE public.tutor_experiences (
    id bigserial PRIMARY KEY,
    tutor_id bigint NOT NULL REFERENCES public.tutors(id) ON DELETE CASCADE,
    role character varying(150) NOT NULL,
    organization character varying(150),
    period character varying(100),
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
