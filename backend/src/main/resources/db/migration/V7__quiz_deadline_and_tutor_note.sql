-- Hạn nộp (từng bị gỡ khỏi V1) và lời dặn của gia sư khi giao bài.
ALTER TABLE public.quizzes
    ADD COLUMN deadline timestamp with time zone,
    ADD COLUMN tutor_note character varying(500);
