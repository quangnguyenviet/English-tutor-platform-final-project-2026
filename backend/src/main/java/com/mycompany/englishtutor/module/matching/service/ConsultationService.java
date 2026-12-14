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

    @Transactional
    public void submit(ConsultationRequest request) {
        String phone = PhoneNumbers.normalize(request.phone());
        if (phone == null || !VN_PHONE.matcher(phone).matches()) {
            throw new AppException(ErrorCode.CHAT_INVALID_PHONE);
        }
        if (!rateLimiter.tryAcquire(phone)) {
            throw new AppException(ErrorCode.TOO_MANY_REQUESTS);
        }
        // Đang có yêu cầu chờ gọi lại cho số này thì không tạo thêm.
        Integer waiting = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM class_requests WHERE source = 'CONSULT' AND status IN ('NEW', 'WORKING') AND contact_phone = ?",
                Integer.class, phone);
        if (waiting != null && waiting > 0) {
            return;
        }
        String fullName = request.fullName().trim();
        Long id = jdbcTemplate.queryForObject(
                """
                INSERT INTO class_requests (parent_id, status, source, contact_name, contact_phone)
                VALUES (?, 'NEW', 'CONSULT', ?, ?) RETURNING id
                """,
                Long.class, currentParentId(), fullName, phone);
        Long ownerId = assignment.autoAssign(id).orElse(null);
        String content = fullName + " (" + phone + ") cần được gọi lại tư vấn.";
        if (ownerId == null) {
            lifecycle.notifySupportStaffs("Yêu cầu tư vấn mới", content, "CLASS_REQUEST", id);
        } else {
            lifecycle.notifyUser(ownerId, "Yêu cầu tư vấn mới", content, "CLASS_REQUEST", id);
        }
    }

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
