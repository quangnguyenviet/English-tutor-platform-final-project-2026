package com.mycompany.englishtutor.module.quiz.api.response;

import java.time.OffsetDateTime;
import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Chi tiết quiz (gia sư, sở hữu bài giảng): dùng để mở lại bản nháp và sửa. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class QuizDetailResponse {

    @Schema(example = "42")
    Long quizId;

    @Schema(example = "Quiz ôn tập Past Simple")
    String title;

    @Schema(description = "DRAFT | ASSIGNED | IN_PROGRESS | COMPLETED", example = "DRAFT")
    String status;

    @Schema(description = "Thời điểm học sinh bắt đầu làm quiz")
    OffsetDateTime startedAt;

    @Schema(description = "Bài giảng quiz gắn với (V16: quiz gắn lesson, không gắn buổi)")
    Long lessonId;

    @Schema(description = "Toàn bộ câu hỏi (chỉ có ý nghĩa với DRAFT/ASSIGNED của gia sư)")
    List<QuizQuestionResponse> questions;
}
