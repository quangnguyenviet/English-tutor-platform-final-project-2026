package com.mycompany.englishtutor.module.tutor.service;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.tutor.api.response.PublicTutorResponse;
import com.mycompany.englishtutor.module.tutor.api.response.TutorProfileResponse;
import com.mycompany.englishtutor.module.tutor.domain.Tutor;
import com.mycompany.englishtutor.module.tutor.domain.TutorAvailability;
import com.mycompany.englishtutor.module.tutor.domain.TutorCredential;
import com.mycompany.englishtutor.module.tutor.domain.TutorPrice;
import com.mycompany.englishtutor.module.tutor.domain.TutorServiceArea;
import com.mycompany.englishtutor.module.tutor.domain.TutorSpecialty;
import com.mycompany.englishtutor.module.tutor.domain.enums.ProfileStatus;
import com.mycompany.englishtutor.module.tutor.domain.enums.TeachingMode;
import com.mycompany.englishtutor.module.tutor.repository.TutorAvailabilityRepository;
import com.mycompany.englishtutor.module.tutor.repository.TutorCredentialRepository;
import com.mycompany.englishtutor.module.tutor.repository.TutorPriceRepository;
import com.mycompany.englishtutor.module.tutor.repository.TutorRepository;
import com.mycompany.englishtutor.module.tutor.repository.TutorServiceAreaRepository;
import com.mycompany.englishtutor.module.tutor.repository.TutorSpecialtyRepository;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;
import com.mycompany.englishtutor.shared.util.PublicSearchSupport;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PublicTutorService {
    TutorRepository tutorRepository;
    TutorServiceAreaRepository tutorServiceAreaRepository;
    TutorSpecialtyRepository tutorSpecialtyRepository;
    TutorPriceRepository tutorPriceRepository;
    TutorAvailabilityRepository tutorAvailabilityRepository;
    TutorCredentialRepository tutorCredentialRepository;

    /** Bộ lọc tìm gia sư công khai; mọi trường đều tuỳ chọn. */
    public record Filter(
            String keyword,
            String province,
            String district,
            String gender,
            String teachingMode,
            List<String> specialties,
            String gradeGroup) {}

    /**
     * Khách tìm gia sư công khai (không cần đăng nhập): chỉ gia sư {@code ACTIVE}, lọc theo từ khóa, khu vực,
     * giới tính, hình thức dạy, chuyên môn, khối lớp; có phân trang.
     */
    @Transactional(readOnly = true)
    public PageResponse<PublicTutorResponse> searchActiveTutors(Filter filter, Integer page, Integer size) {
        // Bước 1: chặn số trang/kích thước trang ngoài khoảng cho phép (tránh kéo cả bảng); mới cập nhật xếp trước.
        Pageable pageable = PageRequest.of(
                PublicSearchSupport.clampPage(page),
                PublicSearchSupport.clampSize(size),
                Sort.by(Sort.Order.desc("updatedAt"), Sort.Order.desc("id")));

        // Bước 2: truy vấn gia sư theo bộ lọc động (Specification), rồi gom dữ liệu bảng con cho cả trang cùng lúc.
        Page<Tutor> tutors = tutorRepository.findAll(buildSpecification(filter), pageable);
        List<PublicTutorResponse> items = mapToPublicResponses(tutors.getContent());
        return PageResponse.of(items, tutors.getNumber(), tutors.getSize(), tutors.getTotalElements());
    }

    @Transactional(readOnly = true) 
    // @Transactional(readOnly = true) bảo Spring: chạy toàn bộ hàm này trong một transaction, và transaction đó chỉ để đọc.
    public PublicTutorResponse getActiveTutor(Long tutorId) {
        // Xem một hồ sơ công khai: chỉ gia sư ACTIVE; không có hoặc chưa duyệt -> TUTOR_PROFILE_UNAVAILABLE.
        Tutor tutor = tutorRepository
                .findPublicByIdAndProfileStatus(tutorId, ProfileStatus.ACTIVE.name())
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_PROFILE_UNAVAILABLE));
        return mapToPublicResponses(List.of(tutor)).get(0);
    }

    /**
     * Ghép các điều kiện lọc thành một câu WHERE (AND). Điều kiện nào người dùng không gửi thì bỏ qua.
     * Lọc theo bảng con (khu vực, hình thức dạy, chuyên môn) dùng {@code EXISTS (subquery)} để không nhân đôi dòng gia sư.
     */
    private Specification<Tutor> buildSpecification(Filter filter) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            // Điều kiện 1 (luôn có): chỉ gia sư đã được duyệt (ACTIVE) mới hiện công khai.
            predicates.add(cb.equal(root.get("profileStatus"), ProfileStatus.ACTIVE.name()));

            // Điều kiện 2: từ khóa tìm theo họ tên hoặc trường đại học; so sánh không dấu, không phân biệt hoa thường.
            String keyword = PublicSearchSupport.normalize(filter.keyword());
            if (keyword != null) {
                String pattern = PublicSearchSupport.likeContains(keyword);
                predicates.add(cb.or(
                        likeUnaccent(cb, root.get("user").<String>get("fullName"), pattern),
                        likeUnaccent(cb, root.<String>get("university"), pattern)));
            }

            // Điều kiện 3: giới tính (so khớp đúng).
            String gender = filter.gender() == null ? "" : filter.gender().trim().toUpperCase();
            if (!gender.isEmpty()) {
                predicates.add(cb.equal(root.get("user").get("gender"), gender));
            }

            // Điều kiện 4: khu vực dạy (tỉnh/quận) - có ít nhất một dòng tutor_service_areas khớp.
            String province = PublicSearchSupport.normalize(filter.province());
            String district = PublicSearchSupport.normalize(filter.district());
            if (province != null || district != null) {
                Subquery<Long> sub = query.subquery(Long.class);
                Root<TutorServiceArea> area = sub.from(TutorServiceArea.class);
                List<Predicate> areaPredicates = new ArrayList<>();
                areaPredicates.add(cb.equal(area.get("tutor"), root));
                if (province != null) {
                    areaPredicates.add(likeUnaccent(
                            cb, area.<String>get("province"), PublicSearchSupport.likeContains(province)));
                }
                if (district != null) {
                    areaPredicates.add(likeUnaccent(
                            cb, area.<String>get("district"), PublicSearchSupport.likeContains(district)));
                }
                sub.select(area.<Long>get("id")).where(areaPredicates.toArray(Predicate[]::new));
                predicates.add(cb.exists(sub));
            }

            // Điều kiện 5: hình thức dạy (ONLINE/OFFLINE) - gia sư có khai bảng giá cho hình thức đó.
            TeachingMode mode = parseTeachingMode(filter.teachingMode());
            if (mode != null) {
                Subquery<Long> sub = query.subquery(Long.class);
                Root<TutorPrice> price = sub.from(TutorPrice.class);
                sub.select(price.<Long>get("id"))
                        .where(cb.equal(price.get("tutor"), root), cb.equal(price.get("teachingMode"), mode));
                predicates.add(cb.exists(sub));
            }

            // Điều kiện 6: chuyên môn (khớp một trong các cụm từ). Lưu ý: hàm có chữ "verified" nhưng KHÔNG lọc
            // is_verified, nên chuyên môn gia sư tự thêm sau khi duyệt vẫn được tìm thấy (R15 trong file ôn tập).
            List<String> specialties = filter.specialties() == null
                    ? List.of()
                    : filter.specialties().stream()
                            .map(PublicSearchSupport::normalize)
                            .filter(Objects::nonNull)
                            .toList();
            if (!specialties.isEmpty()) {
                predicates.add(cb.exists(verifiedSpecialtyExists(query.subquery(Long.class), root, cb, "specialty", specialties)));
            }

            // Điều kiện 7: nhóm khối lớp (ví dụ tiểu học, THPT) đổi thành các mẫu chữ rồi so với cột grade_level.
            List<String> gradePatterns = PublicSearchSupport.gradePatterns(filter.gradeGroup());
            if (!gradePatterns.isEmpty()) {
                predicates.add(cb.exists(verifiedSpecialtyExists(query.subquery(Long.class), root, cb, "gradeLevel", gradePatterns)));
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    /** Subquery: gia sư có chuyên môn mà cột {@code column} chứa một trong các cụm từ. */
    private static Subquery<Long> verifiedSpecialtyExists(
            Subquery<Long> sub, Root<Tutor> tutor, CriteriaBuilder cb, String column, List<String> values) {
        Root<TutorSpecialty> specialty = sub.from(TutorSpecialty.class);
        Predicate anyValue = cb.or(values.stream()
                .map(value -> likeUnaccent(cb, specialty.<String>get(column), PublicSearchSupport.likeContains(value)))
                .toArray(Predicate[]::new));
        return sub.select(specialty.<Long>get("id"))
                .where(cb.equal(specialty.get("tutor"), tutor), anyValue);
    }

    /** So khớp "chứa" không dấu: hàm unaccent của PostgreSQL + lower; dấu '\\' là ký tự escape cho %, _ trong mẫu. */
    private static Predicate likeUnaccent(CriteriaBuilder cb, Path<String> column, String pattern) {
        Expression<String> normalized = cb.function("unaccent", String.class, cb.lower(column));
        return cb.like(normalized, pattern, '\\');
    }

    /** Giá trị lạ hoặc rỗng thì coi như không lọc (null), không ném lỗi. */
    private static TeachingMode parseTeachingMode(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        try {
            return TeachingMode.valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    /** Map hàng loạt: mỗi bảng con chỉ cần 1 truy vấn cho cả trang, thay vì 5 truy vấn / gia sư. */
    private List<PublicTutorResponse> mapToPublicResponses(List<Tutor> tutors) {
        if (tutors.isEmpty()) {
            return List.of();
        }
        List<Long> ids = tutors.stream().map(Tutor::getId).toList();
        Map<Long, List<TutorServiceArea>> areas =
                groupByTutor(tutorServiceAreaRepository.findByTutorIdIn(ids), a -> a.getTutor().getId());
        Map<Long, List<TutorSpecialty>> specialties =
                groupByTutor(tutorSpecialtyRepository.findByTutorIdIn(ids), s -> s.getTutor().getId());
        Map<Long, List<TutorPrice>> prices =
                groupByTutor(tutorPriceRepository.findByTutorIdIn(ids), p -> p.getTutor().getId());
        Map<Long, List<TutorAvailability>> availabilities =
                groupByTutor(tutorAvailabilityRepository.findByTutorIdIn(ids), a -> a.getTutor().getId());
        Map<Long, List<TutorCredential>> credentials =
                groupByTutor(tutorCredentialRepository.findByTutorIdIn(ids), c -> c.getTutor().getId());

        return tutors.stream()
                .map(tutor -> mapToPublicResponse(
                        tutor,
                        areas.getOrDefault(tutor.getId(), List.of()),
                        specialties.getOrDefault(tutor.getId(), List.of()),
                        prices.getOrDefault(tutor.getId(), List.of()),
                        availabilities.getOrDefault(tutor.getId(), List.of()),
                        credentials.getOrDefault(tutor.getId(), List.of())))
                .toList();
    }

    /** Gom các dòng bảng con theo mã gia sư để tra nhanh khi dựng từng hồ sơ. */
    private static <T> Map<Long, List<T>> groupByTutor(Collection<T> rows, Function<T, Long> tutorId) {
        return rows.stream().collect(Collectors.groupingBy(tutorId));
    }

    /**
     * Dựng một hồ sơ công khai: chỉ chọn các trường được phép lộ. Học phí không công khai (chỉ hiện hình thức dạy);
     * {@code address} và {@code fileUrl} bằng cấp hiện đang vẫn được trả ra (R14 trong file ôn tập).
     */
    private PublicTutorResponse mapToPublicResponse(
            Tutor tutor,
            List<TutorServiceArea> areas,
            List<TutorSpecialty> specialties,
            List<TutorPrice> prices,
            List<TutorAvailability> availabilities,
            List<TutorCredential> credentials) {
        return PublicTutorResponse.builder()
                .tutorId(tutor.getId())
                .fullName(tutor.getUser().getFullName())
                .gender(tutor.getUser().getGender())
                .avatarUrl(tutor.getUser().getAvatarUrl())
                .university(tutor.getUniversity())
                .educationStatus(tutor.getEducationStatus())
                .bio(tutor.getBio())
                .hometown(tutor.getHometown())
                .address(tutor.getAddress())
                .videoUrl(tutor.getVideoUrl())
                .serviceAreas(areas.stream()
                        .map(area -> TutorProfileResponse.ServiceAreaResponse.builder()
                                .id(area.getId())
                                .province(area.getProvince())
                                .district(area.getDistrict())
                                .build())
                        .toList())
                .specialties(specialties.stream()
                        .map(specialty -> TutorProfileResponse.SpecialtyResponse.builder()
                                .id(specialty.getId())
                                .specialty(specialty.getSpecialty())
                                .gradeLevel(specialty.getGradeLevel())
                                .build())
                        .toList())
                // Học phí không công khai cho phụ huynh/khách: chỉ hiển thị hình thức dạy.
                .teachingModes(prices.stream()
                        .map(price -> price.getTeachingMode().name())
                        .distinct()
                        .toList())
                .availabilities(availabilities.stream()
                        .map(availability -> TutorProfileResponse.AvailabilityResponse.builder()
                                .id(availability.getId())
                                .dayOfWeek(availability.getDayOfWeek().intValue())
                                .timeSlot(availability.getTimeSlot().name())
                                .build())
                        .toList())
                .credentials(credentials.stream()
                        .map(credential -> TutorProfileResponse.CredentialResponse.builder()
                                .id(credential.getId())
                                .title(credential.getTitle())
                                .type(credential.getType())
                                .score(credential.getScore())
                                .fileUrl(credential.getFileUrl())
                                .build())
                        .toList())
                .build();
    }
}
