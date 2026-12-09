package com.mycompany.englishtutor.module.tutor.api.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Gia sư tự nhập hoặc sửa tài khoản nhận tiền. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class TutorBankAccountRequest {

    @NotBlank(message = "Vui lòng nhập tên chủ tài khoản")
    @Size(max = 100, message = "Tên chủ tài khoản tối đa 100 ký tự")
    String accountName;

    @NotBlank(message = "Vui lòng nhập tên ngân hàng")
    @Size(max = 100, message = "Tên ngân hàng tối đa 100 ký tự")
    String bankName;

    @NotBlank(message = "Vui lòng nhập số tài khoản")
    @Pattern(regexp = "\\d{6,20}", message = "Số tài khoản gồm 6 đến 20 chữ số")
    String accountNumber;
}
