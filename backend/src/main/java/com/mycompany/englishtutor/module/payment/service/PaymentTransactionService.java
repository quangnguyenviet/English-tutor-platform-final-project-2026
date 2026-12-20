package com.mycompany.englishtutor.module.payment.service;

import java.net.URI;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.payment.api.response.PayosQrResponse;
import com.mycompany.englishtutor.module.payment.api.response.PaymentTransactionResponse;
import com.mycompany.englishtutor.module.payment.config.PayosProperties;
import com.mycompany.englishtutor.module.payment.domain.Payment;
import com.mycompany.englishtutor.module.payment.domain.PaymentTransaction;
import com.mycompany.englishtutor.module.payment.domain.PaymentTransactionEvent;
import com.mycompany.englishtutor.module.payment.domain.enums.PayerType;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentProvider;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentStatus;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentTransactionStatus;
import com.mycompany.englishtutor.module.payment.gateway.PayosGateway;
import com.mycompany.englishtutor.module.payment.repository.PaymentQueryRepository;
import com.mycompany.englishtutor.module.payment.repository.PaymentRepository;
import com.mycompany.englishtutor.module.payment.repository.PaymentTransactionEventRepository;
import com.mycompany.englishtutor.module.payment.repository.PaymentTransactionRepository;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentTransactionService {
    private final PaymentRepository paymentRepository;
    private final PaymentQueryRepository paymentQueryRepository;
    private final PaymentTransactionRepository transactionRepository;
    private final PaymentTransactionEventRepository eventRepository;
    private final PaymentService paymentService;
    private final ParentTuitionService parentTuitionService;
    private final PayosGateway payosGateway;
    private final PayosProperties properties;
    private final ObjectMapper objectMapper;
    private final AuditLogService auditLogService;

    @Transactional
    public PayosQrResponse createQr(Long paymentId, Long tutorId) {
        Payment payment = paymentRepository.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
        assertTutorOwns(payment, tutorId);
        return issueQr(payment, "Phi nhan lop " + paymentId, properties.getReturnUrl(), properties.getCancelUrl());
    }

    /**
     * QR học phí phụ huynh. Người gọi phải tự kiểm tra quyền (đúng phụ huynh hoặc đúng link công khai).
     * {@code returnPath} là đường dẫn trên web quay về sau khi thanh toán hoặc hủy.
     */
    @Transactional
    public PayosQrResponse createParentQr(Long paymentId, String returnPath) {
        Payment payment = paymentRepository.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
        if (payment.getPayerType() != PayerType.PARENT) throw new AppException(ErrorCode.PAYMENT_ACCESS_DENIED);
        return issueQr(payment, "Hoc phi " + paymentId,
                onWeb(properties.getReturnUrl(), returnPath), onWeb(properties.getCancelUrl(), returnPath));
    }

    /** Ghép đường dẫn vào cùng địa chỉ web với URL đã cấu hình cho PayOS. */
    private static String onWeb(String configuredUrl, String path) {
        return configuredUrl == null || configuredUrl.isBlank()
                ? configuredUrl
                : URI.create(configuredUrl).resolve(path).toString();
    }

    private PayosQrResponse issueQr(Payment payment, String description, String returnUrl, String cancelUrl) {
        Long paymentId = payment.getId();
        if (payment.getStatus() == PaymentStatus.PAID) throw new AppException(ErrorCode.PAYMENT_ALREADY_PAID);
        if (payment.getStatus() == PaymentStatus.CANCELLED || payment.getAmount() == null)
            throw new AppException(ErrorCode.PAYMENT_INVALID_STATE);
        PaymentTransaction pending = findPending(payment.getId());
        OffsetDateTime now = OffsetDateTime.now(ZoneOffset.UTC);
        // Nhân viên hỗ trợ tính lại học phí thì mã cũ sai số tiền, phải tạo mã mới.
        if (pending != null && pending.getExpiresAt() != null && pending.getExpiresAt().isAfter(now)
                && pending.getRequestedAmount().compareTo(payment.getAmount()) == 0) {
            return toQrResponse(pending);
        }
        if (pending != null) expirePending(pending);
        if (!properties.isConfigured()) throw new AppException(ErrorCode.PAYOS_NOT_CONFIGURED);

        String orderCode = createPayosOrderCode();
        PayosGateway.CreatePaymentResponse response = payosGateway.createPayment(
                new PayosGateway.CreatePaymentRequest(orderCode, payment.getAmount(),
                        description, returnUrl, cancelUrl));
        return persistQr(paymentId, response);
    }

    private PaymentTransaction findPending(Long paymentId) {
        List<PaymentTransaction> pending = transactionRepository.findPendingByPaymentIdForUpdate(
                paymentId, PageRequest.of(0, 1));
        return pending.isEmpty() ? null : pending.get(0);
    }

    private void expirePending(PaymentTransaction transaction) {
        transaction.setStatus(PaymentTransactionStatus.EXPIRED);
        transactionRepository.saveAndFlush(transaction);
        saveEvent(transaction, PaymentTransactionStatus.PENDING, PaymentTransactionStatus.EXPIRED,
                "STATUS_CHANGED", "expire:" + transaction.getId(), null, null);
    }

    private PayosQrResponse toQrResponse(PaymentTransaction transaction) {
        return PayosQrResponse.builder().transactionId(transaction.getId())
                .providerOrderCode(transaction.getProviderOrderCode())
                .amount(transaction.getRequestedAmount()).expiresAt(transaction.getExpiresAt())
                .checkoutUrl(transaction.getCheckoutUrl()).qrCode(transaction.getQrCode())
                .transferContent(transaction.getTransferDescription())
                .bankBin(transaction.getBankBin()).bankAccountNumber(transaction.getBankAccountNumber())
                .bankAccountName(transaction.getBankAccountName()).build();
    }

    private static String createPayosOrderCode() {
        long timestampSeconds = System.currentTimeMillis() / 1000;
        int suffix = ThreadLocalRandom.current().nextInt(100, 1000);
        return String.valueOf(timestampSeconds) + suffix;
    }

    @Transactional
    protected PayosQrResponse persistQr(Long paymentId, PayosGateway.CreatePaymentResponse response) {
        Payment payment = paymentRepository.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
        if (payment.getStatus() == PaymentStatus.PAID) throw new AppException(ErrorCode.PAYMENT_ALREADY_PAID);
        PaymentTransaction transaction = transactionRepository.saveAndFlush(PaymentTransaction.builder()
                .payment(payment).provider(PaymentProvider.PAYOS).providerOrderCode(response.orderCode())
                .requestedAmount(response.amount()).status(PaymentTransactionStatus.PENDING)
                .expiresAt(response.expiresAt()).checkoutUrl(response.checkoutUrl()).qrCode(response.qrCode())
                .transferDescription(response.description()).bankBin(response.bin())
                .bankAccountNumber(response.accountNumber()).bankAccountName(response.accountName()).build());
        saveEvent(transaction, null, PaymentTransactionStatus.PENDING, "QR_CREATED",
                "qr:" + transaction.getId(), null, null);
        return PayosQrResponse.builder().transactionId(transaction.getId()).providerOrderCode(response.orderCode())
                .amount(response.amount()).expiresAt(response.expiresAt()).checkoutUrl(response.checkoutUrl())
                .qrCode(response.qrCode()).transferContent(response.description())
                .bankBin(response.bin()).bankAccountNumber(response.accountNumber())
                .bankAccountName(response.accountName()).build();
    }

    /**
     * Hỏi PayOS về mã đang chờ, dùng khi webhook không tới được máy chủ (chạy local) hoặc đến chậm.
     * Kết quả đi cùng đường xử lý với webhook nên không ghi nhận trùng.
     */
    @Transactional
    public void syncPending(Long paymentId) {
        PaymentTransaction pending = findPending(paymentId);
        if (pending == null || !properties.isConfigured()) return;
        PayosGateway.PaymentStatusResult result = payosGateway.getPayment(pending.getProviderOrderCode());
        if (!List.of("PAID", "CANCELLED", "EXPIRED").contains(result.status())) return;
        handleWebhook(new PayosGateway.WebhookNotification(pending.getProviderOrderCode(), null, result.status(),
                result.amountPaid(), null, result.rawPayload()));
    }

    /** Dùng khi webhook không tới được, như syncPending nhưng cho khoản phí nhận lớp của gia sư. */
    @Transactional
    public void syncPendingForTutor(Long paymentId, Long tutorId) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
        assertTutorOwns(payment, tutorId);
        syncPending(paymentId);
    }

    @Transactional
    public void handleWebhook(PayosGateway.WebhookNotification notification) {
        PaymentTransaction transaction = transactionRepository
                .findByProviderAndProviderOrderCode(PaymentProvider.PAYOS, notification.orderCode())
                .orElse(null);
        if (transaction == null) {
            transaction = transactionRepository.save(PaymentTransaction.builder()
                    .provider(PaymentProvider.PAYOS).providerOrderCode(notification.orderCode())
                    .requestedAmount(notification.amount()).receivedAmount(notification.amount())
                    .status(PaymentTransactionStatus.ORPHAN).rawPayload(notification.rawPayload()).build());
            saveEvent(transaction, null, PaymentTransactionStatus.ORPHAN, "ANOMALY_DETECTED",
                    "webhook:" + notification.orderCode(), notification.eventId(), notification.rawPayload());
            return;
        }
        PaymentTransaction locked = transactionRepository.findByIdForUpdate(transaction.getId()).orElseThrow();
        String key = "webhook:" + notification.orderCode() + ":" + notification.status();
        if (eventRepository.existsByIdempotencyKey(key)) return;
        if (locked.getStatus() != PaymentTransactionStatus.PENDING) {
            saveEvent(locked, locked.getStatus(), locked.getStatus(), "WEBHOOK_RECEIVED", key,
                    notification.eventId(), notification.rawPayload());
            return;
        }
        locked.setReceivedAmount(notification.amount());
        locked.setNotifiedAt(OffsetDateTime.now(ZoneOffset.UTC));
        locked.setRawPayload(notification.rawPayload());
        PaymentTransactionStatus next = mapStatus(notification.status());
        Payment payment = locked.getPayment();
        if (next == PaymentTransactionStatus.PAID) {
            if (payment == null || payment.getAmount() == null || payment.getStatus() == PaymentStatus.CANCELLED
                    || notification.amount().compareTo(payment.getAmount()) < 0) {
                locked.setStatus(PaymentTransactionStatus.ANOMALY);
                locked.setAnomalyNote("Số tiền webhook không đủ, không có khoản phí liên kết hoặc khoản phí đã hủy");
                transactionRepository.saveAndFlush(locked);
                saveEvent(locked, PaymentTransactionStatus.PENDING, PaymentTransactionStatus.ANOMALY,
                        "ANOMALY_DETECTED", key, notification.eventId(), notification.rawPayload());
                return;
            }
            paymentService.markPaid(payment.getId(), locked.getId(), notification.amount());
            if (payment.getPayerType() == PayerType.PARENT) {
                // Phụ huynh đóng đủ thì lớp dạy thử chuyển sang chính thức.
                parentTuitionService.openClassAfterPaid(payment.getId());
                paymentQueryRepository.notifyRole("SUPPORT_STAFF", "Phụ huynh đã đóng học phí",
                        "Học phí tháng đầu đã được thanh toán, lớp đã chuyển sang chính thức.", payment.getId());
            }
            locked.setPaidAt(OffsetDateTime.now(ZoneOffset.UTC));
        }
        locked.setStatus(next);
        transactionRepository.saveAndFlush(locked);
        saveEvent(locked, PaymentTransactionStatus.PENDING, next, "STATUS_CHANGED", key,
                notification.eventId(), notification.rawPayload());
    }

    @Transactional(readOnly = true)
    public PageResponse<PaymentTransactionResponse> findForPayment(Long paymentId, Long tutorId, int page, int size) {
        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
        assertTutorOwns(payment, tutorId);
        Page<PaymentTransaction> result = transactionRepository.findByPaymentId(paymentId,
                PageRequest.of(Math.max(0, page), clampSize(size)));
        return PageResponse.from(result, PaymentTransactionResponse::from);
    }

    private PaymentTransactionStatus mapStatus(String code) {
        return switch (code) {
            case "00", "PAID", "SUCCESS" -> PaymentTransactionStatus.PAID;
            case "CANCELLED", "CANCELED" -> PaymentTransactionStatus.CANCELLED;
            case "EXPIRED" -> PaymentTransactionStatus.EXPIRED;
            case "FAILED", "ERROR" -> PaymentTransactionStatus.FAILED;
            default -> throw new AppException(ErrorCode.INVALID_WEBHOOK);
        };
    }

    private void assertTutorOwns(Payment payment, Long tutorId) {
        if (tutorId == null) throw new AppException(ErrorCode.PAYMENT_ACCESS_DENIED);
        Long classTutor = paymentQueryRepository.findClassFeeInfo(payment.getClassId())
                .map(PaymentQueryRepository.ClassFeeInfo::tutorId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_CLASS_NOT_FOUND));
        if (payment.getPayerType() != PayerType.TUTOR || !classTutor.equals(tutorId))
            throw new AppException(ErrorCode.PAYMENT_ACCESS_DENIED);
    }

    private void saveEvent(PaymentTransaction transaction, PaymentTransactionStatus previous, PaymentTransactionStatus next,
            String type, String key, String providerEventId, String payload) {
        eventRepository.save(PaymentTransactionEvent.builder().transaction(transaction)
                .previousStatus(previous)
                .newStatus(next).eventType(type).idempotencyKey(key).providerEventId(providerEventId)
                .normalizedPayload(payload == null ? null : safePayload(payload)).build());
    }

    private String safePayload(String payload) {
        try { return objectMapper.writeValueAsString(objectMapper.readTree(payload)); }
        catch (JsonProcessingException | RuntimeException e) { return "{}"; }
    }

    private static int clampSize(int size) { return Math.max(1, Math.min(size, 100)); }
}
