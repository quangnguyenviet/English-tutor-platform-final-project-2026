package com.mycompany.englishtutor.module.payment.service;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.payment.api.response.PaymentTransactionEventResponse;
import com.mycompany.englishtutor.module.payment.api.response.PaymentTransactionResponse;
import com.mycompany.englishtutor.module.payment.domain.Payment;
import com.mycompany.englishtutor.module.payment.domain.PaymentTransaction;
import com.mycompany.englishtutor.module.payment.domain.PaymentTransactionEvent;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentStatus;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentTransactionStatus;
import com.mycompany.englishtutor.module.payment.repository.PaymentRepository;
import com.mycompany.englishtutor.module.payment.repository.PaymentTransactionEventRepository;
import com.mycompany.englishtutor.module.payment.repository.PaymentTransactionRepository;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PaymentTransactionAdminService {
    private final PaymentTransactionRepository transactionRepository;
    private final PaymentTransactionEventRepository eventRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentService paymentService;
    private final ParentTuitionService parentTuitionService;
    private final AuditLogService auditLogService;

    public record Actor(Long id, String role) {
        boolean canManage() {
            return "ADMIN".equals(role) || "ACCOUNTANT".equals(role);
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<PaymentTransactionResponse> anomalies(Actor actor, int page, int size) {
        requirePermission(actor);
        Page<PaymentTransaction> result = transactionRepository.findByStatusIn(
                List.of(PaymentTransactionStatus.ORPHAN, PaymentTransactionStatus.ANOMALY),
                PageRequest.of(Math.max(0, page), clampSize(size)));
        return PageResponse.from(result, PaymentTransactionResponse::from);
    }

    @Transactional
    public PaymentTransactionResponse linkTransaction(Actor actor, Long transactionId, Long paymentId) {
        requirePermission(actor);
        PaymentTransaction transaction = transactionRepository.findByIdForUpdate(transactionId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND, "Giao dịch thanh toán không tồn tại"));
        if (!List.of(PaymentTransactionStatus.ORPHAN, PaymentTransactionStatus.ANOMALY).contains(transaction.getStatus()))
            throw new AppException(ErrorCode.TRANSACTION_NOT_LINKABLE);
        if (transaction.getPayment() != null && !transaction.getPayment().getId().equals(paymentId)
                && transaction.getStatus() == PaymentTransactionStatus.ORPHAN) {
            // Giao dịch mồ côi (ORPHAN) bắt buộc gắn vào khoản phí mà nó không liên kết.
        }
        Payment payment = paymentRepository.findByIdForUpdate(paymentId)
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));
        if (payment.getStatus() == PaymentStatus.PAID)
            throw new AppException(ErrorCode.PAYMENT_ALREADY_PAID);
        if (transaction.getReceivedAmount() == null
                || transaction.getReceivedAmount().compareTo(payment.getAmount()) < 0)
            throw new AppException(ErrorCode.WEBHOOK_AMOUNT_MISMATCH);
        paymentService.markPaid(payment.getId(), transaction.getId(), transaction.getReceivedAmount());
        if (payment.getPayerType() == com.mycompany.englishtutor.module.payment.domain.enums.PayerType.PARENT)
            parentTuitionService.openClassAfterPaid(payment.getId());
        PaymentTransactionStatus previousStatus = transaction.getStatus();
        transaction.setLinkedBy(actor.id());
        transaction.setLinkedAt(java.time.OffsetDateTime.now());
        transaction.setStatus(PaymentTransactionStatus.PAID);
        transactionRepository.saveAndFlush(transaction);
        eventRepository.save(PaymentTransactionEvent.builder()
                .transaction(transaction).previousStatus(previousStatus)
                .newStatus(PaymentTransactionStatus.PAID).eventType("MANUAL_LINKED")
                .idempotencyKey("manual-link:" + transaction.getId() + ":" + payment.getId())
                .normalizedPayload("{\"paymentId\":" + payment.getId() + "}")
                .actorId(actor.id()).build());
        auditLogService.log(actor.id(), "MANUAL_LINK_PAYMENT_TRANSACTION", "PAYMENT_TRANSACTION",
                transaction.getId(),
                Map.of("transactionId", transaction.getId(), "paymentId", payment.getId(),
                        "amount", transaction.getReceivedAmount(), "actor", actor.id()), null);
        return PaymentTransactionResponse.from(transaction);
    }

    @Transactional(readOnly = true)
    public List<PaymentTransactionEventResponse> transactionTimeline(Long transactionId) {
        return eventRepository.findByTransactionIdOrderByCreatedAtDesc(transactionId).stream()
                .map(PaymentTransactionEventResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public Map<String, Long> statusCounts(Actor actor) {
        requirePermission(actor);
        return Map.of(
                "ORPHAN", transactionRepository.countByStatus(PaymentTransactionStatus.ORPHAN),
                "ANOMALY", transactionRepository.countByStatus(PaymentTransactionStatus.ANOMALY),
                "PAID", transactionRepository.countByStatus(PaymentTransactionStatus.PAID));
    }

    private void requirePermission(Actor actor) {
        if (actor == null || !actor.canManage()) throw new AppException(ErrorCode.INSUFFICIENT_PERMISSION);
    }

    private static int clampSize(int size) { return Math.max(1, Math.min(size, 100)); }
}
