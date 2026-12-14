package com.mycompany.englishtutor.module.quiz.api.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AddSystemSkillRequest {
    @NotBlank(message = "Mã kỹ năng không được để trống")
    @Size(max = 50, message = "Mã kỹ năng tối đa 50 ký tự")
    private String skillCode;
}
