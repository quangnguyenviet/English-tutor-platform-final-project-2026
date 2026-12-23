package com.mycompany.englishtutor.module.matching.service;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.domain.UserRole;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Tài khoản phụ huynh do hệ thống tự tạo khi nhân viên hỗ trợ tạo đơn hoặc đăng lớp từ yêu cầu tư vấn. SĐT đã có
 * hồ sơ thì dùng lại, chỉ tạo thêm tài khoản khi hồ sơ chưa có.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ParentAccountService {

    /** HAS_ACCOUNT: đã có tài khoản; NO_ACCOUNT: có hồ sơ nhưng chưa đăng nhập được; NEW: SĐT chưa ai dùng. */
    public record PhoneStatus(String status, Long parentId, String parentName, int childCount) {}

    JdbcTemplate jdbcTemplate;
    UserRepository userRepository;
    PasswordEncoder passwordEncoder;

    public PhoneStatus lookup(String phone) {
        return jdbcTemplate.query(
                        """
                        SELECT p.id, p.full_name, p.user_id,
                               (SELECT COUNT(*) FROM students s WHERE s.parent_id = p.id) AS children
                        FROM parents p WHERE p.phone = ?
                        """,
                        (rs, i) -> new PhoneStatus(rs.getObject("user_id") != null ? "HAS_ACCOUNT" : "NO_ACCOUNT",
                                rs.getLong("id"), rs.getString("full_name"), rs.getInt("children")),
                        phone)
                .stream()
                .findFirst()
                .orElseGet(() -> new PhoneStatus("NEW", null, null, 0));
    }

    public List<String> childNames(Long parentId) {
        return jdbcTemplate.queryForList(
                "SELECT u.full_name FROM students s JOIN users u ON u.id = s.id WHERE s.parent_id = ? ORDER BY s.id",
                String.class, parentId);
    }

    /** Tỷ lệ phí nhận lớp đang hiệu lực theo loại lớp (platform_fee_policies). */
    public Map<String, BigDecimal> feeRates() {
        Map<String, BigDecimal> rates = new LinkedHashMap<>();
        jdbcTemplate.query(
                """
                SELECT DISTINCT ON (class_type) class_type, fee_percentage FROM platform_fee_policies
                WHERE active AND effective_from <= NOW() ORDER BY class_type, effective_from DESC, id DESC
                """,
                (RowCallbackHandler) rs -> rates.put(rs.getString("class_type"), rs.getBigDecimal("fee_percentage")));
        return rates;
    }

    /**
     * Hồ sơ phụ huynh của SĐT, bảo đảm có tài khoản đăng nhập (mật khẩu mặc định, phải đổi lần đầu).
     * Trả về id bảng parents. lookup(phone) cho biết SĐT đang ở một trong ba tình huống:
     * HAS_ACCOUNT, NO_ACCOUNT (có hồ sơ phụ huynh nhưng chưa có tài khoản), NEW (chưa có gì).
     */
    public Long ensureParent(String fullName, String phone) {
        PhoneStatus existing = lookup(phone);
        // Tình huống 1: đã có hồ sơ và tài khoản -> dùng lại, không tạo thêm. Không so tên với tên đã lưu.
        if ("HAS_ACCOUNT".equals(existing.status())) {
            return existing.parentId();
        }
        // Tình huống 2: có hồ sơ phụ huynh nhưng chưa có tài khoản -> tạo users (username = SĐT) rồi gắn vào hồ sơ cũ.
        if (existing.parentId() != null) {
            User user = createUser(existing.parentName(), phone);
            jdbcTemplate.update("UPDATE parents SET user_id = ? WHERE id = ?", user.getId(), existing.parentId());
            return existing.parentId();
        }
        // Tình huống 3: SĐT hoàn toàn mới -> tạo users trước, rồi INSERT parents trỏ tới user đó và lấy id vừa sinh (RETURNING id).
        User user = createUser(fullName, phone);
        return jdbcTemplate.queryForObject(
                "INSERT INTO parents (user_id, full_name, phone) VALUES (?, ?, ?) RETURNING id",
                Long.class, user.getId(), fullName, phone);
    }

    /** Tên đăng nhập là SĐT. Mỗi SĐT chỉ thuộc một tài khoản nên số đã được dùng thì từ chối. */
    private User createUser(String fullName, String phone) {
        if (userRepository.existsByPhone(phone) || userRepository.existsByUsername(phone)) {
            throw new AppException(ErrorCode.PHONE_EXISTED);
        }
        return userRepository.save(User.builder()
                .username(phone)
                .phone(phone)
                .fullName(fullName)
                .passwordHash(passwordEncoder.encode(StudentAccountService.DEFAULT_STUDENT_PASSWORD))
                .role(UserRole.PARENT.name())
                .status("ACTIVE")
                .mustChangePassword(true)
                .build());
    }

    /** Mật khẩu mặc định của tài khoản hệ thống tạo, khi phụ huynh chưa đổi; để nhân viên hỗ trợ đọc lại. */
    public String unchangedDefaultPassword(Long parentId) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                """
                SELECT u.password_hash FROM parents p JOIN users u ON u.id = p.user_id
                WHERE p.id = ? AND u.must_change_password AND (u.username = p.phone OR u.username LIKE 'ph\\_%')
                """,
                parentId);
        if (rows.isEmpty()) {
            return null;
        }
        String hash = (String) rows.get(0).get("password_hash");
        return hash != null && passwordEncoder.matches(StudentAccountService.DEFAULT_STUDENT_PASSWORD, hash)
                ? StudentAccountService.DEFAULT_STUDENT_PASSWORD
                : null;
    }
}
