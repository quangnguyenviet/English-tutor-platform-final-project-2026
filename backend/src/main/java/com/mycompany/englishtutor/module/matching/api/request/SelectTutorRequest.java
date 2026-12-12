package com.mycompany.englishtutor.module.matching.api.request;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Lễ tân/Admin chọn gia sư từ danh sách ứng tuyển (UC-REC-03, UC-ADM-02).
 * Đơn ở trạng thái Đã đăng/Đang ghép lại không sửa được qua PUT class-requests,
 * nên các thông tin chốt cùng lúc chọn gia sư (tên học sinh, học phí, lịch học...) gửi kèm ở đây.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class SelectTutorRequest {

    @NotNull(message = "Vui lòng chọn đơn ứng tuyển của gia sư")
    @Schema(description = "ID đơn ứng tuyển được chọn", example = "5")
    Long applicationId;

    @Size(max = 100, message = "Họ tên học sinh tối đa 100 ký tự")
    @Schema(description = "Họ tên học sinh (bắt buộc nếu đơn chưa có)", example = "Lê Hoàng Nam")
    String studentName;

    @Schema(description = "Mức học phí mỗi buổi (VNĐ)", example = "300000")
    BigDecimal pricePerSession;

    @Schema(description = "Số buổi mỗi tuần", example = "2")
    Integer sessionsPerWeek;

    @Schema(description = "Lịch học mong muốn", example = "2 buổi/tuần, tối Thứ 3 và Thứ 6")
    String preferredSchedule;

    @Pattern(regexp = "^(ONLINE|AT_HOME)$", message = "Hình thức học phải là ONLINE hoặc AT_HOME")
    @Schema(description = "Hình thức học (ONLINE / AT_HOME)", example = "ONLINE")
    String teachingMode;

    @Pattern(regexp = "^(SHORT_TERM|REGULAR)$", message = "Loại lớp không hợp lệ")
    String durationType;

    @Size(max = 100, message = "Tỉnh/thành tối đa 100 ký tự")
    String province;

    @Size(max = 100, message = "Phường/xã tối đa 100 ký tự")
    String ward;

    @Size(max = 255, message = "Địa chỉ học tối đa 255 ký tự")
    String address;

    @Schema(description = "Ngày diễn ra buổi học thử (buổi đầu tiên trong lịch học)", example = "2026-10-28")
    LocalDate trialDate;

    @Schema(description = "Giờ bắt đầu buổi học thử", example = "19:30")
    LocalTime trialStartTime;

    @Schema(description = "Giờ kết thúc buổi học thử", example = "21:00")
    LocalTime trialEndTime;
}
