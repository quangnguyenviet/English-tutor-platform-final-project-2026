package com.mycompany.englishtutor.module.matching.api.response;

import java.util.List;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ParentCheckResponse {

    @Schema(description = "SĐT đã thuộc về một phụ huynh trong hệ thống")
    boolean exists;

    @Schema(description = "Họ tên đang nhập khớp với phụ huynh đã có. True khi SĐT chưa tồn tại")
    boolean nameMatches;

    @Schema(description = "Họ tên phụ huynh đã lưu, null khi SĐT chưa tồn tại")
    String parentName;

    @Schema(description = "Họ tên các con đã có tài khoản học sinh của phụ huynh này (rỗng khi SĐT chưa tồn tại)")
    List<String> childNames;
}
