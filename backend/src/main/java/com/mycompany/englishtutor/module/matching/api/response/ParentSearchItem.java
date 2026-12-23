package com.mycompany.englishtutor.module.matching.api.response;

import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Một kết quả tìm phụ huynh theo SĐT, để Nhân viên hỗ trợ chọn gắn vào đơn. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ParentSearchItem {

    @Schema(description = "ID hồ sơ phụ huynh")
    Long id;

    @Schema(description = "Họ tên phụ huynh")
    String fullName;

    @Schema(description = "Số điện thoại")
    String phone;

    @Schema(description = "Họ tên các con đã có tài khoản học sinh của phụ huynh này")
    List<String> childNames;
}
