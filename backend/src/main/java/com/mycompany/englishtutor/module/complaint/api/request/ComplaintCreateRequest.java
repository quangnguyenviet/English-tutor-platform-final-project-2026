package com.mycompany.englishtutor.module.complaint.api.request;

import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintCaseType;
import com.mycompany.englishtutor.module.complaint.domain.enums.RequestOutcome;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Min;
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

/** Nhân viên hỗ trợ/Admin tạo đơn yêu cầu hủy lớp hoặc ghép lại gia sư tại quầy. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ComplaintCreateRequest {

    @NotNull(message = "Vui lòng chọn lớp học")
    @Schema(description = "Mã lớp học bị khiếu nại (dạy thử hoặc trong tháng đầu)")
    Long classId;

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

    @Schema(description = "Tình huống Nhân viên hỗ trợ xác định khi nghe điện thoại; bỏ trống thì chọn khi xác nhận xử lý")
    ComplaintCaseType caseType;

    @Min(value = 0, message = "Số buổi đã học không được âm")
    @Schema(description = "Số buổi đã học thực tế; bỏ trống thì hệ thống đếm theo lịch học")
    Integer sessionsTaught;
}
