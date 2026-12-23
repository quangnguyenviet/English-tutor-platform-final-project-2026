package com.mycompany.englishtutor.module.tutor.service;

import java.time.OffsetDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.tutor.api.request.TutorAdminUpdateRequest;
import com.mycompany.englishtutor.module.tutor.api.request.TutorProfileRejectRequest;
import com.mycompany.englishtutor.module.tutor.api.request.TutorStatusUpdateRequest;
import com.mycompany.englishtutor.module.tutor.api.response.StorageSubscriptionItem;
import com.mycompany.englishtutor.module.tutor.api.response.TutorPendingSummaryResponse;
import com.mycompany.englishtutor.module.tutor.api.response.TutorProfileResponse;
import com.mycompany.englishtutor.module.tutor.domain.Tutor;
import com.mycompany.englishtutor.module.tutor.domain.TutorCredential;
import com.mycompany.englishtutor.module.tutor.domain.TutorSpecialty;
import com.mycompany.englishtutor.module.tutor.domain.TutorStorageSubscription;
import com.mycompany.englishtutor.module.tutor.domain.StorageTier;
import com.mycompany.englishtutor.module.tutor.domain.enums.ProfileStatus;
import com.mycompany.englishtutor.module.tutor.repository.StorageTierRepository;
import com.mycompany.englishtutor.module.tutor.repository.TutorCredentialRepository;
import com.mycompany.englishtutor.module.tutor.repository.TutorRepository;
import com.mycompany.englishtutor.module.tutor.repository.TutorSpecialtyRepository;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import jakarta.servlet.http.HttpServletRequest;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

