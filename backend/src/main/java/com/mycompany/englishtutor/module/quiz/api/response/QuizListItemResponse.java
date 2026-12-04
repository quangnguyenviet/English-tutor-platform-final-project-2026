package com.mycompany.englishtutor.module.quiz.api.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Quiz trong danh sách "Quiz buổi học" của chi tiết buổi học. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class QuizListItemResponse {

    @Schema(example = "42")
    Long quizId;

    @Schema(example = "Quiz ôn tập Past Simple")
    String title;

    @Schema(description = "DRAFT | ASSIGNED | IN_PROGRESS | COMPLETED", example = "DRAFT")
    String status;

    @Schema(example = "5")
    Integer totalQuestions;
}
