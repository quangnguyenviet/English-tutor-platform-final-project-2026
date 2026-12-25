package com.mycompany.englishtutor.module.classroom.api.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Body gia sư tự cập nhật mục tiêu học và khối lớp riêng của một lớp —
 * tách khỏi hồ sơ chung {@code students.learning_goal}/{@code students.grade}
 * vì một học sinh có thể học nhiều lớp với mục tiêu/khối lớp khác nhau.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class UpdateClassProfileRequest {

    @Size(max = 1000, message = "Mục tiêu học tập tối đa 1000 ký tự")
    @Schema(description = "Mục tiêu học tập riêng của lớp này", example = "Luyện Speaking cho IELTS 6.5")
    String learningGoal;

    @Size(max = 20, message = "Khối lớp tối đa 20 ký tự")
    @Schema(description = "Khối lớp riêng của lớp này", example = "Lớp 9")
    String grade;
}
