-- Bỏ trường "trường học" khỏi nghiệp vụ tạo/sửa đơn cần gia sư; không còn form, màn hiển thị
-- hay truy vấn nào đọc/ghi class_requests.student_school nữa.
ALTER TABLE class_requests DROP COLUMN student_school;
