package com.mycompany.englishtutor.module.matching.api.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Form "Nhận tư vấn tìm gia sư": chỉ họ tên và số điện thoại. */
public record ConsultationRequest(
        @NotBlank(message = "Họ tên không được để trống")
                @Size(min = 2, max = 100, message = "Họ tên từ 2 đến 100 ký tự") String fullName,
        @NotBlank(message = "Số điện thoại không được để trống") String phone) {}
