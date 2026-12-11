-- Lớp Online mở chính thức ngay sau dạy thử, học phí có hạn 7 ngày; quá hạn chưa đóng thì lớp bị khóa.
ALTER TABLE public.classes DROP CONSTRAINT chk_classes_status;
ALTER TABLE public.classes ADD CONSTRAINT chk_classes_status
    CHECK (status IN ('TRIAL', 'ACTIVE', 'LOCKED', 'COMPLETED', 'CANCELLED', 'TRIAL_FAIL'));
