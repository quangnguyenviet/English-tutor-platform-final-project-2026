package com.mycompany.englishtutor.module.complaint.api.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Nhân viên hỗ trợ sửa thông tin nhận tiền sau khi Kế toán trả lại, rồi gửi lại cho Kế toán. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class TransferInfoRequest {

    @NotBlank(message = "Vui lòng nhập tên người nhận")
    String recipientName;

    @NotBlank(message = "Vui lòng nhập tên ngân hàng")
    String bankName;

    @NotBlank(message = "Vui lòng nhập số tài khoản")
    String bankAccountNumber;
}
