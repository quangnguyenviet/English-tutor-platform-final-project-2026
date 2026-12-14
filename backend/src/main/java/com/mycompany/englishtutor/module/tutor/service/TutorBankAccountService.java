package com.mycompany.englishtutor.module.tutor.service;

import java.util.Map;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.tutor.api.request.TutorBankAccountRequest;
import com.mycompany.englishtutor.module.tutor.api.response.TutorBankAccountResponse;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;
import com.mycompany.englishtutor.module.audit.service.AuditLogService;

import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Tài khoản nhận tiền của gia sư. Sửa được ở mọi trạng thái hồ sơ (kể cả khi hồ sơ đang khóa chờ duyệt),
 * tách khỏi luồng hồ sơ 5 bước.
 */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = lombok.AccessLevel.PRIVATE, makeFinal = true)
public class TutorBankAccountService {

    JdbcTemplate jdbcTemplate;
    UserRepository userRepository;
    AuditLogService auditLogService;

    @Transactional(readOnly = true)
    public TutorBankAccountResponse getMine() {
        return read(currentUserId());
    }

    @Transactional
    public TutorBankAccountResponse updateMine(TutorBankAccountRequest request) {
        Long tutorId = currentUserId();
        int updated = jdbcTemplate.update(
                """
                UPDATE tutors SET bank_account_name = ?, bank_name = ?, bank_account_number = ?, updated_at = NOW()
                WHERE id = ?
                """,
                request.getAccountName().trim(), request.getBankName().trim(), request.getAccountNumber().trim(), tutorId);
        if (updated == 0) {
            throw new AppException(ErrorCode.TUTOR_PROFILE_NOT_FOUND);
        }
        // Không ghi số tài khoản vào nhật ký, chỉ ghi rằng đã đổi.
        auditLogService.log(tutorId, "UPDATE_TUTOR_BANK_ACCOUNT", "TUTOR", tutorId, Map.of(), null);
        return read(tutorId);
    }

    private TutorBankAccountResponse read(Long tutorId) {
        return jdbcTemplate.query(
                        "SELECT bank_account_name, bank_name, bank_account_number FROM tutors WHERE id = ?",
                        (rs, i) -> TutorBankAccountResponse.builder()
                                .accountName(rs.getString("bank_account_name"))
                                .bankName(rs.getString("bank_name"))
                                .accountNumber(rs.getString("bank_account_number"))
                                .build(),
                        tutorId)
                .stream().findFirst()
                .orElseThrow(() -> new AppException(ErrorCode.TUTOR_PROFILE_NOT_FOUND));
    }

    private Long currentUserId() {
        var authentication = SecurityContextHolder.getContext().getAuthentication();
        return userRepository.findByUsername(authentication.getName())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED))
                .getId();
    }
}
