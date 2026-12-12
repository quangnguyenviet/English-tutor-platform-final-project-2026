-- Khối lớp đăng tin đổi sang nhóm cấp học mô tả dài hơn (VD: "Sinh viên / Người đi làm").
ALTER TABLE public.class_requests ALTER COLUMN student_grade TYPE character varying(50);
