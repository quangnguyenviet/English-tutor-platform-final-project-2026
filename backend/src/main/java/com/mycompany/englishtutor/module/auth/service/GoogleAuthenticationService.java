package com.mycompany.englishtutor.module.auth.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.auth.api.request.GoogleOAuthCallbackRequest;
import com.mycompany.englishtutor.module.auth.api.response.GoogleAuthenticationResponse;
import com.mycompany.englishtutor.module.auth.domain.OAuthAccount;
import com.mycompany.englishtutor.module.auth.repository.OAuthAccountRepository;
import com.mycompany.englishtutor.module.tutor.domain.Tutor;
import com.mycompany.englishtutor.module.tutor.repository.TutorRepository;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.domain.UserRole;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.RequiredArgsConstructor;

/**
 * [A3 - Khách] Đăng nhập/đăng ký bằng tài khoản Google (OAuth2 + PKCE), dùng cho Phụ huynh và Gia sư.
 * Luồng: FE xin đường dẫn Google (authorizationUrl) -> người dùng đồng ý -> Google trả code về FE -> FE gửi code + codeVerifier lên (authenticate)
 * -> hệ thống đổi code lấy thông tin (GoogleIdentity), tìm hoặc tạo user rồi cấp JWT như đăng nhập thường.
 * Tài khoản Google không có mật khẩu (passwordHash = null).
 */
@Service
@RequiredArgsConstructor
public class GoogleAuthenticationService {
    private static final String PROVIDER = "GOOGLE";

    private final GoogleOAuthClient googleOAuthClient;
    private final OAuthAccountRepository oAuthAccountRepository;
    private final UserRepository userRepository;
    private final AuthenticationService authenticationService;
    private final JdbcTemplate jdbcTemplate;
    private final TutorRepository tutorRepository;

    /** Ghép URL đăng nhập Google từ redirectUri, state (chống CSRF), codeChallenge (PKCE) và nonce (chống phát lại). */
    public String authorizationUrl(String redirectUri, String state, String codeChallenge, String nonce) {
        return googleOAuthClient.buildAuthorizationUrl(redirectUri, state, codeChallenge, nonce);
    }

