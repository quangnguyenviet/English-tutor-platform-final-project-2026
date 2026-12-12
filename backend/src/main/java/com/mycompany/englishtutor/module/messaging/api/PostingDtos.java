package com.mycompany.englishtutor.module.messaging.api;

import java.math.BigDecimal;
import java.util.List;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** DTO tin đăng "Lớp cần gia sư" của phụ huynh. */
public final class PostingDtos {

    private PostingDtos() {}

    /** Dữ liệu từ form đăng tin; tỉnh/phường để trống thì lấy từ hồ sơ phụ huynh. */
    public record CreatePostingRequest(
            @Size(max = 100, message = "Họ tên của con tối đa 100 ký tự") String studentName,
            @NotBlank(message = "Vui lòng chọn khối lớp")
                    @Size(max = 50, message = "Khối lớp tối đa 50 ký tự") String studentGrade,
            @NotBlank(message = "Vui lòng nhập mục đích học")
                    @Size(max = 255, message = "Mục đích học tối đa 255 ký tự") String purpose,
            @Size(max = 100) String province,
            @Size(max = 100, message = "Phường/xã tối đa 100 ký tự") String ward,
            @NotNull(message = "Vui lòng chọn số buổi mỗi tuần")
                    @Min(value = 1, message = "Số buổi mỗi tuần từ 1 đến 5") @Max(value = 5, message = "Số buổi mỗi tuần từ 1 đến 5")
                    Integer sessionsPerWeek,
            /** 60/90/120 phút; null là "thỏa thuận thêm". */
            @Pattern(regexp = "60|90|120", message = "Thời lượng 1 buổi không hợp lệ")
                    String sessionDurationMinutes,
            @DecimalMin(value = "10000", message = "Học phí mỗi buổi tối thiểu 10.000 VNĐ") BigDecimal referencePrice,
            @NotNull(message = "Vui lòng chọn hình thức học")
                    @Pattern(regexp = "ONLINE|AT_HOME", message = "Hình thức học không hợp lệ") String teachingMode,
            @Size(max = 1000, message = "Mô tả tối đa 1000 ký tự") String note,
            @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự") String address,
            @Pattern(regexp = "MALE|FEMALE|ANY", message = "Yêu cầu giới tính không hợp lệ") String genderRequirement,
            @Pattern(regexp = "STUDENT|TEACHER|ANY", message = "Yêu cầu gia sư không hợp lệ") String tutorRequirement,
            @Pattern(regexp = "SHORT_TERM|REGULAR", message = "Loại lớp không hợp lệ") String durationType,
            @Size(max = 255, message = "Thời gian có thể học tối đa 255 ký tự") String availableTime,
            /** Hồ sơ con đã có; null là học sinh mới. */
            Long studentId) {}

    public record ChildItem(Long id, String fullName, String grade) {}

    public record CancelPostingRequest(@Size(max = 500) String reason) {}

    public record PostingItem(
            Long id,
            String status,
            String studentName,
            String studentGrade,
            String purpose,
            String province,
            String ward,
            Integer sessionsPerWeek,
            Integer sessionDurationMinutes,
            BigDecimal referencePrice,
            String teachingMode,
            String note,
            String address,
            String genderRequirement,
            String tutorRequirement,
            String durationType,
            String availableTime,
            String cancelReason,
            int applicantCount,
            Long classId,
            String createdAt) {}

    public record ApplicantItem(
            Long applicationId,
            Long tutorId,
            String tutorName,
            String avatarUrl,
            String university,
            String bio,
            String message,
            String status,
            Long roomId,
            String appliedAt) {}

    public record ApplicantsResponse(PostingItem posting, List<ApplicantItem> applicants) {}
}
