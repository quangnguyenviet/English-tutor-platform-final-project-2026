ALTER TABLE quizzes
    ADD COLUMN started_at timestamp with time zone;

ALTER TABLE quizzes
    DROP CONSTRAINT chk_quizzes_status;

ALTER TABLE quizzes
    ADD CONSTRAINT chk_quizzes_status CHECK (
        status IN ('DRAFT', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED', 'EXPIRED')
    );

CREATE INDEX idx_quizzes_status_deadline ON quizzes(status, deadline);
