package com.mycompany.englishtutor.module.tutor.api.request;

import java.time.LocalDate;
import java.util.List;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Size;

import com.mycompany.englishtutor.shared.validation.ThousandVnd;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

import lombok.AccessLevel;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class TutorProfileUpsertRequest {
    // User fields
    @NotBlank(message = "Vui lòng nhập họ và tên")
    String fullName;

    @Past(message = "Ngày sinh phải ở trong quá khứ")
    LocalDate dateOfBirth;

    String gender; // MALE, FEMALE, OTHER

    @Size(min = 10, max = 15, message = "Số điện thoại không hợp lệ")
    String phone;

    // Tutor fields
    @NotBlank(message = "Vui lòng nhập địa chỉ")
    @Size(max = 500, message = "Địa chỉ tối đa 500 ký tự")
    String address;

    @Size(max = 100, message = "Quê quán tối đa 100 ký tự")
    String hometown;

    @NotBlank(message = "Vui lòng nhập trường đại học")
    @Size(max = 200, message = "Tên trường tối đa 200 ký tự")
    String university;

    @NotBlank(message = "Vui lòng chọn trạng thái học vấn")
    String educationStatus;

    @Size(max = 200, message = "Chuyên ngành tối đa 200 ký tự")
    String major;

    @NotBlank(message = "Vui lòng nhập phần giới thiệu")
    String bio;

    @Size(max = 500, message = "Đường dẫn video tối đa 500 ký tự")
    String videoUrl;

    String avatarUrl;

    // Nested DTOs
    @jakarta.validation.Valid
    List<ServiceAreaDto> serviceAreas;
    @jakarta.validation.Valid
    List<SpecialtyDto> specialties;
    @jakarta.validation.Valid
    List<PriceDto> prices;
    @jakarta.validation.Valid
    List<AvailabilityDto> availabilities;
    @jakarta.validation.Valid
    List<CredentialDto> credentials;
    @jakarta.validation.Valid
    List<ExperienceDto> experiences;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ServiceAreaDto {
        @NotBlank(message = "Vui lòng chọn tỉnh/thành cho khu vực dạy")
        @Size(max = 100, message = "Tên tỉnh/thành tối đa 100 ký tự")
        String province;
        @Size(max = 100, message = "Tên quận/huyện tối đa 100 ký tự")
        String district;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SpecialtyDto {
        @NotBlank(message = "Vui lòng nhập tên chuyên môn")
        @Size(max = 100, message = "Tên chuyên môn tối đa 100 ký tự")
        String specialty;
        @Size(max = 50, message = "Cấp độ tối đa 50 ký tự")
        String gradeLevel;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PriceDto {
        @NotBlank(message = "Vui lòng chọn hình thức dạy cho từng dòng học phí")
        String teachingMode;

        @NotNull(message = "Vui lòng nhập học phí mỗi buổi")
        @jakarta.validation.constraints.Min(value = 1, message = "Học phí mỗi buổi phải lớn hơn 0")
        @ThousandVnd
        Integer pricePerSession;

        @Size(max = 100, message = "Tên chương trình tối đa 100 ký tự")
        String program;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AvailabilityDto {
        @NotNull(message = "Day of week is required")
        @jakarta.validation.constraints.Min(value = 1, message = "Day of week must be between 1 and 7")
        @jakarta.validation.constraints.Max(value = 7, message = "Day of week must be between 1 and 7")
        Integer dayOfWeek;

        @NotBlank(message = "Time slot is required")
        String timeSlot;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CredentialDto {
        @NotBlank(message = "Vui lòng nhập tên chứng chỉ")
        @Size(max = 200, message = "Tên chứng chỉ tối đa 200 ký tự")
        String title;

        @NotBlank(message = "Vui lòng chọn loại chứng chỉ")
        String type;

        @Size(max = 20, message = "Điểm số tối đa 20 ký tự")
        String score;

        @NotBlank(message = "Vui lòng tải file minh chứng")
        String fileUrl;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ExperienceDto {
        @NotBlank(message = "Vui lòng nhập vị trí")
        @Size(max = 150, message = "Vị trí tối đa 150 ký tự")
        String role;

        @Size(max = 150, message = "Đơn vị tối đa 150 ký tự")
        String organization;

        @Size(max = 100, message = "Thời gian tối đa 100 ký tự")
        String period;
    }
}
