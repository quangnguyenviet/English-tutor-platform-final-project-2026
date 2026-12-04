ALTER TABLE quizzes
    DROP COLUMN deadline;

ALTER TABLE quizzes
    DROP CONSTRAINT chk_quizzes_status;

ALTER TABLE quizzes
    ADD CONSTRAINT chk_quizzes_status CHECK (
        status IN ('DRAFT', 'ASSIGNED', 'IN_PROGRESS', 'COMPLETED')
    );

ALTER TABLE quiz_attempts
    DROP CONSTRAINT chk_quiz_attempts_status;

ALTER TABLE quiz_attempts
    ADD CONSTRAINT chk_quiz_attempts_status CHECK (
        status IN ('ACTIVE', 'COMPLETED')
    );
