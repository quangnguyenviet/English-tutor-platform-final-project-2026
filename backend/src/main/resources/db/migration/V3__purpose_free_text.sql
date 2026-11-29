-- Mục đích học (hồ sơ phụ huynh và tin đăng) chuyển từ mã chọn sẵn sang chữ do phụ huynh tự nhập.
ALTER TABLE public.parents DROP CONSTRAINT chk_parents_purpose;
ALTER TABLE public.class_requests DROP CONSTRAINT chk_class_requests_purpose;

ALTER TABLE public.parents ALTER COLUMN purpose TYPE character varying(255);
ALTER TABLE public.class_requests ALTER COLUMN purpose TYPE character varying(255);

-- Dữ liệu cũ đổi mã thành đúng nhãn đã hiển thị trên giao diện.
UPDATE public.parents SET purpose = CASE purpose
    WHEN 'PHU_THONG' THEN 'Củng cố học phổ thông'
    WHEN 'THI_CHUAN' THEN 'Luyện thi chứng chỉ (IELTS, TOEIC, VSTEP...)'
    WHEN 'GIAO_TIEP' THEN 'Giao tiếp'
    WHEN 'THI_HOC_KY' THEN 'Luyện thi học kỳ'
    ELSE purpose
END
WHERE purpose IS NOT NULL;

UPDATE public.class_requests SET purpose = CASE purpose
    WHEN 'PHU_THONG' THEN 'Củng cố học phổ thông'
    WHEN 'THI_CHUAN' THEN 'Luyện thi chứng chỉ (IELTS, TOEIC, VSTEP...)'
    WHEN 'GIAO_TIEP' THEN 'Giao tiếp'
    WHEN 'THI_HOC_KY' THEN 'Luyện thi học kỳ'
    ELSE purpose
END
WHERE purpose IS NOT NULL;
