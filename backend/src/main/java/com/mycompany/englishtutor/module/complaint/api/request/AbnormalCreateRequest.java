package com.mycompany.englishtutor.module.complaint.api.request;

import java.math.BigDecimal;

import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;

import jakarta.validation.constraints.*;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Nhân viên hỗ trợ gửi đơn giao dịch bất thường cho Kế toán. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class AbnormalCreateRequest {

    @NotNull(message = "Vui lòng chọn lớp")
    Long classId;

    @NotNull(message = "Vui lòng chọn người yêu cầu")
    ComplainantRole requesterRole;

    @NotBlank(message = "Vui lòng nhập họ tên người yêu cầu")
    @Size(max = 100)
    String requesterName;

    @NotBlank(message = "Vui lòng nhập số điện thoại")
    @Pattern(regexp = "^(0|\\+84)[0-9]{9,10}$", message = "Số điện thoại không hợp lệ")
    String requesterPhone;

    @NotNull(message = "Vui lòng nhập số tiền")
    @Positive(message = "Số tiền phải lớn hơn 0")
    @Digits(integer = 12, fraction = 0, message = "Số tiền không hợp lệ")
    BigDecimal amount;

    @NotBlank(message = "Vui lòng nhập lý do")
    String reason;

    @NotBlank(message = "Vui lòng nhập tên chủ tài khoản")
    @Size(max = 100)
    String recipientName;

    @NotBlank(message = "Vui lòng nhập tên ngân hàng")
    @Size(max = 100)
    String bankName;

    @NotBlank(message = "Vui lòng nhập số tài khoản")
    @Size(max = 30)
    String bankAccountNumber;
}
