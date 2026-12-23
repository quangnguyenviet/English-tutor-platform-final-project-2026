package com.mycompany.englishtutor.module.auth.service;

import java.text.ParseException;

import com.mycompany.englishtutor.module.auth.api.request.ChangePasswordRequest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.StringJoiner;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.mycompany.englishtutor.module.auth.api.request.AuthenticationRequest;
import com.mycompany.englishtutor.module.auth.api.request.IntrospectRequest;
import com.mycompany.englishtutor.module.auth.api.request.LogoutRequest;
import com.mycompany.englishtutor.module.auth.api.request.RefreshRequest;
import com.mycompany.englishtutor.module.auth.api.request.TutorRegistrationRequest;
import com.mycompany.englishtutor.module.auth.api.response.AuthenticationResponse;
import com.mycompany.englishtutor.module.auth.api.response.IntrospectResponse;
import com.mycompany.englishtutor.module.auth.api.response.TutorRegistrationResponse;
import com.mycompany.englishtutor.module.auth.domain.InvalidatedToken;
import com.mycompany.englishtutor.module.auth.repository.InvalidatedTokenRepository;
import com.mycompany.englishtutor.module.tutor.domain.Tutor;
import com.mycompany.englishtutor.module.tutor.repository.TutorRepository;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.domain.UserRole;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.util.PhoneNumbers;
import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;

