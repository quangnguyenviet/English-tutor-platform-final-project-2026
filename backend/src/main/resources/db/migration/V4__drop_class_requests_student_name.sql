-- class_requests.student_name chỉ dùng khi học sinh chưa có tài khoản (gia sư đăng tạm tên).
-- Giao diện tạo/sửa đề ở nhân viên, luồng phụ huynh đăng tin và trang tutor/available-classes
-- đều không còn dùng field này; tên học sinh hiển thị luôn lấy từ users.full_name qua student_id.
ALTER TABLE class_requests DROP COLUMN student_name;
