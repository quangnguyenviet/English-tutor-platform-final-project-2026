package com.mycompany.englishtutor.module.student.api;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

/** {@code responseMs}: thời gian từ lúc thẻ hiện ra đến lúc chọn đáp án; dùng suy ra điểm SM-2. */
public record ReviewAnswerRequest(
        @NotBlank(message = "Vui lòng chọn đáp án")
        @Pattern(regexp = "^[A-Da-d]$", message = "Đáp án phải là A, B, C hoặc D")
        String selectedAnswer,
        @Min(value = 0, message = "Thời gian trả lời không hợp lệ")
        Integer responseMs) {}
