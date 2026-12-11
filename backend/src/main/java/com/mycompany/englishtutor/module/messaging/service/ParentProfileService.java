package com.mycompany.englishtutor.module.messaging.service;

import java.util.List;
import java.util.regex.Pattern;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.matching.service.StudentAccountService;
import com.mycompany.englishtutor.module.messaging.api.ParentProfileRequest;
import com.mycompany.englishtutor.module.messaging.api.ParentProfileResponse;
import com.mycompany.englishtutor.module.messaging.service.MessagingActor.ParentRef;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;
import com.mycompany.englishtutor.shared.util.PhoneNumbers;

import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;

/** Hồ sơ phụ huynh (wizard truy cập và trang cá nhân): SĐT, họ tên, khu vực, địa chỉ. */
@Service
@RequiredArgsConstructor
public class ParentProfileService {

    private static final Pattern VN_PHONE = Pattern.compile("^0[35789]\\d{8}$");

    private final JdbcTemplate jdbcTemplate;
    private final MessagingActor actor;
    private final AuditLogService auditLogService;

    @Transactional(readOnly = true)
    public ParentProfileResponse getMyProfile() {
        return toResponse(actor.requireParent());
    }

    /** Tài khoản của một con thuộc phụ huynh đang đăng nhập; mật khẩu lưu dạng hash nên chỉ lộ được mật khẩu mặc định chưa đổi. */
    @Transactional(readOnly = true)
    public ParentProfileResponse.ChildAccount getChildAccount(Long studentId) {
        ParentRef parent = actor.requireParent();
        List<ParentProfileResponse.ChildAccount> rows = jdbcTemplate.query(
                """
                SELECT u.id, u.full_name, u.username, u.must_change_password
                FROM students s JOIN users u ON u.id = s.id
                WHERE s.id = ? AND s.parent_id = ?
                """,
                (rs, i) -> {
                    boolean changed = !rs.getBoolean("must_change_password");
                    return new ParentProfileResponse.ChildAccount(rs.getLong("id"), rs.getString("full_name"),
                            rs.getString("username"), changed,
                            changed ? null : StudentAccountService.DEFAULT_STUDENT_PASSWORD);
                },
                studentId, parent.parentId());
        if (rows.isEmpty()) {
            throw new AppException(ErrorCode.USER_NOT_EXISTED);
        }
        return rows.get(0);
    }

    @Transactional
    public ParentProfileResponse saveProfile(ParentProfileRequest request, HttpServletRequest http) {
        ParentRef parent = actor.requireParent();
        String phone = request.phone() == null ? null : requireOwnPhone(request.phone(), parent.parentId());
        if (phone == null && hasPasswordLogin(parent.userId())) {
            throw new AppException(ErrorCode.PARENT_PHONE_REQUIRED_FOR_LOGIN);
        }
        jdbcTemplate.update(
                """
                UPDATE parents SET phone = ?, full_name = ?, province = ?, ward = ?, address = ?, updated_at = NOW()
                WHERE id = ?
                """,
                phone, request.fullName().trim(), request.province(), request.ward(), request.address(),
                parent.parentId());
        jdbcTemplate.update("UPDATE users SET phone = ? WHERE id = ?", phone, parent.userId());
        // Tên hiển thị trong phòng chat và trên header lấy từ users nên phải đổi cùng lúc.
        jdbcTemplate.update("UPDATE users SET full_name = ?, updated_at = NOW() WHERE id = ?",
                request.fullName().trim(), parent.userId());
        auditLogService.log(parent.userId(), "UPDATE_PARENT_PROFILE", "PARENT", parent.parentId(), null, http);
        return toResponse(actor.parentOfUser(parent.userId()));
    }

    /** Chuẩn hóa SĐT phụ huynh vừa nhập; số đã thuộc hồ sơ khác thì chặn. */
    private String requireOwnPhone(String input, Long parentId) {
        String phone = PhoneNumbers.normalize(input);
        if (phone == null || !VN_PHONE.matcher(phone).matches()) {
            throw new AppException(ErrorCode.CHAT_INVALID_PHONE);
        }
        // Số thuộc hồ sơ khác (kể cả hồ sơ cũ chưa có tài khoản) thì chặn, không lộ chủ số; hồ sơ cũ do trung tâm xử lý.
        Integer owners = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM parents WHERE phone = ? AND id <> ?", Integer.class, phone, parentId);
        if (owners != null && owners > 0) {
            throw new AppException(ErrorCode.PARENT_PHONE_ALREADY_REGISTERED);
        }
        Integer accounts = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*) FROM users
                WHERE (phone = ? OR username = ?) AND id IS DISTINCT FROM (SELECT user_id FROM parents WHERE id = ?)
                """,
                Integer.class, phone, phone, parentId);
        if (accounts != null && accounts > 0) {
            throw new AppException(ErrorCode.PHONE_EXISTED);
        }
        return phone;
    }

    /** Tài khoản đăng nhập bằng SĐT: xóa SĐT là mất đường đăng nhập. */
    private boolean hasPasswordLogin(Long userId) {
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM users WHERE id = ? AND password_hash IS NOT NULL", Integer.class, userId);
        return count != null && count > 0;
    }

    private ParentProfileResponse toResponse(ParentRef parent) {
        List<ParentProfileResponse.ChildItem> children = jdbcTemplate.query(
                """
                SELECT s.id, u.full_name, s.grade FROM students s JOIN users u ON u.id = s.id
                WHERE s.parent_id = ? ORDER BY u.full_name
                """,
                (rs, i) -> new ParentProfileResponse.ChildItem(rs.getLong("id"), rs.getString("full_name"), rs.getString("grade")),
                parent.parentId());
        return new ParentProfileResponse(
                parent.parentId(), parent.fullName(), parent.phone(), parent.province(),
                parent.ward(), parent.address(), parent.profileComplete(), children);
    }
}
