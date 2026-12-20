-- Gộp class_requests.student_learning_goal vào purpose: cả hai cùng lưu "mục tiêu học tập"
-- của đơn, student_learning_goal chỉ là bản sao/giá trị tạm trước khi purpose được set.
UPDATE class_requests SET purpose = student_learning_goal WHERE purpose IS NULL AND student_learning_goal IS NOT NULL;

ALTER TABLE class_requests DROP COLUMN student_learning_goal;
