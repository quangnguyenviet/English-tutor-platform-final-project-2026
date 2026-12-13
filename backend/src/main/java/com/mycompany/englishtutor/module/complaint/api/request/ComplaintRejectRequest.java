package com.mycompany.englishtutor.module.complaint.api.request;

import jakarta.validation.constraints.NotBlank;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Nhân viên hỗ trợ từ chối đơn kèm lý do (không đủ điều kiện, ngoài quy định). */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ComplaintRejectRequest {

    @NotBlank(message = "Vui lòng nhập lý do từ chối")
    String reason;
}
