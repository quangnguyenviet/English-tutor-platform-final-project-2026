package com.mycompany.englishtutor.module.matching.service;

import java.util.List;
import java.util.regex.Pattern;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.matching.api.request.ConsultationRequest;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;
import com.mycompany.englishtutor.shared.util.PhoneNumbers;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Yêu cầu tư vấn từ trang công khai: tạo đơn NEW chờ nhân viên hỗ trợ gọi lại. Không chặn theo SĐT đã có tài khoản và
 * không tạo hồ sơ phụ huynh; phụ huynh đang đăng nhập thì gắn đơn vào hồ sơ của họ.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ConsultationService {

    static final Pattern VN_PHONE = Pattern.compile("^0[35789]\\d{8}$");

    JdbcTemplate jdbcTemplate;
    PhoneRateLimiter rateLimiter;
    MatchingLifecycleSupport lifecycle;
    ClassRequestAssignmentService assignment;

    /** Khách bấm "Gửi yêu cầu tư vấn" (không cần đăng nhập): tạo một đơn {@code NEW} để nhân viên hỗ trợ gọi lại. */
    @Transactional
    public void submit(ConsultationRequest request) {
        // Bước 1: chuẩn hóa SĐT (+84.../84... -> 0...) rồi kiểm tra đúng đầu số di động Việt Nam (03, 05, 07, 08, 09 + 8 số).
        String phone = PhoneNumbers.normalize(request.phone());
        if (phone == null || !VN_PHONE.matcher(phone).matches()) {
            throw new AppException(ErrorCode.CHAT_INVALID_PHONE);
        }
        // Bước 2: chống gửi dồn: tối đa 5 yêu cầu/giờ cho mỗi SĐT (đếm trong bộ nhớ), quá thì TOO_MANY_REQUESTS (429).
        if (!rateLimiter.tryAcquire(phone)) {
            throw new AppException(ErrorCode.TOO_MANY_REQUESTS);
        }
        // Bước 3: chống đơn trùng.
        // Đang có yêu cầu chờ gọi lại cho số này thì không tạo thêm.
        Integer waiting = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM class_requests WHERE source = 'CONSULT' AND status IN ('NEW', 'WORKING') AND contact_phone = ?",
                Integer.class, phone);
        // Đã có đơn chờ thì thoát im lặng (không báo lỗi) để người gửi lại không biết SĐT đã tồn tại, và không tạo đơn thứ hai.
        if (waiting != null && waiting > 0) {
            return;
        }
        // Bước 4: tạo đơn NEW, nguồn CONSULT, chỉ có tên và SĐT liên hệ. parent_id lấy từ phụ huynh đang đăng nhập (nếu có),
        // khách vãng lai thì để trống; chưa tạo hồ sơ phụ huynh (nhân viên tạo sau khi gọi điện, ở C2).
        String fullName = request.fullName().trim();
        Long id = jdbcTemplate.queryForObject(
                """
                INSERT INTO class_requests (parent_id, status, source, contact_name, contact_phone)
                VALUES (?, 'NEW', 'CONSULT', ?, ?) RETURNING id
                """,
                Long.class, currentParentId(), fullName, phone);
        // Bước 5: tự gán cho nhân viên đang online, ít đơn nhất và dưới giới hạn; không ai đủ điều kiện thì ownerId = null.
        Long ownerId = assignment.autoAssign(id).orElse(null);
        // Bước 6: báo đúng người: có người phụ trách thì báo riêng người đó, không thì báo tất cả nhân viên hỗ trợ.
        String content = fullName + " (" + phone + ") cần được gọi lại tư vấn.";
        if (ownerId == null) {
            lifecycle.notifySupportStaffs("Yêu cầu tư vấn mới", content, "CLASS_REQUEST", id);
        } else {
            lifecycle.notifyUser(ownerId, "Yêu cầu tư vấn mới", content, "CLASS_REQUEST", id);
        }
    }

    /** Mã phụ huynh của người đang đăng nhập; chưa đăng nhập hoặc không phải phụ huynh thì null (khách vãng lai). */
    private Long currentParentId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication.getName() == null) {
            return null;
        }
        List<Long> ids = jdbcTemplate.queryForList(
                """
                SELECT p.id FROM parents p JOIN users u ON u.id = p.user_id
                WHERE u.username = ? AND u.role = 'PARENT'
                """,
                Long.class, authentication.getName());
        return ids.isEmpty() ? null : ids.get(0);
    }
}