/**
 * Nghiệp vụ duyệt hồ sơ gia sư, quản lý trạng thái và audit logs dành cho Nhân viên hỗ trợ / Quản trị viên.
 * Tuân thủ máy trạng thái tại API_DESIGN.md Mục 2.5 và Use Case UC-REC-08, UC-REC-09, UC-ADM-07, UC-ADM-08.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AdminTutorService {

    UserRepository userRepository;
    TutorRepository tutorRepository;
    TutorSpecialtyRepository tutorSpecialtyRepository;
    TutorCredentialRepository tutorCredentialRepository;
    com.mycompany.englishtutor.module.tutor.repository.TutorStorageSubscriptionRepository tutorStorageSubscriptionRepository;
    StorageTierRepository storageTierRepository;
    TutorProfileMapper tutorProfileMapper;
    AuditLogService auditLogService;
    org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate namedJdbc;

    /** "Đã duyệt" = đang hoạt động + ngưng hoạt động. */
    static final List<String> APPROVED_STATUSES =
            List.of(ProfileStatus.ACTIVE.name(), ProfileStatus.INACTIVE.name());
    /** "Đã gửi hồ sơ" = mọi trạng thái trừ INCOMPLETE (dùng cho "Tất cả" ở trang nhân viên hỗ trợ). */
    static final List<String> SUBMITTED_STATUSES = List.of(
            ProfileStatus.PENDING.name(), ProfileStatus.ACTIVE.name(),
            ProfileStatus.INACTIVE.name(), ProfileStatus.REJECTED.name());

    /**
     * Lấy danh sách gia sư có phân trang, lọc theo status và tìm kiếm từ khóa.
     */
    @Transactional(readOnly = true)
    public PageResponse<TutorPendingSummaryResponse> getTutors(String status, String keyword, int page, int size) {
        // Bước 1: chuẩn hóa trạng thái lọc: rỗng hoặc "ALL" = không lọc; còn lại viết hoa (PENDING, ACTIVE, ...,
        // hoặc nhóm APPROVED/SUBMITTED, xem resolveStatuses).
        String normalizedStatus = null;
        if (status != null && !status.isBlank() && !"ALL".equalsIgnoreCase(status.trim())) {
            normalizedStatus = status.trim().toUpperCase();
        }
        List<String> statuses = resolveStatuses(normalizedStatus);

        // Bước 2: cắt từ khóa, chặn kích thước trang trong 1..100 và trang >= 0 (client gửi bậy cũng không kéo cả bảng).
        String trimmedKeyword = (keyword != null && !keyword.isBlank()) ? keyword.trim() : null;
        int clampedSize = Math.max(1, Math.min(size, 100));
        int clampedPage = Math.max(0, page);

        // Bước 3: truy vấn một trang gia sư theo trạng thái + từ khóa.
        Pageable pageable = PageRequest.of(clampedPage, clampedSize);
        Page<Tutor> tutorPage = tutorRepository.findTutorsWithFilter(
                statuses == null, statuses == null ? List.of("") : statuses, trimmedKeyword, pageable);

        log.info("Fetched {} tutor(s) with filter [status={}, keyword={}, page={}, size={}]",
                tutorPage.getNumberOfElements(), normalizedStatus, trimmedKeyword, clampedPage, clampedSize);

        // Bước 4: nạp hàng loạt chuyên môn và số lớp đang dạy cho cả trang (mỗi thứ một truy vấn, tránh N+1) rồi ghép vào từng dòng.
        List<Long> ids = tutorPage.getContent().stream().map(Tutor::getId).toList();
        Map<Long, List<String>> specialtiesByTutor = loadSpecialtyNames(ids);
        Map<Long, Integer> classCounts = loadActiveClassCounts(ids);

        return PageResponse.from(tutorPage, tutor -> {
            TutorPendingSummaryResponse item = tutorProfileMapper.mapToSummary(tutor.getUser(), tutor);
            item.setSpecialties(specialtiesByTutor.getOrDefault(tutor.getId(), List.of()));
            item.setActiveClassCount(classCounts.getOrDefault(tutor.getId(), 0));
            return item;
        });
    }

    /** Lớp TRIAL / ACTIVE của gia sư, mới nhất trước. */
    @Transactional(readOnly = true)
    public List<com.mycompany.englishtutor.module.tutor.api.response.TutorClassItem> getActiveClasses(Long tutorId) {
        if (!tutorRepository.existsById(tutorId)) {
            throw new AppException(ErrorCode.TUTOR_PROFILE_NOT_FOUND);
        }
        return namedJdbc.query(
                "SELECT c.id, c.class_name, c.student_id, u.full_name, c.status, "
                        + "COALESCE(c.active_from, c.trial_date) AS start_date "
                        + "FROM classes c JOIN users u ON u.id = c.student_id "
                        + "WHERE c.tutor_id = :tutorId AND c.status IN ('TRIAL', 'ACTIVE') "
                        + "ORDER BY c.created_at DESC",
                Map.of("tutorId", tutorId),
                (rs, i) -> new com.mycompany.englishtutor.module.tutor.api.response.TutorClassItem(
                        rs.getLong("id"),
                        rs.getString("class_name"),
                        rs.getLong("student_id"),
                        rs.getString("full_name"),
                        rs.getString("status"),
                        rs.getObject("start_date", java.time.LocalDate.class)));
    }

    /** null = không lọc; APPROVED / SUBMITTED là nhóm trạng thái; còn lại là một trạng thái. */
    private List<String> resolveStatuses(String normalizedStatus) {
        if (normalizedStatus == null) return null;
        return switch (normalizedStatus) {
            case "APPROVED" -> APPROVED_STATUSES;
            case "SUBMITTED" -> SUBMITTED_STATUSES;
            default -> List.of(normalizedStatus);
        };
    }

    /** Tên chuyên môn (bỏ trùng) của từng gia sư trong trang, gom theo mã gia sư. */
    private Map<Long, List<String>> loadSpecialtyNames(List<Long> tutorIds) {
        if (tutorIds.isEmpty()) return Map.of();
        Map<Long, List<String>> result = new HashMap<>();
        for (TutorSpecialty s : tutorSpecialtyRepository.findByTutorIdIn(tutorIds)) {
            List<String> names = result.computeIfAbsent(s.getTutor().getId(), k -> new java.util.ArrayList<>());
            if (!names.contains(s.getSpecialty())) names.add(s.getSpecialty());
        }
        return result;
    }

    /** Số lớp đang TRIAL/ACTIVE của từng gia sư trong trang (một câu GROUP BY). */
    private Map<Long, Integer> loadActiveClassCounts(List<Long> tutorIds) {
        if (tutorIds.isEmpty()) return Map.of();
        Map<Long, Integer> result = new HashMap<>();
        namedJdbc.query(
                "SELECT tutor_id, COUNT(*) AS n FROM classes "
                        + "WHERE tutor_id IN (:ids) AND status IN ('TRIAL', 'ACTIVE') GROUP BY tutor_id",
                Map.of("ids", tutorIds),
                rs -> { result.put(rs.getLong("tutor_id"), rs.getInt("n")); });
        return result;
    }

    /**
     * Lấy số lượng gia sư theo từng trạng thái để hiển thị badge trên các tab UI.
     */
    @Transactional(readOnly = true)
    public Map<String, Long> getStatusCounts() {
        Map<String, Long> counts = new HashMap<>();
        counts.put("PENDING", tutorRepository.countByProfileStatus(ProfileStatus.PENDING.name()));
        counts.put("ACTIVE", tutorRepository.countByProfileStatus(ProfileStatus.ACTIVE.name()));
        counts.put("INACTIVE", tutorRepository.countByProfileStatus(ProfileStatus.INACTIVE.name()));
        counts.put("REJECTED", tutorRepository.countByProfileStatus(ProfileStatus.REJECTED.name()));
        counts.put("ALL", tutorRepository.count());
        counts.put("APPROVED", tutorRepository.countByProfileStatusIn(APPROVED_STATUSES));
        counts.put("SUBMITTED", tutorRepository.countByProfileStatusIn(SUBMITTED_STATUSES));
        return counts;
    }

    /**
     * Lấy danh sách hồ sơ đang chờ duyệt (giữ cho tương thích ngược).
     */
    @Transactional(readOnly = true)
    public List<TutorPendingSummaryResponse> getPendingProfiles() {
        List<Tutor> pendingTutors =
                tutorRepository.findPendingByProfileStatus(ProfileStatus.PENDING.name());

        log.info("Fetched {} pending tutor profile(s)", pendingTutors.size());

        return pendingTutors.stream()
                .map(tutor -> tutorProfileMapper.mapToSummary(tutor.getUser(), tutor))
                .toList();
    }

    /**
     * Lấy hồ sơ chi tiết của một gia sư (kèm 5 nhóm dữ liệu con) để admin / nhân viên hỗ trợ review.
     */
    @Transactional(readOnly = true)
    public TutorProfileResponse getProfileDetail(Long tutorId) {
        Tutor tutor = tutorRepository.findDetailById(tutorId)
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_PROFILE_NOT_FOUND));

        log.info("Fetched detail of tutor profile, tutorId: {}", tutorId);

        return tutorProfileMapper.mapToResponse(tutor.getUser(), tutor);
    }

    /**
     * Lịch sử thuê bao gói lưu trữ (V30) của 1 gia sư, mới nhất trước.
     * Dùng cho admin/nhân viên hỗ trợ truy vết các lần cấp/gia hạn gói trả phí.
     */
    @Transactional(readOnly = true)
    public List<StorageSubscriptionItem> getStorageSubscriptions(Long tutorId) {
        tutorRepository.findById(tutorId)
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_PROFILE_NOT_FOUND));

        return tutorStorageSubscriptionRepository.findByTutorIdOrderByGrantedAtDesc(tutorId).stream()
                .map(s -> new StorageSubscriptionItem(
                        s.getId(),
                        s.getTier() != null ? s.getTier().getCode() : null,
                        s.getDurationMonths() != null ? s.getDurationMonths().intValue() : null,
                        s.getGrantedAt(),
                        s.getExpiresAt(),
                        s.getGrantedBy()))
                .toList();
    }

    /**
     * Duyệt hồ sơ gia sư: PENDING -> ACTIVE.
     * Ghi Audit Log hành động APPROVE_TUTOR.
     */
    @Transactional
    public TutorProfileResponse approve(Long tutorId) {
        // Bước 1: người duyệt = nhân viên đang đăng nhập; hồ sơ phải đang PENDING (không thì TUTOR_PROFILE_NOT_PENDING, 409).
        Long reviewerId = getCurrentUserId();
        Tutor tutor = getPendingTutor(tutorId);

        // Bước 2: PENDING -> ACTIVE, xóa lý do từ chối cũ, ghi ai duyệt và duyệt lúc nào.
        String oldStatus = tutor.getProfileStatus();
        tutor.setProfileStatus(ProfileStatus.ACTIVE.name());
        tutor.setRejectionReason(null);
        tutor.setReviewedBy(reviewerId);
        tutor.setReviewedAt(OffsetDateTime.now());
        tutorRepository.save(tutor);

        // Bước 3: đóng dấu "đã xác minh" (is_verified, người xác minh, thời điểm) cho TOÀN BỘ chuyên môn hiện có của gia sư.
        // Chuyên môn gia sư thêm SAU khi duyệt sẽ có is_verified = false (xem R15).
        if (tutorSpecialtyRepository != null) {
            List<TutorSpecialty> specialties = tutorSpecialtyRepository.findByTutorId(tutorId);
            if (specialties != null && !specialties.isEmpty()) {
                for (TutorSpecialty s : specialties) {
                    s.setIsVerified(true);
                    s.setVerifiedBy(reviewerId);
                    s.setVerifiedAt(OffsetDateTime.now());
                }
                tutorSpecialtyRepository.saveAll(specialties);
            }
        }

        // Bước 4: tương tự, đóng dấu xác minh cho toàn bộ bằng cấp/chứng chỉ.
        if (tutorCredentialRepository != null) {
            List<TutorCredential> credentials = tutorCredentialRepository.findByTutorId(tutorId);
            if (credentials != null && !credentials.isEmpty()) {
                for (TutorCredential c : credentials) {
                    c.setIsVerified(true);
                    c.setVerifiedBy(reviewerId);
                    c.setVerifiedAt(OffsetDateTime.now());
                }
                tutorCredentialRepository.saveAll(credentials);
            }
        }

        // Bước 5: ghi nhật ký audit APPROVE_TUTOR (trạng thái cũ/mới) rồi trả hồ sơ đã cập nhật.
        // Ghi Audit Log
        if (auditLogService != null) {
            Map<String, Object> details = Map.of(
                    "oldStatus", oldStatus,
                    "newStatus", ProfileStatus.ACTIVE.name(),
                    "action", "Approve tutor registration"
            );
            auditLogService.log(reviewerId, "APPROVE_TUTOR", "TUTOR", tutorId, details, getCurrentHttpRequest());
        }

        log.info("Tutor profile approved, tutorId: {}, reviewedBy: {}", tutorId, reviewerId);

        return tutorProfileMapper.mapToResponse(tutor.getUser(), tutor);
    }

    /**
     * Từ chối hồ sơ gia sư: PENDING -> REJECTED.
     * Bắt buộc phải có lý do từ chối.
     * Ghi Audit Log hành động REJECT_TUTOR.
     */
    @Transactional
    public TutorProfileResponse reject(Long tutorId, TutorProfileRejectRequest request) {
        // Bước 1: người duyệt = nhân viên đang đăng nhập; hồ sơ phải đang PENDING.
        Long reviewerId = getCurrentUserId();
        Tutor tutor = getPendingTutor(tutorId);

        // Bước 2: bắt buộc có lý do từ chối (không rỗng) để gia sư biết đường sửa; thiếu -> MISSING_REJECTION_REASON.
        if (request == null || request.getRejectionReason() == null || request.getRejectionReason().trim().isBlank()) {
            throw new AppException(ErrorCode.MISSING_REJECTION_REASON);
        }

        String rejectionReason = request.getRejectionReason().trim();
        String oldStatus = tutor.getProfileStatus();

        // Bước 3: PENDING -> REJECTED, lưu lý do + người/thời điểm duyệt. Gia sư sửa rồi gửi duyệt lại (B1) thì quay về PENDING.
        tutor.setProfileStatus(ProfileStatus.REJECTED.name());
        tutor.setRejectionReason(rejectionReason);
        tutor.setReviewedBy(reviewerId);
        tutor.setReviewedAt(OffsetDateTime.now());
        tutorRepository.save(tutor);

        // Bước 4: ghi nhật ký audit REJECT_TUTOR kèm lý do.
        // Ghi Audit Log
        if (auditLogService != null) {
            Map<String, Object> details = Map.of(
                    "oldStatus", oldStatus,
                    "newStatus", ProfileStatus.REJECTED.name(),
                    "reason", rejectionReason,
                    "action", "Reject tutor profile"
            );
            auditLogService.log(reviewerId, "REJECT_TUTOR", "TUTOR", tutorId, details, getCurrentHttpRequest());
        }

        log.info("Tutor profile rejected, tutorId: {}, reviewedBy: {}", tutorId, reviewerId);

        return tutorProfileMapper.mapToResponse(tutor.getUser(), tutor);
    }

    /**
     * Cập nhật trạng thái hoạt động: ACTIVE <-> INACTIVE (theo máy trạng thái API_DESIGN Mục 2.5).
     * Sai trạng thái sẽ ném mã lỗi 409 INVALID_STATUS_TRANSITION.
     */
    @Transactional
    public TutorProfileResponse updateStatus(Long tutorId, TutorStatusUpdateRequest request) {
        // Bước 1: lấy người thao tác và hồ sơ gia sư (không có -> TUTOR_PROFILE_NOT_FOUND).
        Long actorId = getCurrentUserId();
        Tutor tutor = tutorRepository.findById(tutorId)
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_PROFILE_NOT_FOUND));

        // Bước 2: chỉ cho ACTIVE <-> INACTIVE (ngưng hoạt động / mở lại); mọi đường chuyển khác -> INVALID_STATUS_TRANSITION (409).
        String currentStatus = tutor.getProfileStatus();
        String targetStatus = request.getStatus().trim().toUpperCase();

        // Kiểm tra tính hợp lệ của việc chuyển đổi trạng thái:
        // Chỉ cho phép ACTIVE -> INACTIVE hoặc INACTIVE -> ACTIVE
        boolean isValidTransition = (ProfileStatus.ACTIVE.name().equals(currentStatus) && ProfileStatus.INACTIVE.name().equals(targetStatus))
                || (ProfileStatus.INACTIVE.name().equals(currentStatus) && ProfileStatus.ACTIVE.name().equals(targetStatus));

        if (!isValidTransition) {
            log.warn("Invalid status transition attempt for tutorId {}: {} -> {}", tutorId, currentStatus, targetStatus);
            throw new AppException(ErrorCode.INVALID_STATUS_TRANSITION);
        }

        // Bước 3: đổi trạng thái và ghi audit UPDATE_TUTOR_STATUS (kèm ghi chú nếu có).
        tutor.setProfileStatus(targetStatus);
        tutorRepository.save(tutor);

        // Ghi Audit Log
        if (auditLogService != null) {
            Map<String, Object> details = new HashMap<>();
            details.put("oldStatus", currentStatus);
            details.put("newStatus", targetStatus);
            if (request.getNote() != null && !request.getNote().isBlank()) {
                details.put("note", request.getNote().trim());
            }
            auditLogService.log(actorId, "UPDATE_TUTOR_STATUS", "TUTOR", tutorId, details, getCurrentHttpRequest());
        }

        log.info("Tutor status updated, tutorId: {}, {} -> {} by user: {}", tutorId, currentStatus, targetStatus, actorId);

        return tutorProfileMapper.mapToResponse(tutor.getUser(), tutor);
    }

    /**
     * Quản trị viên cập nhật thông tin hồ sơ gia sư (FR-32).
     */
    @Transactional
    public TutorProfileResponse updateProfile(Long tutorId, TutorAdminUpdateRequest request) {
        // Bước 1: lấy người thao tác và hồ sơ chi tiết.
        Long actorId = getCurrentUserId();
        Tutor tutor = tutorRepository.findDetailById(tutorId)
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_PROFILE_NOT_FOUND));

        User user = tutor.getUser();

        // Bước 2: sửa họ tên, SĐT (bảng users); chỉ ghi trường có gửi và không rỗng.
        // Cập nhật thông tin User nếu có
        boolean userUpdated = false;
        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            user.setFullName(request.getFullName().trim());
            userUpdated = true;
        }
        if (request.getPhone() != null && !request.getPhone().isBlank()) {
            user.setPhone(request.getPhone().trim());
            userUpdated = true;
        }
        if (userUpdated) {
            userRepository.save(user);
        }

        // Bước 3: sửa thông tin gia sư (trường, học vấn, quê quán, địa chỉ, giới thiệu, video), cắt khoảng trắng hai đầu.
        // Cập nhật thông tin Tutor
        if (request.getUniversity() != null) tutor.setUniversity(request.getUniversity().trim());
        if (request.getEducationStatus() != null) tutor.setEducationStatus(request.getEducationStatus().trim());
        if (request.getHometown() != null) tutor.setHometown(request.getHometown().trim());
        if (request.getAddress() != null) tutor.setAddress(request.getAddress().trim());
        if (request.getBio() != null) tutor.setBio(request.getBio().trim());
        if (request.getVideoUrl() != null) tutor.setVideoUrl(request.getVideoUrl().trim());

        // Gói lưu trữ tài liệu buổi học (V30): đổi gói (catalog storage_tiers) + thời hạn theo
        // tháng (nhân viên hỗ trợ gán). Request truyền mã gói (FREE/PRO/PREMIUM) — tra catalog lấy quota/thuộc tính.
        // Bước 4: gán gói lưu trữ tài liệu buổi học. Nhớ gói/hạn cũ để so sánh khi ghi audit.
        java.time.OffsetDateTime oldExpiresAt = tutor.getStorageTierExpiresAt();
        String oldTier = storageTierRepository.findById(tutor.getStorageTierId())
                .map(StorageTier::getCode)
                .orElse("FREE");
        if (request.getStorageTier() != null) {
            StorageTier tier = storageTierRepository.findByCode(request.getStorageTier().trim())
                    .orElseThrow(() -> new AppException(ErrorCode.TUTOR_STORAGE_TIER_NOT_FOUND));
            int months = request.getStorageTierDurationMonths() != null
                    ? request.getStorageTierDurationMonths() : 1;
            java.time.OffsetDateTime expiresAt = Boolean.TRUE.equals(tier.getIsPaid())
                    ? java.time.OffsetDateTime.now().plusMonths(months) : null;
            tutor.setStorageTierId(tier.getId());
            tutor.setStorageTierExpiresAt(expiresAt);
            // Gói trả phí: ghi 1 sự kiện vào bảng lịch sử thuê bao (V30, FK tier_id trỏ catalog).
            if (Boolean.TRUE.equals(tier.getIsPaid())) {
                TutorStorageSubscription sub = TutorStorageSubscription.builder()
                        .tutor(tutor)
                        .tier(tier)
                        .durationMonths((short) months)
                        .grantedAt(java.time.OffsetDateTime.now())
                        .expiresAt(expiresAt)
                        .grantedBy(actorId)
                        .build();
                tutorStorageSubscriptionRepository.save(sub);
            }
        }

        // Bước 5: lưu hồ sơ và ghi audit UPDATE_TUTOR_PROFILE (chỉ ghi gói cũ/mới khi gói hoặc hạn có đổi).
        tutorRepository.save(tutor);

        // Ghi Audit Log
        if (auditLogService != null) {
            String newTier = storageTierRepository.findById(tutor.getStorageTierId())
                    .map(StorageTier::getCode)
                    .orElse("FREE");
            boolean tierChanged = !oldTier.equals(newTier)
                    || !java.util.Objects.equals(oldExpiresAt, tutor.getStorageTierExpiresAt());
            Map<String, Object> details = new java.util.HashMap<>();
            details.put("action", "Admin update tutor profile");
            details.put("updatedBy", actorId);
            if (tierChanged) {
                details.put("oldTier", oldTier);
                details.put("newTier", newTier);
                details.put("expiresAt", tutor.getStorageTierExpiresAt());
            }
            auditLogService.log(actorId, "UPDATE_TUTOR_PROFILE", "TUTOR", tutorId, details, getCurrentHttpRequest());
        }

        log.info("Tutor profile updated by admin, tutorId: {}, actorId: {}", tutorId, actorId);

        return tutorProfileMapper.mapToResponse(user, tutor);
    }

    /** Lấy request HTTP hiện tại để audit log ghi IP/thiết bị; chạy ngoài luồng web thì trả null. */
    private HttpServletRequest getCurrentHttpRequest() {
        RequestAttributes attribs = RequestContextHolder.getRequestAttributes();
        if (attribs instanceof ServletRequestAttributes servletRequestAttributes) {
            return servletRequestAttributes.getRequest();
        }
        return null;
    }

    /**
     * Lấy hồ sơ theo id và bắt buộc phải đang PENDING.
     */
    private Tutor getPendingTutor(Long tutorId) {
        Tutor tutor = tutorRepository
                .findById(tutorId)
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_PROFILE_NOT_FOUND));

        if (!ProfileStatus.PENDING.name().equals(tutor.getProfileStatus())) {
            throw new AppException(ErrorCode.TUTOR_PROFILE_NOT_PENDING);
        }

        return tutor;
    }

    /** Mã người dùng đang đăng nhập, tra theo username trong token. */
    private Long getCurrentUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        String username = authentication.getName();

        return userRepository
                .findByUsername(username)
                .map(User::getId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
    }
}
