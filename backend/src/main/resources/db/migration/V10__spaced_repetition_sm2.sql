-- Ôn tập ngắt quãng theo SM-2: thẻ giữ hệ số dễ (EF), số lần đúng liên tiếp và số lần quên.
-- review_interval_seconds tiếp tục lưu khoảng cách ôn hiện tại (bội số của 1 ngày).
ALTER TABLE public.review_cards
    ADD COLUMN easiness_factor numeric(3,2) DEFAULT 2.50 NOT NULL,
    ADD COLUMN repetitions smallint DEFAULT 0 NOT NULL,
    ADD COLUMN lapses smallint DEFAULT 0 NOT NULL,
    ADD CONSTRAINT chk_review_card_ef CHECK (easiness_factor >= 1.30),
    ADD CONSTRAINT chk_review_card_repetitions CHECK (repetitions >= 0),
    ADD CONSTRAINT chk_review_card_lapses CHECK (lapses >= 0);

-- Luồng mới chấm và lên lịch trong một lần trả lời: không còn lượt "chờ tự đánh giá".
DELETE FROM public.spaced_repetition_reviews WHERE rating IS NULL;
DROP INDEX IF EXISTS public.uq_spaced_review_pending;
ALTER TABLE public.spaced_repetition_reviews
    DROP CONSTRAINT chk_spaced_review_rated_state,
    ADD COLUMN quality smallint,
    ADD COLUMN response_ms integer,
    ADD CONSTRAINT chk_spaced_review_quality CHECK (quality IS NULL OR (quality BETWEEN 0 AND 5)),
    ADD CONSTRAINT chk_spaced_review_response_ms CHECK (response_ms IS NULL OR response_ms >= 0),
    ADD CONSTRAINT chk_spaced_review_rated_state CHECK (
        (rated_at IS NULL AND next_review IS NULL AND interval_seconds IS NULL)
        OR (rated_at IS NOT NULL AND next_review IS NOT NULL AND interval_seconds IS NOT NULL));

-- Thẻ cũ bắt đầu lại từ đầu theo SM-2 và đến hạn ngay.
UPDATE public.review_cards
SET next_review = NOW(), review_count = 0, last_reviewed_at = NULL, last_rating = NULL,
    review_interval_seconds = NULL;
