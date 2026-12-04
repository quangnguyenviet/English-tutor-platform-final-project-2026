-- Quiz status chỉ phản ánh vòng đời nội dung/giao bài.
-- Tiến độ học sinh được lưu riêng trong quiz_attempts.
UPDATE quizzes
SET status = 'ASSIGNED',
    updated_at = NOW()
WHERE status IN ('IN_PROGRESS', 'COMPLETED');

ALTER TABLE quizzes
    DROP CONSTRAINT chk_quizzes_status;

ALTER TABLE quizzes
    ADD CONSTRAINT chk_quizzes_status CHECK (
        status IN ('DRAFT', 'ASSIGNED')
    );

ALTER TABLE quizzes
    DROP COLUMN started_at;

-- V7 đã chuẩn hóa attempt status; lặp lại constraint để migration tự mô tả
-- đầy đủ invariant cuối cùng và bảo vệ dữ liệu cũ nếu schema lệch phiên bản.
ALTER TABLE quiz_attempts
    DROP CONSTRAINT chk_quiz_attempts_status;

ALTER TABLE quiz_attempts
    ADD CONSTRAINT chk_quiz_attempts_status CHECK (
        status IN ('ACTIVE', 'COMPLETED')
    );
