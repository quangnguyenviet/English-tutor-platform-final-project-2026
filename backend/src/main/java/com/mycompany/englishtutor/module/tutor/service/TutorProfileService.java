package com.mycompany.englishtutor.module.tutor.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.mycompany.englishtutor.module.tutor.api.request.TutorProfileUpsertRequest;
import com.mycompany.englishtutor.module.tutor.api.response.TutorProfileResponse;
import com.mycompany.englishtutor.module.tutor.domain.*;
import com.mycompany.englishtutor.module.tutor.domain.enums.TeachingMode;
import com.mycompany.englishtutor.module.tutor.domain.enums.TimeSlot;
import com.mycompany.englishtutor.module.tutor.repository.*;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class TutorProfileService {

    UserRepository userRepository;
    TutorRepository tutorRepository;
    TutorCredentialRepository tutorCredentialRepository;
    TutorSpecialtyRepository tutorSpecialtyRepository;
    TutorPriceRepository tutorPriceRepository;
    TutorAvailabilityRepository tutorAvailabilityRepository;
    TutorServiceAreaRepository tutorServiceAreaRepository;
    TutorExperienceRepository tutorExperienceRepository;
    StorageService storageService;
    TutorProfileMapper tutorProfileMapper;

    private Long getCurrentUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        return user.getId();
    }

    /** Gia sư xem hồ sơ của chính mình (lấy user từ token, không nhận mã từ FE nên không xem được hồ sơ người khác). */
    @Transactional(readOnly = true)
    public TutorProfileResponse getProfile() {
        Long userId = getCurrentUserId();

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        Tutor tutor = tutorRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_PROFILE_NOT_FOUND));

        return tutorProfileMapper.mapToResponse(user, tutor);
    }

    /**
     * Lưu hồ sơ (tạo mới hoặc cập nhật). Quyền sửa phụ thuộc trạng thái hồ sơ:
     * INCOMPLETE/REJECTED sửa tất cả, PENDING bị khóa, ACTIVE chỉ sửa trường trong danh sách cho phép.
     */
    @Transactional
    public TutorProfileResponse upsertProfile(TutorProfileUpsertRequest request) {
        // Bước 1: xác định gia sư đang đăng nhập; chưa có dòng tutors thì tạo mới ở trạng thái INCOMPLETE.
        Long userId = getCurrentUserId();

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // Get or create tutor
        Tutor tutor = tutorRepository.findById(userId)
                .orElseGet(() -> {
                    Tutor newTutor = Tutor.builder()
                            .user(user)
                            .profileStatus("INCOMPLETE")
                            .build();
                    return tutorRepository.save(newTutor);
                });

        // 1. PENDING → không cho sửa
        if ("PENDING".equals(tutor.getProfileStatus())) {
            throw new AppException(ErrorCode.TUTOR_PROFILE_PENDING);
        }

        // 2. ACTIVE → chỉ cho sửa trường trong whitelist, bỏ qua trường bị khóa
        if ("ACTIVE".equals(tutor.getProfileStatus())) {
            return updateAllowedFieldsOnly(tutor, user, request);
        }

        // 3. INCOMPLETE / REJECTED → sửa tất cả trường
        // Bước 2: cập nhật thông tin cá nhân ở bảng users. Chỉ ghi trường FE có gửi (khác null); SĐT phải chưa ai dùng.
        // Update user fields
        if (request.getFullName() != null) {
            user.setFullName(request.getFullName());
        }
        if (request.getDateOfBirth() != null) {
            user.setDateOfBirth(request.getDateOfBirth());
        }
        if (request.getGender() != null) {
            user.setGender(request.getGender());
        }
        if (request.getPhone() != null) {
            changePhone(user, request.getPhone());
        }
        if (request.getAvatarUrl() != null) {
            user.setAvatarUrl(request.getAvatarUrl());
        }

        userRepository.save(user);

        // Bước 3: cập nhật thông tin gia sư ở bảng tutors (địa chỉ, quê quán, trường, chuyên ngành, giới thiệu, video).
        // Update tutor fields
        if (request.getAddress() != null) {
            tutor.setAddress(request.getAddress());
        }
        if (request.getHometown() != null) {
            tutor.setHometown(request.getHometown());
        }
        if (request.getUniversity() != null) {
            tutor.setUniversity(request.getUniversity());
        }
        if (request.getMajor() != null) {
            tutor.setMajor(request.getMajor());
        }
        if (request.getEducationStatus() != null) {
            tutor.setEducationStatus(request.getEducationStatus());
        }
        if (request.getBio() != null) {
            tutor.setBio(request.getBio());
        }
        if (request.getVideoUrl() != null) {
            tutor.setVideoUrl(request.getVideoUrl());
        }

        tutorRepository.save(tutor);

        // Bước 4: ghi 6 danh sách con theo kiểu "xóa hết cũ rồi chèn lại". Lưu ý: mỗi hàm xóa trước khi kiểm tra rỗng,
        // nên FE không gửi một danh sách (null) cũng làm danh sách đó bị xóa sạch.
        // Update related entities (delete old, insert new)
        updateServiceAreas(tutor, request.getServiceAreas());
        updateSpecialties(tutor, request.getSpecialties());
        updatePrices(tutor, request.getPrices());
        updateAvailabilities(tutor, request.getAvailabilities());
        updateCredentials(tutor, request.getCredentials());
        updateExperiences(tutor, request.getExperiences());

        log.info("Tutor profile upserted for userId: {}", userId);

        return tutorProfileMapper.mapToResponse(user, tutor);
    }

    /** Số điện thoại là duy nhất: báo rõ thay vì để lỗi ràng buộc của database lọt ra. */
    private void changePhone(User user, String phone) {
        if (!phone.equals(user.getPhone()) && userRepository.existsByPhone(phone)) {
            throw new AppException(ErrorCode.PHONE_EXISTED);
        }
        user.setPhone(phone);
    }

    /**
     * Cập nhật chỉ những trường được phép khi hồ sơ đã {@code ACTIVE}.
     * Các trường quan trọng (fullName, dateOfBirth, gender, hometown, university)
     * bị bỏ qua — không được sửa sau khi duyệt.
     */
    private TutorProfileResponse updateAllowedFieldsOnly(
            Tutor tutor, User user, TutorProfileUpsertRequest request) {
        // User fields cho phép sửa
        if (request.getPhone() != null) {
            changePhone(user, request.getPhone());
        }
        if (request.getAvatarUrl() != null) {
            user.setAvatarUrl(request.getAvatarUrl());
        }
        userRepository.save(user);

        // Tutor fields cho phép sửa
        if (request.getAddress() != null) {
            tutor.setAddress(request.getAddress());
        }
        if (request.getEducationStatus() != null) {
            tutor.setEducationStatus(request.getEducationStatus());
        }
        if (request.getBio() != null) {
            tutor.setBio(request.getBio());
        }
        if (request.getVideoUrl() != null) {
            tutor.setVideoUrl(request.getVideoUrl());
        }
        tutorRepository.save(tutor);

        // 6 mảng con — cho phép cập nhật tất cả
        updateServiceAreas(tutor, request.getServiceAreas());
        updateSpecialties(tutor, request.getSpecialties());
        updatePrices(tutor, request.getPrices());
        updateAvailabilities(tutor, request.getAvailabilities());
        updateCredentials(tutor, request.getCredentials());
        updateExperiences(tutor, request.getExperiences());

        log.info("Tutor profile updated (restricted fields) for userId: {}", user.getId());

        return tutorProfileMapper.mapToResponse(user, tutor);
    }

    /** Tải ảnh đại diện lên MinIO (thư mục "avatars") và trả URL; chưa ghi vào hồ sơ, FE giữ URL rồi gửi lại khi lưu hồ sơ. */
    @Transactional
    public String uploadAvatar(MultipartFile avatarFile) {
        // Chỉ cần xác thực user tồn tại (giữ guard)
        getCurrentUserId();

        String avatarUrl = storageService.uploadFile("avatars", avatarFile);
        log.info("Avatar uploaded, url: {}", avatarUrl);
        return avatarUrl;  // FE giữ URL, gửi lại trong upsert payload
    }

    /** Tải các file minh chứng bằng cấp/chứng chỉ lên MinIO (thư mục "credentials"), bỏ qua file rỗng; trả danh sách URL. */
    @Transactional
    public List<String> uploadCredentialFiles(List<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            return List.of();
        }

        List<String> fileUrls = new ArrayList<>();
        for (MultipartFile file : files) {
            if (file != null && !file.isEmpty()) {
                String fileUrl = storageService.uploadFile("credentials", file);
                fileUrls.add(fileUrl);
            }
        }

        log.info("Credential files uploaded, count: {}", fileUrls.size());
        return fileUrls;
    }

    /** Nút "Gửi duyệt": INCOMPLETE/REJECTED -> PENDING để nhân viên hỗ trợ thẩm định (C1). */
    @Transactional
    public TutorProfileResponse submitForReview() {
        Long userId = getCurrentUserId();

        Tutor tutor = tutorRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_PROFILE_NOT_FOUND));

        // Đã gửi (PENDING) hoặc đã duyệt (ACTIVE) thì không gửi lại: TUTOR_PROFILE_ALREADY_SUBMITTED (409).
        if ("PENDING".equals(tutor.getProfileStatus()) || "ACTIVE".equals(tutor.getProfileStatus())) {
            throw new AppException(ErrorCode.TUTOR_PROFILE_ALREADY_SUBMITTED);
        }

        tutor.setProfileStatus("PENDING");
        // Reset kết quả duyệt của lần trước: hồ sơ đang chờ duyệt không được
        // mang theo lý do từ chối cũ hay thông tin "đã duyệt" của lần trước.
        tutor.setRejectionReason(null);
        tutor.setReviewedBy(null);
        tutor.setReviewedAt(null);
        tutor.setSubmittedAt(java.time.OffsetDateTime.now());
        tutorRepository.save(tutor);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        log.info("Tutor profile submitted for review, userId: {}", userId);

        return tutorProfileMapper.mapToResponse(user, tutor);
    }

    /**
     * Bật/tắt "Đang mở nhận lớp". Tắt chỉ chặn xem/ứng tuyển lớp đang tuyển,
     * không đụng tới các lớp đang dạy (UC gia sư — tiền điều kiện ứng tuyển).
     */
    @Transactional
    public TutorProfileResponse setOpenToTeaching(boolean open) {
        Long userId = getCurrentUserId();

        Tutor tutor = tutorRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_PROFILE_NOT_FOUND));
        tutor.setOpenToTeaching(open);
        tutorRepository.save(tutor);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        log.info("Tutor open-to-teaching changed, userId: {}, open: {}", userId, open);

        return tutorProfileMapper.mapToResponse(user, tutor);
    }

    /** Nút "Hủy gửi duyệt": chỉ khi đang PENDING, quay về INCOMPLETE để sửa tiếp; xóa dấu vết duyệt cũ. */
    @Transactional
    public TutorProfileResponse cancelProfileForReview() {
        Long userId = getCurrentUserId();

        Tutor tutor = tutorRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_PROFILE_NOT_FOUND));

        // Không phải PENDING (đã được duyệt/từ chối trong lúc chờ) thì không hủy được: TUTOR_PROFILE_NOT_PENDING.
        if (!"PENDING".equals(tutor.getProfileStatus())) {
            throw new AppException(ErrorCode.TUTOR_PROFILE_NOT_PENDING);
        }

        tutor.setProfileStatus("INCOMPLETE");
        tutor.setRejectionReason(null);
        tutor.setReviewedBy(null);
        tutor.setReviewedAt(null);
        tutorRepository.save(tutor);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        log.info("Tutor profile cancelled for review, userId: {}, status: {}", userId, tutor.getProfileStatus());

        return tutorProfileMapper.mapToResponse(user, tutor);
    }

    /** Khu vực dạy: xóa hết dòng cũ của gia sư rồi chèn lại theo danh sách mới. */
    private void updateServiceAreas(Tutor tutor, List<TutorProfileUpsertRequest.ServiceAreaDto> dtos) {
        tutorServiceAreaRepository.deleteByTutorId(tutor.getId());

        if (dtos == null || dtos.isEmpty()) {
            return;
        }

        List<TutorServiceArea> entities = new ArrayList<>();
        for (var dto : dtos) {
            entities.add(TutorServiceArea.builder()
                    .tutor(tutor)
                    .province(dto.getProvince())
                    .district(dto.getDistrict())
                    .build());
        }
        tutorServiceAreaRepository.saveAll(entities);
    }

    /** Chuyên môn: xóa cũ chèn mới; mọi dòng mới luôn có is_verified = false (cờ này không được dùng để lọc khi tìm công khai, xem R15). */
    private void updateSpecialties(Tutor tutor, List<TutorProfileUpsertRequest.SpecialtyDto> dtos) {
        tutorSpecialtyRepository.deleteByTutorId(tutor.getId());

        if (dtos == null || dtos.isEmpty()) {
            return;
        }

        List<TutorSpecialty> entities = new ArrayList<>();
        for (var dto : dtos) {
            entities.add(TutorSpecialty.builder()
                    .tutor(tutor)
                    .specialty(dto.getSpecialty())
                    .gradeLevel(dto.getGradeLevel())
                    .isVerified(false)
                    .build());
        }
        tutorSpecialtyRepository.saveAll(entities);
    }

    private void updatePrices(Tutor tutor, List<TutorProfileUpsertRequest.PriceDto> dtos) {
        tutorPriceRepository.deleteByTutorId(tutor.getId());

        if (dtos == null || dtos.isEmpty()) {
            return;
        }

        List<TutorPrice> entities = new ArrayList<>();
        for (var dto : dtos) {
            entities.add(TutorPrice.builder()
                    .tutor(tutor)
                    .teachingMode(TeachingMode.valueOf(dto.getTeachingMode().toUpperCase()))
                    .pricePerSession(dto.getPricePerSession())
                    .program(dto.getProgram())
                    .build());
        }
        tutorPriceRepository.saveAll(entities);
    }

    private void updateAvailabilities(Tutor tutor, List<TutorProfileUpsertRequest.AvailabilityDto> dtos) {
        // Xoá hết availabilities cũ của tutor trước khi lưu danh sách mới.
        // Dùng find + deleteAll (thay vì bulk deleteByTutorId) để xóa sạch trong persistence context,
        // tránh bị trùng khóa unique (tutor_id, day_of_week, time_slot) khi insert lại trong cùng transaction.
        List<TutorAvailability> existing = tutorAvailabilityRepository.findByTutorId(tutor.getId());
        if (!existing.isEmpty()) {
            tutorAvailabilityRepository.deleteAll(existing);
            tutorAvailabilityRepository.flush();
        }

        if (dtos == null || dtos.isEmpty()) {
            return;
        }

        List<TutorAvailability> entities = new ArrayList<>();
        for (var dto : dtos) {
            entities.add(TutorAvailability.builder()
                    .tutor(tutor)
                    .dayOfWeek(dto.getDayOfWeek().shortValue())
                    .timeSlot(TimeSlot.valueOf(dto.getTimeSlot().toUpperCase()))
                    .build());
        }
        tutorAvailabilityRepository.saveAll(entities);
    }

    private void updateCredentials(
            Tutor tutor,
            List<TutorProfileUpsertRequest.CredentialDto> dtos) {

        tutorCredentialRepository.deleteByTutorId(tutor.getId());

        if (dtos == null || dtos.isEmpty()) {
            return;
        }

        List<TutorCredential> entities = new ArrayList<>();
        for (var dto : dtos) {
            if (dto.getFileUrl() == null || dto.getFileUrl().isBlank()) {
                throw new IllegalArgumentException("File URL cho chứng chỉ \"" + dto.getTitle() + "\" không hợp lệ");
            }

            entities.add(TutorCredential.builder()
                    .tutor(tutor)
                    .title(dto.getTitle())
                    .type(dto.getType())
                    .score(dto.getScore())
                    .fileUrl(dto.getFileUrl())
                    .isVerified(false)
                    .build());
        }
        tutorCredentialRepository.saveAll(entities);
    }

    private void updateExperiences(Tutor tutor, List<TutorProfileUpsertRequest.ExperienceDto> dtos) {
        tutorExperienceRepository.deleteByTutorId(tutor.getId());

        if (dtos == null || dtos.isEmpty()) {
            return;
        }

        List<TutorExperience> entities = new ArrayList<>();
        for (var dto : dtos) {
            entities.add(TutorExperience.builder()
                    .tutor(tutor)
                    .role(dto.getRole())
                    .organization(dto.getOrganization())
                    .period(dto.getPeriod())
                    .build());
        }
        tutorExperienceRepository.saveAll(entities);
    }

}
