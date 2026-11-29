package com.mycompany.englishtutor.module.messaging.api;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Hồ sơ phụ huynh: họ tên bắt buộc; SĐT, mục đích học, khu vực và địa chỉ được để trống (phụ huynh xóa thông tin ở trang cá nhân).
 * Ô trống được chuẩn hóa về {@code null}; thiếu thông tin thì chưa nhắn tin mới hay đăng tin được.
 */
public record ParentProfileRequest(
        String phone,
        @NotBlank(message = "Họ tên không được để trống") @Size(min = 2, max = 100, message = "Họ tên từ 2 đến 100 ký tự") String fullName,
        @Size(max = 255, message = "Mục đích học tối đa 255 ký tự") String purpose,
        @Size(max = 100) String province,
        @Size(max = 100, message = "Phường/xã tối đa 100 ký tự") String ward,
        @Size(min = 5, max = 500, message = "Địa chỉ từ 5 đến 500 ký tự") String address) {

    public ParentProfileRequest {
        phone = blankToNull(phone);
        purpose = blankToNull(purpose);
        province = blankToNull(province);
        ward = blankToNull(ward);
        address = blankToNull(address);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.strip();
    }
}
