package com.mycompany.englishtutor.module.matching.api.request;

import java.math.BigDecimal;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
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

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class CreateClassRequest {

    @NotBlank(message = "Họ tên phụ huynh không được để trống")
    @Schema(description = "Họ tên phụ huynh", example = "Trần Thị Lan")
    String parentName;

    @NotBlank(message = "Số điện thoại không được để trống")
    @Pattern(regexp = "^(0|\\+84|84)(3|5|7|8|9)\\d{8}$", message = "Vui lòng nhập đúng số điện thoại.")
    @Schema(description = "Số điện thoại liên hệ", example = "0987654321")
    String phone;

    @Size(max = 100, message = "Họ tên học sinh tối đa 100 ký tự")
    @Schema(description = "Họ tên học sinh (không bắt buộc, chốt sau ở bước chọn gia sư)", example = "Lê Hoàng Nam")
    String studentName;

    @Schema(description = "Khối lớp của học sinh", example = "Lớp 10")
    String grade;

    @Schema(description = "Trường học hiện tại", example = "THPT Chuyên Chu Văn An")
    String school;

    @Schema(description = "Mục tiêu học tập", example = "Đạt IELTS 6.5 trong 6 tháng")
    String learningGoal;

    @Schema(description = "Yêu cầu lớp học / môn học; để trống thì hệ thống tự sinh từ mục tiêu học",
            example = "Luyện IELTS từ 5.0 lên 6.5, tập trung Speaking và Grammar")
    String classRequirement;

    @Pattern(regexp = "^(MALE|FEMALE|ANY)$", message = "Yêu cầu giới tính không hợp lệ")
    @Schema(description = "Yêu cầu giới tính gia sư (MALE / FEMALE / ANY), không bắt buộc", example = "FEMALE")
    String genderRequirement;

    @Min(value = 1, message = "Số buổi mỗi tuần phải lớn hơn 0")
    @Schema(description = "Số buổi mỗi tuần", example = "2")
    Integer sessionsPerWeek;

    @NotBlank(message = "Hình thức học không được để trống")
    @Pattern(regexp = "^(ONLINE|AT_HOME)$", message = "Hình thức học phải là ONLINE hoặc AT_HOME")
    @Schema(description = "Hình thức học (ONLINE / AT_HOME)", example = "ONLINE")
    String teachingMode;

    @NotNull(message = "Mức học phí mỗi buổi không được để trống")
    @DecimalMin(value = "10000", message = "Học phí mỗi buổi phải lớn hơn 10.000 VNĐ")
    @Schema(description = "Mức học phí mỗi buổi (VNĐ)", example = "300000")
    BigDecimal pricePerSession;

    @Schema(description = "Lịch học mong muốn", example = "2 buổi/tuần, tối Thứ 3 và Thứ 6")
    String preferredSchedule;

    @Schema(description = "Yêu cầu đối với gia sư", example = "Gia sư IELTS 7.5 trở lên, có kinh nghiệm dạy THPT")
    String tutorRequirement;

    @Pattern(regexp = "^(SHORT_TERM|REGULAR)$", message = "Loại lớp không hợp lệ")
    @Schema(description = "Loại lớp học (SHORT_TERM / REGULAR)", example = "REGULAR")
    String durationType;

    @DecimalMin(value = "0", message = "Tỷ lệ phí nhận lớp không được âm")
    @DecimalMax(value = "50", message = "Tỷ lệ phí nhận lớp tối đa 50%")
    @Schema(description = "Tỷ lệ phí nhận lớp (%) — mặc định 35 (lớp từ 3 tháng trở lên), lớp dưới 3 tháng 25, khoảng 0–50", example = "35")
    @Builder.Default
    BigDecimal feePercentage = BigDecimal.valueOf(35);

    @Size(max = 100, message = "Tỉnh/thành tối đa 100 ký tự")
    @Schema(description = "Tỉnh / Thành phố nơi học", example = "Hà Nội")
    String province;

    @Size(max = 100, message = "Phường/xã tối đa 100 ký tự")
    @Schema(description = "Phường / Xã nơi học", example = "Thanh Xuân")
    String ward;

    @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
    @Schema(description = "Địa chỉ học chi tiết (bắt buộc khi học tại nhà)", example = "Số 12, ngõ 45 đường Nguyễn Trãi")
    String address;
}
