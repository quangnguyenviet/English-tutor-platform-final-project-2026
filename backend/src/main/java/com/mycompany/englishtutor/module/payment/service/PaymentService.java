package com.mycompany.englishtutor.module.payment.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.time.YearMonth;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.payment.api.response.PaymentResponse;
import com.mycompany.englishtutor.module.payment.api.response.PaymentTransferResponse;
import com.mycompany.englishtutor.module.payment.config.PaymentProperties;
import com.mycompany.englishtutor.module.payment.domain.Payment;
import com.mycompany.englishtutor.module.payment.domain.enums.PayerType;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentMethod;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentStatus;
import com.mycompany.englishtutor.module.payment.repository.PaymentQueryRepository;
import com.mycompany.englishtutor.module.payment.repository.PaymentQueryRepository.ClassFeeInfo;
import com.mycompany.englishtutor.module.payment.repository.PaymentRepository;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.domain.UserRole;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Nghiệp vụ khoản phí PayOS; không còn luồng minh chứng thủ công. */
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class PaymentService {
    PaymentRepository paymentRepository;
    PaymentQueryRepository paymentQueryRepository;
    UserRepository userRepository;
    AuditLogService auditLogService;
    PaymentProperties properties;

    private record Actor(Long id, String role) {
        boolean isTutor() { return UserRole.TUTOR.name().equals(role); }
    }

    @Transactional
    public PaymentResponse createForClass(Long classId) {
        Optional<Payment> existing = paymentRepository.findFirstByClassIdAndPayerType(classId, PayerType.TUTOR);
        if (existing.isPresent()) return getDetail(existing.get().getId(), null);
        ClassFeeInfo info = paymentQueryRepository.findClassFeeInfo(classId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_CLASS_NOT_FOUND));
        if (info.pricePerSession() == null || info.slotsPerWeek() <= 0)
            throw new AppException(ErrorCode.PAYMENT_CLASS_INCOMPLETE);
        BigDecimal fee = Optional.ofNullable(paymentQueryRepository.findRequestFeePercentageForClass(classId))
                .orElse(properties.getDefaultFeePercentage());
        Payment payment = paymentRepository.saveAndFlush(Payment.builder().classId(classId).payerType(PayerType.TUTOR)
                .feePercentage(fee).amount(FeeCalculator.calculate(fee, info.slotsPerWeek(), info.pricePerSession()))
                .status(PaymentStatus.UNPAID).build());
        auditIfActor("CREATE_PAYMENT", payment.getId(), Map.of("classId", classId, "amount", payment.getAmount()));
        return getDetail(payment.getId(), null);
    }

    @Transactional
    public PaymentResponse createDraftForClass(Long classId, BigDecimal feePercentage, BigDecimal pricePerSession) {
        if (!paymentQueryRepository.isOnlineClass(classId))
            return createForClassWithFeeInfo(classId, feePercentage, 1, pricePerSession);
        // Lớp Online: phụ huynh đóng tháng đầu cho trung tâm; gia sư không đóng phí riêng.
        // Chưa có số tiền cho tới khi nhân viên hỗ trợ yêu cầu đóng (sau dạy thử).
        Payment payment = paymentRepository.saveAndFlush(Payment.builder().classId(classId).payerType(PayerType.PARENT)
                .feePercentage(feePercentage == null ? properties.getDefaultFeePercentage() : feePercentage)
                .status(PaymentStatus.UNPAID).build());
        return getDetail(payment.getId(), null);
    }

    @Transactional
    public PaymentResponse createForClassWithFeeInfo(Long classId, BigDecimal feePercentage, int sessionsPerWeek,
            BigDecimal pricePerSession) {
        if (pricePerSession == null || sessionsPerWeek <= 0)
            throw new AppException(ErrorCode.CLASS_FEE_INCOMPLETE);
        Optional<Payment> existing = paymentRepository.findFirstByClassIdAndPayerType(classId, PayerType.TUTOR);
        BigDecimal fee = feePercentage == null ? properties.getDefaultFeePercentage() : feePercentage;
        Payment payment = existing.orElseGet(() -> Payment.builder().classId(classId).payerType(PayerType.TUTOR)
                .build());
        if (payment.getStatus() == PaymentStatus.PAID)
            return getDetail(payment.getId(), null);
        payment.setFeePercentage(fee);
        payment.setAmount(FeeCalculator.calculate(fee, sessionsPerWeek, pricePerSession));
        payment.setStatus(PaymentStatus.UNPAID);
        return getDetail(paymentRepository.saveAndFlush(payment).getId(), null);
    }

    @Transactional
    public void createTutorPayout(Long classId) {
        paymentQueryRepository.createTutorPayout(classId);
    }

    @Transactional
    public void cancelDraftPayment(Long classId) {
        for (PayerType payerType : PayerType.values()) {
            paymentRepository.findFirstByClassIdAndPayerType(classId, payerType).ifPresent(payment -> {
                if (payment.getStatus() != PaymentStatus.PAID) {
                    payment.setStatus(PaymentStatus.CANCELLED);
                    payment.setPublicToken(null);
                    paymentRepository.saveAndFlush(payment);
                }
            });
        }
    }

    /**
     * Tab "Chưa thanh toán" của gia sư gộp mọi trạng thái chưa có tiền vào ví —
     * khớp {@code canPay} phía frontend.
     */
    private static final List<PaymentStatus> UNPAID_TAB_STATUSES = List.of(
            PaymentStatus.UNPAID, PaymentStatus.FAILED,
            PaymentStatus.CANCELLED, PaymentStatus.EXPIRED);

    @Transactional(readOnly = true)
    public PageResponse<PaymentResponse> getMyPayments(PaymentStatus status, int page, int size) {
        Actor actor = currentActor();
        List<PaymentStatus> statuses = status == null ? null
                : status == PaymentStatus.UNPAID ? UNPAID_TAB_STATUSES
                : List.of(status);
        PageResponse<PaymentResponse> result =
                paymentQueryRepository.search(null, statuses, null, actor.id(), PayerType.TUTOR,
                        false, clampPage(page), clampSize(size));
        result.getItems().forEach(PaymentService::hideLockedContact);
        return result;
    }

    @Transactional(readOnly = true)
    public PageResponse<PaymentResponse> search(String keyword, PaymentStatus status, YearMonth month, Long tutorId,
            PayerType payerType, boolean overdue, LocalDate paidFrom, LocalDate paidTo, boolean byPayer, int page, int size) {
        return paymentQueryRepository.search(keyword, status == null ? null : List.of(status), month, tutorId,
                payerType, overdue, paidFrom, paidTo, byPayer, clampPage(page), clampSize(size));
    }

    @Transactional(readOnly = true)
    public List<PaymentTransferResponse> transfers(List<Long> paymentIds) {
        return paymentQueryRepository.findTransfers(paymentIds);
    }

    @Transactional(readOnly = true)
    public BigDecimal total(String keyword, PaymentStatus status, LocalDate paidFrom, LocalDate paidTo) {
        return paymentQueryRepository.sumAmount(keyword, status, paidFrom, paidTo);
    }

    /** Nhân viên hỗ trợ nhắc người thanh toán đóng khoản phí còn nợ qua thông báo trong ứng dụng. */
    @Transactional
    public void remind(Long paymentId) {
        PaymentResponse payment = paymentQueryRepository.findDetail(paymentId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
        if (payment.getStatus() != PaymentStatus.UNPAID) throw new AppException(ErrorCode.PAYMENT_INVALID_STATE);

        boolean parentPays = payment.getPayerType() == PayerType.PARENT;
        Long recipientId = parentPays
                ? paymentQueryRepository.findParentUserId(paymentId)
                        .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_PARENT_NO_ACCOUNT))
                : payment.getTutorId();

        String title = parentPays ? "Nhắc đóng học phí tháng đầu" : "Nhắc thanh toán phí nhận lớp";
        String due = payment.getDueDate() == null ? ""
                : " trước ngày " + payment.getDueDate().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        String content = "Lớp \"" + payment.getClassName() + "\" còn khoản " + formatVnd(payment.getAmount())
                + " chưa thanh toán. Vui lòng thanh toán" + due + ".";
        paymentQueryRepository.notifyUser(recipientId, title, content, paymentId);
        auditIfActor("PAYMENT_REMIND", paymentId, Map.of("recipientId", recipientId));
    }

    private static String formatVnd(BigDecimal amount) {
        if (amount == null) return "—";
        return String.format("%,d", amount.setScale(0, RoundingMode.HALF_UP).longValue()).replace(',', '.') + " ₫";
    }

    private static void hideLockedContact(PaymentResponse response) {
        if (response.isContactLocked()) response.setParentPhone(null);
    }

    @Transactional(readOnly = true)
    public PaymentResponse getDetail(Long paymentId) { return getDetail(paymentId, currentActor()); }

    @Transactional
    public PaymentResponse updateFeePercentage(Long paymentId, BigDecimal feePercentage) {
        if (feePercentage == null || feePercentage.compareTo(properties.getMinFeePercentage()) < 0
                || feePercentage.compareTo(properties.getMaxFeePercentage()) > 0)
            throw new AppException(ErrorCode.FEE_PERCENTAGE_OUT_OF_RANGE);
        Payment payment = getPaymentForUpdate(paymentId);
        if (payment.getStatus() == PaymentStatus.PAID)
            throw new AppException(ErrorCode.PAYMENT_INVALID_STATE);
        // Học phí phụ huynh đóng không đổi theo tỷ lệ; tỷ lệ chỉ quyết định phần trung tâm giữ lại.
        if (payment.getPayerType() == PayerType.PARENT) {
            payment.setFeePercentage(feePercentage);
            return getDetail(paymentRepository.saveAndFlush(payment).getId(), currentActor());
        }
        ClassFeeInfo info = paymentQueryRepository.findClassFeeInfo(payment.getClassId())
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_CLASS_NOT_FOUND));
        payment.setFeePercentage(feePercentage);
        payment.setAmount(FeeCalculator.calculate(feePercentage, info.slotsPerWeek(), info.pricePerSession()));
        payment.setStatus(PaymentStatus.UNPAID);
        return getDetail(paymentRepository.saveAndFlush(payment).getId(), currentActor());
    }

    /** Chỉ dùng bởi webhook/service PayOS sau khi đã kiểm tra đủ điều kiện. */
    @Transactional
    public Payment markPaid(Long paymentId, Long transactionId, BigDecimal receivedAmount) {
        Payment payment = getPaymentForUpdate(paymentId);
        if (payment.getStatus() == PaymentStatus.PAID) return payment;
        if (payment.getAmount() == null || receivedAmount == null || receivedAmount.compareTo(payment.getAmount()) < 0)
            throw new AppException(ErrorCode.PAYMENT_INVALID_STATE);
        payment.setPaymentMethod(PaymentMethod.PAYOS_QR);
        payment.setPaidAt(OffsetDateTime.now());
        payment.setPaidTransactionId(transactionId);
        payment.setStatus(PaymentStatus.PAID);
        return paymentRepository.saveAndFlush(payment);
    }

    private PaymentResponse getDetail(Long id, Actor actor) {
        PaymentResponse response = paymentQueryRepository.findDetail(id)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
        if (actor != null && actor.isTutor()
                && (!actor.id().equals(response.getTutorId()) || response.getPayerType() == PayerType.PARENT))
            throw new AppException(ErrorCode.PAYMENT_ACCESS_DENIED);
        if (actor != null && actor.isTutor()) hideLockedContact(response);
        return response;
    }

    private Payment getPaymentForUpdate(Long id) {
        return paymentRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
    }

    private Actor currentActor() {
        Actor actor = currentActorOrNull();
        if (actor == null) throw new AppException(ErrorCode.UNAUTHENTICATED);
        return actor;
    }

    private Actor currentActorOrNull() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) return null;
        return userRepository.findByUsername(auth.getName())
                .map((User user) -> new Actor(user.getId(), user.getRole())).orElse(null);
    }

    private void auditIfActor(String action, Long id, Object details) {
        Actor actor = currentActorOrNull();
        if (actor != null) auditLogService.log(actor.id(), action, "PAYMENT", id, details, null);
    }

    private static int clampPage(int page) { return Math.max(0, page); }
    private static int clampSize(int size) { return Math.max(1, Math.min(size, 100)); }
}
