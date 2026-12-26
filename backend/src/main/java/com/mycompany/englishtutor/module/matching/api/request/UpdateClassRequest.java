package com.mycompany.englishtutor.module.matching.api.request;

import java.math.BigDecimal;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import com.mycompany.englishtutor.shared.validation.ThousandVnd;
import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Cập nhật một phần lớp cần gia sư: trường nào gửi lên thì cập nhật trường đó.
 * Lớp {@code NEW} sửa được toàn bộ; lớp {@code REMATCH} chỉ sửa
 * {@code pricePerSession}, {@code classRequirement}, {@code learningGoal}, {@code tutorRequirement}.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class UpdateClassRequest {

    @Size(max = 50, message = "Khối lớp tối đa 50 ký tự")
    @Schema(description = "Khối lớp của học sinh", example = "Lớp 10")
    String grade;

    @Pattern(regexp = "^(MALE|FEMALE|ANY)$", message = "Yêu cầu giới tính không hợp lệ")
    String genderRequirement;

    @Pattern(regexp = "^(SHORT_TERM|REGULAR)$", message = "Loại lớp không hợp lệ")
    String durationType;

    @Size(max = 100, message = "Tỉnh/thành tối đa 100 ký tự")
    String province;

    @Size(max = 100, message = "Phường/xã tối đa 100 ký tự")
    String ward;

    @Size(max = 255, message = "Địa chỉ học tối đa 255 ký tự")
    String address;

    @Schema(description = "Mục tiêu học tập", example = "Đạt IELTS 6.5 trong 6 tháng")
    String learningGoal;

    @Schema(description = "Yêu cầu lớp học / môn học", example = "Luyện IELTS từ 5.0 lên 6.5")
    String classRequirement;

    @Pattern(regexp = "^(ONLINE|AT_HOME)$", message = "Hình thức học phải là ONLINE hoặc AT_HOME")
    @Schema(description = "Hình thức học (ONLINE / AT_HOME)", example = "ONLINE")
    String teachingMode;

    @DecimalMin(value = "10000", message = "Học phí mỗi buổi phải lớn hơn 10.000 VNĐ")
    @Schema(description = "Mức học phí mỗi buổi (VNĐ)", example = "300000")
    @ThousandVnd
    BigDecimal pricePerSession;

    @Min(value = 1, message = "Số buổi mỗi tuần phải lớn hơn 0")
    @Schema(description = "Số buổi mỗi tuần", example = "2")
    Integer sessionsPerWeek;

    @Schema(description = "Lịch học mong muốn", example = "2 buổi/tuần, tối Thứ 3 và Thứ 6")
    String preferredSchedule;

    @Pattern(regexp = "^(60|90|120)$", message = "Thời lượng 1 buổi không hợp lệ")
    @Schema(description = "Thời lượng 1 buổi (phút): 60, 90 hoặc 120", example = "90")
    String sessionDurationMinutes;

    @Schema(description = "Yêu cầu đối với gia sư", example = "Gia sư IELTS 7.5 trở lên")
    String tutorRequirement;

    @DecimalMin(value = "0", message = "Tỷ lệ phí nhận lớp không được âm")
    @DecimalMax(value = "50", message = "Tỷ lệ phí nhận lớp tối đa 50%")
    @Schema(description = "Tỷ lệ phí nhận lớp (%) — khoảng 0–50", example = "40")
    BigDecimal feePercentage;
}
