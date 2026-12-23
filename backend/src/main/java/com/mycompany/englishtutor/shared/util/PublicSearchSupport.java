package com.mycompany.englishtutor.shared.util;

import java.text.Normalizer;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Tiện ích dùng chung cho các API tìm kiếm công khai (chuẩn hoá chuỗi, nhóm cấp lớp, giới hạn phân trang). */
public final class PublicSearchSupport {
    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 100;

    /** Nhóm cấp lớp -> các cụm từ (đã bỏ dấu, chữ thường) xuất hiện trong dữ liệu cấp lớp. */
    private static final Map<String, List<String>> GRADE_GROUPS = Map.of(
            "tieuhoc", List.of("lop 1", "lop 2", "lop 3", "lop 4", "lop 5", "cap 1", "tieu hoc", "mam non"),
            "thcs", List.of("lop 6", "lop 7", "lop 8", "lop 9", "cap 2", "thcs"),
            "thpt", List.of("lop 10", "lop 11", "lop 12", "cap 3", "thpt", "dai hoc"),
            "nguoidilam", List.of("nguoi di lam", "tu do", "sinh vien"));

    private PublicSearchSupport() {}

    /** Số trang: không truyền hoặc âm thì về trang 0 (trang đầu, đánh số từ 0). */
    public static int clampPage(Integer page) {
        return page == null || page < 0 ? 0 : page;
    }

    /** Kích thước trang: không hợp lệ thì dùng mặc định 20; tối đa 100 để không ai kéo cả bảng trong một lần. */
    public static int clampSize(Integer size) {
        if (size == null || size < 1) {
            return DEFAULT_PAGE_SIZE;
        }
        return Math.min(size, MAX_PAGE_SIZE);
    }

    /** Bỏ dấu, đổi đ -> d, chữ thường; trả về null nếu rỗng. */
    public static String normalize(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String result = Normalizer.normalize(value.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'd')
                .toLowerCase(Locale.ROOT);
        return result.isBlank() ? null : result;
    }

    /** Escape ký tự đặc biệt của LIKE (dùng với ESCAPE '\'). */
    public static String likeContains(String normalized) {
        return "%" + normalized.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }

    /** Danh sách cụm từ của nhóm cấp lớp; rỗng nếu nhóm không hợp lệ hoặc không truyền. */
    public static List<String> gradePatterns(String gradeGroup) {
        if (gradeGroup == null) {
            return List.of();
        }
        return GRADE_GROUPS.getOrDefault(gradeGroup.trim().toLowerCase(Locale.ROOT), List.of());
    }

    /**
     * Khu vực chung hiển thị công khai / cho gia sư: "Phường/Xã, Tỉnh/Thành phố". Hồ sơ cũ chỉ có địa chỉ tự do
     * thì lấy duy nhất phần cuối sau dấu phẩy (tỉnh/thành) và chỉ khi phần đó không chứa số nhà.
     */
    public static String toGeneralLocation(String ward, String province, String legacyAddress) {
        String area = Stream.of(ward, province)
                .filter(part -> part != null && !part.isBlank())
                .map(String::trim)
                .collect(Collectors.joining(", "));
        if (!area.isEmpty()) {
            return area;
        }
        if (legacyAddress == null || !legacyAddress.contains(",")) {
            return null;
        }
        String last = legacyAddress.substring(legacyAddress.lastIndexOf(',') + 1).trim();
        return last.isEmpty() || last.chars().anyMatch(Character::isDigit) && !last.startsWith("TP") ? null : last;
    }
}
