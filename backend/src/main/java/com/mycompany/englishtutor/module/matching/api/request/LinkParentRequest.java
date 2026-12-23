package com.mycompany.englishtutor.module.matching.api.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Gắn một đơn lớp cần gia sư vào hồ sơ phụ huynh khác (đã có hoặc tạo mới theo SĐT). */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class LinkParentRequest {

    @NotBlank(message = "Họ tên phụ huynh không được để trống")
    @Size(max = 100, message = "Họ tên phụ huynh tối đa 100 ký tự")
    @Schema(description = "Họ tên phụ huynh", example = "Trần Thị Lan")
    String parentName;

    @NotBlank(message = "Số điện thoại không được để trống")
    @Pattern(regexp = "^(0|\\+84|84)(3|5|7|8|9)\\d{8}$", message = "Vui lòng nhập đúng số điện thoại.")
    @Schema(description = "Số điện thoại phụ huynh", example = "0987654321")
    String phone;

    @Email(message = "Email phụ huynh không hợp lệ")
    @Size(max = 100, message = "Email phụ huynh tối đa 100 ký tự")
    @Schema(description = "Email phụ huynh — chỉ áp dụng khi tạo hồ sơ mới", example = "lan.tran@gmail.com")
    String email;
}
