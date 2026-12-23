-- Bỏ tính năng nhắc phụ huynh khi tin đăng 14 ngày chưa có ứng viên; không còn job
-- hay truy vấn nào đọc/ghi class_requests.no_applicant_reminded_at nữa.
ALTER TABLE class_requests DROP COLUMN no_applicant_reminded_at;
