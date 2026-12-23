package com.mycompany.englishtutor.module.tutor.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.mycompany.englishtutor.module.tutor.api.request.OpenToTeachingRequest;
import com.mycompany.englishtutor.module.tutor.api.request.TutorProfileUpsertRequest;
import com.mycompany.englishtutor.module.tutor.api.response.TutorProfileResponse;
import com.mycompany.englishtutor.module.tutor.api.response.TutorStorageResponse;
import com.mycompany.englishtutor.module.tutor.service.TutorProfileService;
import com.mycompany.englishtutor.module.tutor.service.TutorStorageService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * [B1 - Gia sư] Controller hồ sơ của chính gia sư đang đăng nhập (/api/v1/tutors/me/**).
 * Mọi hàm đều @PreAuthorize("hasRole('TUTOR')"); id gia sư lấy từ token trong Service, không nhận từ client.
 * Lưu ý: controller này trả DTO trực tiếp (không bọc ApiResponse) - xem R17 trong Plan.
 */
@Slf4j
@RestController
@RequestMapping("/api/v1/tutors")
@RequiredArgsConstructor
@Tag(name = "Tutor Profile", description = "Tutor profile management APIs")
public class TutorProfileController {
//hi
    private final TutorProfileService tutorProfileService;
    private final TutorStorageService tutorStorageService;

    @GetMapping("/me/storage")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Widget gói lưu trữ tài liệu buổi học (V30): quota gói + dung lượng đã dùng",
            security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Storage status retrieved successfully"),
            @ApiResponse(responseCode = "401", description = "Unauthorized"),
            @ApiResponse(responseCode = "404", description = "Tutor profile not found")
    })
    /** GET /me/storage: gói lưu trữ tài liệu buổi học (hạn mức và dung lượng đã dùng). */
    public ResponseEntity<TutorStorageResponse> getStorage() {
        return ResponseEntity.ok(tutorStorageService.getMyStorage());
    }

    @GetMapping("/me/profile")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Get current tutor profile", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Profile retrieved successfully"),
            @ApiResponse(responseCode = "401", description = "Unauthorized"),
            @ApiResponse(responseCode = "404", description = "Tutor profile not found")
    })
    /** GET /me/profile: lấy hồ sơ đầy đủ của gia sư hiện tại (kèm các danh sách con). */
    public ResponseEntity<TutorProfileResponse> getProfile() {
        return ResponseEntity.ok(tutorProfileService.getProfile());
    }

    @PostMapping(value = "/me/profile", consumes = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Create or update tutor profile", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Profile updated successfully"),
            @ApiResponse(responseCode = "201", description = "Profile created successfully"),
            @ApiResponse(responseCode = "401", description = "Unauthorized"),
            @ApiResponse(responseCode = "400", description = "Invalid request")
    })
    /** POST /me/profile: lưu (tạo/sửa) hồ sơ. Hành vi phụ thuộc trạng thái hồ sơ (PENDING bị từ chối, ACTIVE chỉ sửa trường cho phép). */
    public ResponseEntity<TutorProfileResponse> upsertProfile(
            @RequestBody @Valid TutorProfileUpsertRequest request) {

        log.info("Received profile upsert request for tutor");
        TutorProfileResponse response = tutorProfileService.upsertProfile(request);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/me/profile/avatar")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Upload tutor avatar", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Avatar uploaded successfully"),
            @ApiResponse(responseCode = "401", description = "Unauthorized"),
            @ApiResponse(responseCode = "400", description = "Invalid file")
    })
    /** POST /me/profile/avatar: tải ảnh đại diện lên MinIO, trả URL; gia sư lưu URL này vào hồ sơ ở bước lưu. */
    public ResponseEntity<Map<String, String>> uploadAvatar(
            @RequestParam("avatar") MultipartFile avatar) {

        String avatarUrl = tutorProfileService.uploadAvatar(avatar);
        return ResponseEntity.ok(Map.of("avatarUrl", avatarUrl));
    }

    @PostMapping("/me/profile/credentials/upload")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Upload credential files", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Files uploaded successfully"),
            @ApiResponse(responseCode = "401", description = "Unauthorized"),
            @ApiResponse(responseCode = "400", description = "Invalid files")
    })
    /** POST /me/profile/credentials/upload: tải các tệp bằng cấp/chứng chỉ trước, trả danh sách URL để gắn vào từng bằng cấp khi lưu hồ sơ. */
    public ResponseEntity<List<String>> uploadCredentialFiles(
            @RequestParam("files") List<MultipartFile> files) {

        List<String> fileUrls = tutorProfileService.uploadCredentialFiles(files);
        return ResponseEntity.ok(fileUrls);
    }

    @PostMapping("/me/profile/submit")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Submit tutor profile for review", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Profile submitted successfully"),
            @ApiResponse(responseCode = "401", description = "Unauthorized"),
            @ApiResponse(responseCode = "409", description = "Profile already submitted")
    })
    /** POST /me/profile/submit: gửi hồ sơ cho nhân viên duyệt (đặt PENDING). BE không kiểm hồ sơ đủ thông tin, chỉ FE kiểm (R13). */
    public ResponseEntity<TutorProfileResponse> submitForReview() {
        return ResponseEntity.ok(tutorProfileService.submitForReview());
    }

    @PatchMapping("/me/open-to-teaching")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Bật/tắt chế độ \"Đang mở nhận lớp\" (tutors.is_open_to_teaching)", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Open-to-teaching flag updated"),
            @ApiResponse(responseCode = "400", description = "Missing open flag"),
            @ApiResponse(responseCode = "401", description = "Unauthorized"),
            @ApiResponse(responseCode = "404", description = "Tutor profile not found")
    })
    /** PATCH /me/open-to-teaching: bật/tắt cờ "đang mở nhận lớp", không đổi trạng thái duyệt. */
    public ResponseEntity<TutorProfileResponse> setOpenToTeaching(
            @RequestBody @Valid OpenToTeachingRequest request) {
        return ResponseEntity.ok(tutorProfileService.setOpenToTeaching(request.getOpen()));
    }

    @PostMapping("/me/profile/cancel")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Hủy duyệt hồ sơ gia sư (quay về INCOMPLETE)", security = @SecurityRequirement(name = "bearerAuth"))
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Profile cancelled, status changed to INCOMPLETE"),
            @ApiResponse(responseCode = "401", description = "Unauthorized"),
            @ApiResponse(responseCode = "404", description = "Tutor profile not found"),
            @ApiResponse(responseCode = "409", description = "Profile is not in PENDING status")
    })
    /** POST /me/profile/cancel: rút hồ sơ đang chờ duyệt về INCOMPLETE (chỉ khi PENDING, không thì 409). Giao diện chưa có nút gọi (R12). */
    public ResponseEntity<TutorProfileResponse> cancelForReview() {
        return ResponseEntity.ok(tutorProfileService.cancelProfileForReview());
    }
}
