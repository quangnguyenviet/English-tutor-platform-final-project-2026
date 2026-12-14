package com.mycompany.englishtutor.module.complaint.api.request;

import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;
import com.mycompany.englishtutor.module.complaint.domain.enums.RequestOutcome;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Sửa thông tin người yêu cầu, mong muốn và lý do khi đơn còn Chờ xử lý. Không đổi lớp. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ComplaintUpdateRequest {

    @NotBlank(message = "Vui lòng nhập họ tên người yêu cầu")
    @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
    String complainantName;

    @NotBlank(message = "Vui lòng nhập số điện thoại người yêu cầu")
    @Pattern(regexp = "^(0|\\+84)[0-9]{9,10}$", message = "Số điện thoại không hợp lệ")
    String complainantPhone;

    @NotNull(message = "Vui lòng chọn vai trò người yêu cầu")
    ComplainantRole complainantRole;

    @NotNull(message = "Vui lòng chọn mong muốn hủy lớp hoặc ghép lại")
    RequestOutcome desiredOutcome;

    @NotBlank(message = "Vui lòng nhập lý do")
    String complaintContent;
}
