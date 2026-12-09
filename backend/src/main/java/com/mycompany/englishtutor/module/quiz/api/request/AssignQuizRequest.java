package com.mycompany.englishtutor.module.quiz.api.request;

import java.time.OffsetDateTime;

import jakarta.validation.constraints.Size;

/** Hạn nộp và lời dặn khi giao bài; cả hai không bắt buộc. */
public record AssignQuizRequest(
        OffsetDateTime deadline,
        @Size(max = 500, message = "Lời dặn tối đa 500 ký tự") String tutorNote) {}
