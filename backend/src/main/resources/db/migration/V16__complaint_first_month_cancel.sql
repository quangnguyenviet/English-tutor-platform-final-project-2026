-- Trong tháng đầu phụ huynh hoặc gia sư hủy tùy ý, chỉ trả tiền các buổi đã dạy: thêm tình huống chung, giữ giá trị cũ cho đơn đã có.
ALTER TABLE public.complaints DROP CONSTRAINT chk_complaints_case_type;
ALTER TABLE public.complaints ADD CONSTRAINT chk_complaints_case_type
    CHECK (case_type IS NULL OR case_type IN
        ('TRIAL', 'FIRST_MONTH_CANCEL', 'PARENT_REQUEST', 'TUTOR_PARENT_FAULT', 'TUTOR_FORCE_MAJEURE', 'TUTOR_ABANDONED'));
