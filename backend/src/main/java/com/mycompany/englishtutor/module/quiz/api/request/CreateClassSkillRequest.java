package com.mycompany.englishtutor.module.quiz.api.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class CreateClassSkillRequest {
    @NotBlank(message = "Tên kỹ năng không được để trống")
    @Size(max = 100, message = "Tên kỹ năng tối đa 100 ký tự")
    private String name;

    @Size(max = 2000, message = "Mô tả kỹ năng tối đa 2000 ký tự")
    private String description;
}
