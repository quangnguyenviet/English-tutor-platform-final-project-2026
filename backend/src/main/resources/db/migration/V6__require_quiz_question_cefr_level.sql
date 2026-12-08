UPDATE public.quiz_questions SET cefr_level = 'A2' WHERE cefr_level IS NULL;

ALTER TABLE public.quiz_questions
    ALTER COLUMN cefr_level SET NOT NULL;

ALTER TABLE public.quiz_questions
    DROP CONSTRAINT chk_quiz_questions_cefr,
    ADD CONSTRAINT chk_quiz_questions_cefr
        CHECK ((cefr_level)::text = ANY ((ARRAY['A1'::character varying, 'A2'::character varying, 'B1'::character varying, 'B2'::character varying, 'C1'::character varying, 'C2'::character varying])::text[]));
