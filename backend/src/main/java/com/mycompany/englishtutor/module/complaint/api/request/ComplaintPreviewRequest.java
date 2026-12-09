package com.mycompany.englishtutor.module.complaint.api.request;

import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintCaseType;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Xem trước số tiền theo tình huống và số buổi đã dạy, chưa thay đổi gì. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ComplaintPreviewRequest {

    @NotNull(message = "Vui lòng chọn tình huống")
    ComplaintCaseType caseType;

    @NotNull(message = "Vui lòng nhập số buổi đã dạy")
    @Min(value = 0, message = "Số buổi đã dạy không hợp lệ")
    Integer sessionsTaught;
}