import lombok.AccessLevel;
import com.mycompany.englishtutor.module.messaging.service.RocketChatAccountService;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AuthenticationService {
    /** Mật khẩu mặc định cấp cho học sinh/nhân sự mới — không được dùng lại làm mật khẩu mới. */
    static final String DEFAULT_PASSWORD = "EnglishPath@123";

    UserRepository userRepository;
    InvalidatedTokenRepository invalidatedTokenRepository;
    TutorRepository tutorRepository;
    RocketChatAccountService rocketChatAccountService;
    @NonFinal
    @Value("${jwt.signerKey}")
    protected String SIGNER_KEY;

    @NonFinal
    @Value("${jwt.valid-duration}")
    protected long VALID_DURATION;

    @NonFinal
    @Value("${jwt.refreshable-duration}")
    protected long REFRESHABLE_DURATION;

    /** Kiểm tra token còn hợp lệ không (đúng chữ ký, chưa hết hạn, chưa bị đăng xuất); không ném lỗi, chỉ trả valid true/false. */
    public IntrospectResponse introspect(IntrospectRequest request) throws JOSEException, ParseException {
        var token = request.getToken();
        boolean isValid = true;

        try {
            verifyToken(token, false);
        } catch (AppException e) {
            isValid = false;
        }

        return IntrospectResponse.builder().valid(isValid).build();
    }

    /** Đăng nhập (A3): kiểm tra tài khoản + mật khẩu + trạng thái rồi cấp JWT. */
    public AuthenticationResponse authenticate(AuthenticationRequest request) {
        PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(10);
        // Bước 1: tìm tài khoản theo tên đăng nhập; không thấy thì thử coi chuỗi nhập là SĐT phụ huynh (đã chuẩn hóa về 0xxxxxxxxx).
        // Không có cả hai -> USER_NOT_EXISTED.
        var user = userRepository
                .findByUsername(request.getUsername())
                .or(() -> userRepository.findParentLoginByPhone(PhoneNumbers.normalize(request.getUsername())))
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        // Bước 2: tài khoản chưa có mật khẩu (ví dụ chỉ đăng nhập Google) thì không đăng nhập bằng mật khẩu được.
        if (user.getPasswordHash() == null) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        // Bước 3: so mật khẩu nhập với mã băm BCrypt trong DB (không bao giờ lưu/so mật khẩu thô); sai -> UNAUTHENTICATED.
        boolean authenticated = passwordEncoder.matches(request.getPassword(), user.getPasswordHash());

        if (!authenticated) throw new AppException(ErrorCode.UNAUTHENTICATED);

        // Bước 4: chặn tài khoản không còn ACTIVE (bị Admin vô hiệu hóa) -> ACCOUNT_INACTIVE. Kiểm tra SAU mật khẩu nên
        // người không biết mật khẩu không dò được trạng thái tài khoản.
        // Chặn đăng nhập với tài khoản đã bị vô hiệu hóa (UC-ADM-11 / Luồng 25)
        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new AppException(ErrorCode.ACCOUNT_INACTIVE);
        }

        // Bước 5: cấp JWT; trả kèm cờ mustChangePassword để FE ép đổi mật khẩu ở lần đăng nhập đầu (tài khoản do Admin/NV cấp).
        var token = issueToken(user);

        return AuthenticationResponse.builder()
                .token(token)
                .authenticated(true)
                .mustChangePassword(user.isMustChangePassword())
                .build();
    }

    /**
     * Đổi mật khẩu (API_DESIGN 3.1): xác minh mật khẩu cũ. Trừ phụ huynh và học sinh, mật khẩu mới phải khác mật khẩu cũ,
     * khác mật khẩu mặc định và đủ mạnh (≥ 8 ký tự, có chữ hoa, chữ thường, số).
     * Thành công thì gỡ cờ {@code must_change_password}.
     */
    public void changePassword(String username, ChangePasswordRequest request) {
        // Bước 1: lấy tài khoản của người đang đăng nhập (username lấy từ token, không tin dữ liệu FE gửi).
        PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(10);
        var user = userRepository
                .findByUsername(username)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        if (user.getPasswordHash() == null) {
            throw new AppException(ErrorCode.UNAUTHORIZED);
        }

        // Bước 2: xác minh mật khẩu cũ; sai -> OLD_PASSWORD_INCORRECT.
        if (!passwordEncoder.matches(request.getOldPassword(), user.getPasswordHash())) {
            throw new AppException(ErrorCode.OLD_PASSWORD_INCORRECT);
        }
        String next = request.getNewPassword();
        // Phụ huynh và học sinh được đặt mật khẩu tùy ý; các vai trò còn lại giữ quy tắc mật khẩu mạnh.
        boolean freeChoice = UserRole.PARENT.name().equals(user.getRole())
                || UserRole.STUDENT.name().equals(user.getRole());
        if (!freeChoice) {
            if (next.equals(request.getOldPassword()) || DEFAULT_PASSWORD.equals(next)) {
                throw new AppException(ErrorCode.NEW_PASSWORD_REUSED);
            }
            if (!isStrongPassword(next)) {
                throw new AppException(ErrorCode.NEW_PASSWORD_WEAK);
            }
        }

        // Bước 3 (xem khối if ở trên): vai trò khác phụ huynh/học sinh phải đặt mật khẩu mới khác cũ, khác mặc định, đủ mạnh.
        // Bước 4: lưu mã băm BCrypt của mật khẩu mới và gỡ cờ buộc đổi mật khẩu.
        user.setPasswordHash(passwordEncoder.encode(next));
        user.setMustChangePassword(false);
        userRepository.save(user);
    }

    /** Mật khẩu mạnh: ít nhất 8 ký tự, có chữ hoa, chữ thường và chữ số. */
    private static boolean isStrongPassword(String password) {
        return password.length() >= 8
                && password.chars().anyMatch(Character::isUpperCase)
                && password.chars().anyMatch(Character::isLowerCase)
                && password.chars().anyMatch(Character::isDigit);
    }

    /**
     * Đăng ký tài khoản gia sư từ frontend (UC-T01).
     * - Tạo {@link User} với role = TUTOR, status = ACTIVE, mustChangePassword = true.
     * - Tạo {@link Tutor} với profile_status = INCOMPLETE (chờ gia sư hoàn thiện hồ sơ).
     * - Trả về JWT để frontend dùng cho các API xác thực sau.
     *
     * @param request thông tin đăng ký (fullName, email, password)
     * @return TutorRegistrationResponse chứa token + thông tin user
     */
    public TutorRegistrationResponse registerTutor(TutorRegistrationRequest request) {
        log.info("Starting tutor registration for email: {}", request.getEmail());

        // Bước 1: email đã dùng rồi thì dừng ngay (EMAIL_EXISTED).
        if (userRepository.existsByEmail(request.getEmail())) {
            log.warn("Email already exists: {}", request.getEmail());
            throw new AppException(ErrorCode.EMAIL_EXISTED);
        }

        // Bước 2: sinh tên đăng nhập từ phần trước dấu @ của email (tự thêm hậu tố số nếu trùng).
        String username = deriveUsername(request.getEmail());
        log.info("Derived username: {}", username);

        PasswordEncoder passwordEncoder = new BCryptPasswordEncoder(10);

        // Bước 3: tạo tài khoản vai trò TUTOR, ACTIVE, mật khẩu băm BCrypt. Cờ mustChangePassword = true theo code hiện tại.
        User user = User.builder()
                .username(username)
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .fullName(request.getFullName())
                .email(request.getEmail())
                .role(UserRole.TUTOR.name())
                .status("ACTIVE")
                .mustChangePassword(true)
                .build();

        try {
            user = userRepository.save(user);
            log.info("User saved successfully with id: {}", user.getId());
        } catch (org.springframework.dao.DataIntegrityViolationException exception) {
            // Hai người đăng ký cùng email cùng lúc: kiểm tra existsByEmail ở trên lọt qua, ràng buộc UNIQUE của DB chặn người thứ hai.
            log.error("DataIntegrityViolationException during user save", exception);
            throw new AppException(ErrorCode.EMAIL_EXISTED);
        } catch (Exception exception) {
            log.error("Unexpected error during user save", exception);
            throw exception;
        }

        // Tạo bản ghi tutors với profile_status = INCOMPLETE
        // Lưu ý: Với @MapsId, KHÔNG set id thủ công - Hibernate tự lấy từ User
        Tutor tutor = Tutor.builder()
                .user(user)
                .profileStatus("INCOMPLETE")
                .build();
        tutorRepository.save(tutor);

        // Bước 5: cấp JWT luôn để gia sư đăng nhập ngay sau đăng ký và đi tiếp sang thiết lập hồ sơ (B1).
        String token = issueToken(user);

        return TutorRegistrationResponse.builder()
                .token(token)
                .authenticated(true)
                .userId(user.getId())
                .username(user.getUsername())
                .fullName(user.getFullName())
                .email(user.getEmail())
                .role(user.getRole())
                .status(user.getStatus())
                .profileStatus(tutor.getProfileStatus())
                .build();
    }

    /**
     * Derive username từ email local-part. Nếu đã tồn tại, append hậu tố số.
     * VD: nguyenvana@gmail.com -> "nguyenvana", nếu trùng -> "nguyenvana_1", ...
     */
    private String deriveUsername(String email) {
        String localPart = email.substring(0, email.indexOf('@'));
        // Chuẩn hoá: chỉ giữ chữ thường, số, dấu gạch dưới; các ký tự khác thay bằng _
        String base = localPart.toLowerCase().replaceAll("[^a-z0-9_]", "_");
        if (base.length() > 40) {
            base = base.substring(0, 40);
        }
        String candidate = base;
        int suffix = 1;
        while (userRepository.existsByUsername(candidate)) {
            candidate = base + "_" + suffix++;
            if (suffix > 999) {
                throw new AppException(ErrorCode.TUTOR_REGISTRATION_FAILED);
            }
        }
        return candidate;
    }

    /**
     * Đăng xuất: đưa mã định danh (jti) của token vào bảng token đã vô hiệu hóa, nên token đó bị từ chối dù chưa hết hạn.
     * Token đã hết hạn thì coi như đã đăng xuất (chỉ ghi log, không báo lỗi).
     */
    public void logout(LogoutRequest request) throws ParseException, JOSEException {
        try {
            var signedJWT = verifyToken(request.getToken(), true);
            invalidate(signedJWT);
            revokeChatToken(signedJWT.getJWTClaimsSet().getSubject());
        } catch (AppException exception) {
            log.info("Token already expired");
        }
    }

    /** Đăng xuất thì thu hồi token tạm Rocket.Chat của user (nếu có); lỗi không ảnh hưởng đăng xuất. */
    private void revokeChatToken(String username) {
        try {
            if (rocketChatAccountService != null && username != null) {
                userRepository.findByUsername(username).ifPresent(u -> rocketChatAccountService.evict(u.getId()));
            }
        } catch (RuntimeException e) {
            log.debug("Không thu hồi được token chat: {}", e.getMessage());
        }
    }

    /**
     * Gia hạn phiên: token cũ còn trong thời hạn "có thể làm mới" (tính từ lúc phát hành) thì đổi lấy token mới;
     * token cũ bị vô hiệu hóa ngay để không dùng lại được. Tài khoản đã bị khóa thì không được gia hạn.
     */
    public AuthenticationResponse refreshToken(RefreshRequest request) throws ParseException, JOSEException {
        var signedJWT = verifyToken(request.getToken(), true);

        var username = signedJWT.getJWTClaimsSet().getSubject();

        var user =
                userRepository.findByUsername(username).orElseThrow(() -> new AppException(ErrorCode.UNAUTHENTICATED));

        // Tài khoản đã bị khóa không được gia hạn phiên (Luồng 25)
        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new AppException(ErrorCode.ACCOUNT_INACTIVE);
        }

        invalidate(signedJWT);

        var token = issueToken(user);

        return AuthenticationResponse.builder().token(token).authenticated(true).build();
    }

    /** Ghi jti + thời điểm hết hạn của token vào bảng invalidated_tokens (danh sách đen). */
    private void invalidate(SignedJWT signedJWT) throws ParseException {
        invalidatedTokenRepository.save(InvalidatedToken.builder()
                .id(signedJWT.getJWTClaimsSet().getJWTID())
                .expiryTime(signedJWT.getJWTClaimsSet().getExpirationTime())
                .build());
    }

    /**
     * Tạo JWT ký HS512 bằng khóa bí mật của server. Nội dung: subject = username, jti ngẫu nhiên (để thu hồi được),
     * thời hạn theo cấu hình, scope = "ROLE_<vai trò>" (Spring Security đọc để phân quyền), uid = mã người dùng.
     */
    public String issueToken(User user) {
        JWSHeader header = new JWSHeader(JWSAlgorithm.HS512);

        JWTClaimsSet jwtClaimsSet = new JWTClaimsSet.Builder()
                .subject(user.getUsername())
                .issuer("devteria.com")
                .issueTime(new Date())
                .expirationTime(new Date(
                        Instant.now().plus(VALID_DURATION, ChronoUnit.SECONDS).toEpochMilli()))
                .jwtID(UUID.randomUUID().toString())
                .claim("scope", buildScope(user))
                .claim("uid", user.getId())
                .build();

        Payload payload = new Payload(jwtClaimsSet.toJSONObject());

        JWSObject jwsObject = new JWSObject(header, payload);

        try {
            jwsObject.sign(new MACSigner(SIGNER_KEY.getBytes()));
            return jwsObject.serialize();
        } catch (JOSEException e) {
            log.error("Cannot create token", e);
            throw new RuntimeException(e);
        }
    }

    /**
     * Xác thực token: (1) chữ ký đúng, (2) chưa hết hạn: token thường tính theo exp, token làm mới (isRefresh) tính theo
     * thời điểm phát hành + thời hạn làm mới, (3) jti chưa nằm trong danh sách đen. Sai một điều kiện -> UNAUTHENTICATED.
     */
    private SignedJWT verifyToken(String token, boolean isRefresh) throws JOSEException, ParseException {
        JWSVerifier verifier = new MACVerifier(SIGNER_KEY.getBytes());

        SignedJWT signedJWT = SignedJWT.parse(token);

        Date expiryTime = (isRefresh)
                ? new Date(signedJWT
                        .getJWTClaimsSet()
                        .getIssueTime()
                        .toInstant()
                        .plus(REFRESHABLE_DURATION, ChronoUnit.SECONDS)
                        .toEpochMilli())
                : signedJWT.getJWTClaimsSet().getExpirationTime();

        var verified = signedJWT.verify(verifier);

        if (!(verified && expiryTime.after(new Date()))) throw new AppException(ErrorCode.UNAUTHENTICATED);

        if (invalidatedTokenRepository.existsById(signedJWT.getJWTClaimsSet().getJWTID())) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        return signedJWT;
    }

    private String buildScope(User user) {
        StringJoiner stringJoiner = new StringJoiner(" ");

        if (user.getRole() != null) {
            stringJoiner.add("ROLE_" + user.getRole());
        }

        return stringJoiner.toString();
    }
}
