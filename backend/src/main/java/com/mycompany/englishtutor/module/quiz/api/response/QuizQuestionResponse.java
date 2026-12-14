package com.mycompany.englishtutor.module.quiz.api.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Một câu hỏi trắc nghiệm trong chi tiết quiz (gia sư view, có kèm đáp án đúng). */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class QuizQuestionResponse {

    @Schema(example = "101")
    Long questionId;

    @Schema(example = "1")
    Integer questionNumber;

    @Schema(example = "She ___ to Da Nang last summer.")
    String questionText;

    @Schema(example = "go")
    String optionA;

    @Schema(example = "goes")
    String optionB;

    @Schema(example = "went")
    String optionC;

    @Schema(example = "gone")
    String optionD;

    @Schema(description = "Đáp án đúng", example = "C")
    String correctAnswer;

    @Schema(description = "Giải thích (tuỳ chọn)")
    String explanation;

    @Schema(description = "Mức CEFR (tuỳ chọn)", example = "A2")
    String cefrLevel;

    @Schema(description = "ID skill thuộc lớp (null nếu câu không gắn skill)", example = "12")
    Long classSkillId;

    @Schema(description = "Mã kỹ năng hệ thống hoặc mã hiển thị của skill lớp", example = "past_simple")
    String skillCode;
}
