-- Bỏ "Số năm kinh nghiệm" (experience_years) — thay bằng danh sách Kinh nghiệm giảng dạy (tutor_experiences, V13).
ALTER TABLE public.tutors
    DROP COLUMN experience_years;