    /**
     * Xử lý callback Google trong một giao dịch:
     * 1. Đổi code lấy GoogleIdentity (Google xác thực nonce và codeVerifier).
     * 2. Vai trò yêu cầu là TUTOR nếu FE gửi role=TUTOR, còn lại coi là PARENT.
     * 3. Đã từng liên kết Google (oauth_accounts) thì lấy user cũ; chưa thì tạo gia sư (liên kết nếu email đã có) hoặc tạo phụ huynh.
     * 4. Vai trò của user khác vai trò yêu cầu -> GOOGLE_OAUTH_ACCOUNT_CONFLICT; tài khoản không ACTIVE -> ACCOUNT_INACTIVE.
     * 5. Phụ huynh cũ: giữ tên trong hồ sơ parents, chỉ cập nhật ảnh và email từ Google.
     * 6. Cấp JWT và trả cờ newUser để FE biết có phải lần đầu hay không; gia sư kèm profileStatus để FE chuyển đúng trang.
     */
    @Transactional
    public GoogleAuthenticationResponse authenticate(GoogleOAuthCallbackRequest request) {
        GoogleIdentity identity = googleOAuthClient.exchangeCode(
                request.getCode(), request.getCodeVerifier(), request.getRedirectUri(), request.getNonce());

        UserRole requestedRole = "TUTOR".equals(request.getRole()) ? UserRole.TUTOR : UserRole.PARENT;
        var existingAccount = oAuthAccountRepository.findByProviderAndProviderUserId(PROVIDER, identity.subject());
        boolean newUser = existingAccount.isEmpty();
        User user = existingAccount
                .map(account -> userRepository
                        .findById(account.getUserId())
                        .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED)))
                .orElseGet(() -> requestedRole == UserRole.TUTOR ? createOrLinkTutor(identity) : createParent(identity));

        if (!requestedRole.name().equals(user.getRole())) {
            throw new AppException(ErrorCode.GOOGLE_OAUTH_ACCOUNT_CONFLICT);
        }
        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new AppException(ErrorCode.ACCOUNT_INACTIVE);
        }

        if (!newUser && requestedRole == UserRole.PARENT) {
            // Đã có hồ sơ phụ huynh thì giữ tên trong hồ sơ (kể cả khi họ đã xóa SĐT), không ghi đè bằng tên Google.
            String fullName = jdbcTemplate
                    .queryForList(
                            "SELECT full_name FROM parents WHERE user_id = ?",
                            String.class,
                            user.getId())
                    .stream()
                    .findFirst()
                    .orElse(identity.fullName());
            user.setFullName(fullName);
            user.setAvatarUrl(identity.avatarUrl());
            user = userRepository.save(user);

            OAuthAccount account = existingAccount.orElseThrow();
            account.setEmail(identity.email());
            account.setAvatarUrl(identity.avatarUrl());
            oAuthAccountRepository.save(account);
            jdbcTemplate.update(
                    "UPDATE parents SET full_name = ?, email = ?, updated_at = NOW() WHERE user_id = ?",
                    fullName,
                    identity.email(),
                    user.getId());
        }

        String profileStatus = requestedRole == UserRole.TUTOR
                ? tutorRepository.findById(user.getId()).map(Tutor::getProfileStatus).orElse(null)
                : null;

        return GoogleAuthenticationResponse.builder()
                .token(authenticationService.issueToken(user))
                .authenticated(true)
                .newUser(newUser)
                .userId(user.getId())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .avatarUrl(user.getAvatarUrl())
                .role(user.getRole())
                .profileStatus(profileStatus)
                .build();
    }

    /**
     * Gia sư đăng nhập Google lần đầu: nếu email đã có tài khoản gia sư thì liên kết (email đã được Google xác minh),
     * nếu chưa có tài khoản nào thì tạo gia sư mới với hồ sơ INCOMPLETE. Email thuộc vai trò khác thì từ chối.
     */
    private User createOrLinkTutor(GoogleIdentity identity) {
        try {
            var existing = userRepository.findByEmailIgnoreCase(identity.email());
            User user;
            if (existing.isPresent()) {
                user = existing.get();
                if (!UserRole.TUTOR.name().equals(user.getRole())) {
                    throw new AppException(ErrorCode.GOOGLE_OAUTH_ACCOUNT_CONFLICT);
                }
            } else {
                user = userRepository.save(User.builder()
                        .username(uniqueUsername(identity.subject(), "tutor_g_"))
                        .passwordHash(null)
                        .fullName(identity.fullName())
                        .email(identity.email())
                        .avatarUrl(identity.avatarUrl())
                        .role(UserRole.TUTOR.name())
                        .status("ACTIVE")
                        .mustChangePassword(false)
                        .build());
                tutorRepository.save(Tutor.builder().user(user).profileStatus("INCOMPLETE").build());
            }
            oAuthAccountRepository.save(OAuthAccount.builder()
                    .userId(user.getId())
                    .provider(PROVIDER)
                    .providerUserId(identity.subject())
                    .email(identity.email())
                    .avatarUrl(identity.avatarUrl())
                    .build());
            return user;
        } catch (DataIntegrityViolationException exception) {
            throw new AppException(ErrorCode.GOOGLE_OAUTH_ACCOUNT_CONFLICT);
        }
    }

    /**
     * Phụ huynh lần đầu đăng nhập Google: email đã có tài khoản bất kỳ thì từ chối (tránh chiếm tài khoản).
     * Tạo users + oauth_accounts + dòng parents (phone để NULL, phụ huynh bổ sung sau).
     */
    private User createParent(GoogleIdentity identity) {
        if (userRepository.findByEmailIgnoreCase(identity.email()).isPresent()) {
            throw new AppException(ErrorCode.GOOGLE_OAUTH_ACCOUNT_CONFLICT);
        }

        try {
            User user = userRepository.save(User.builder()
                    .username(uniqueUsername(identity.subject(), "parent_g_"))
                    .passwordHash(null)
                    .fullName(identity.fullName())
                    .email(identity.email())
                    .avatarUrl(identity.avatarUrl())
                    .role(UserRole.PARENT.name())
                    .status("ACTIVE")
                    .mustChangePassword(false)
                    .build());

            oAuthAccountRepository.save(OAuthAccount.builder()
                    .userId(user.getId())
                    .provider(PROVIDER)
                    .providerUserId(identity.subject())
                    .email(identity.email())
                    .avatarUrl(identity.avatarUrl())
                    .build());

            jdbcTemplate.update(
                    "INSERT INTO parents (user_id, full_name, phone, email) VALUES (?, ?, NULL, ?)",
                    user.getId(),
                    identity.fullName(),
                    identity.email());
            return user;
        } catch (DataIntegrityViolationException exception) {
            throw new AppException(ErrorCode.GOOGLE_OAUTH_ACCOUNT_CONFLICT);
        }
    }

    /** Sinh username không trùng từ mã định danh Google (subject): giữ ký tự chữ-số, cắt tối đa 32 ký tự, thêm hậu tố _1, _2... nếu trùng (tối đa 999 lần). */
    private String uniqueUsername(String providerSubject, String prefix) {
        String normalized = providerSubject.replaceAll("[^a-zA-Z0-9]", "");
        if (normalized.isBlank()) {
            throw new AppException(ErrorCode.GOOGLE_OAUTH_INVALID);
        }
        String base = prefix + normalized.substring(0, Math.min(normalized.length(), 32));
        String candidate = base;
        int suffix = 1;
        while (userRepository.existsByUsername(candidate)) {
            candidate = base + "_" + suffix++;
            if (suffix > 999) {
                throw new AppException(ErrorCode.GOOGLE_OAUTH_ACCOUNT_CONFLICT);
            }
        }
        return candidate;
    }
}
