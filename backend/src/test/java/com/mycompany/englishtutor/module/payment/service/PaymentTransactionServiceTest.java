package com.mycompany.englishtutor.module.payment.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

import org.mockito.ArgumentCaptor;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.payment.api.response.PayosQrResponse;
import com.mycompany.englishtutor.module.payment.config.PayosProperties;
import com.mycompany.englishtutor.module.payment.domain.Payment;
import com.mycompany.englishtutor.module.payment.domain.enums.PayerType;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentStatus;
import com.mycompany.englishtutor.module.payment.gateway.PayosGateway;
import com.mycompany.englishtutor.module.payment.repository.PaymentQueryRepository;
import com.mycompany.englishtutor.module.payment.repository.PaymentRepository;
import com.mycompany.englishtutor.module.payment.repository.PaymentTransactionEventRepository;
import com.mycompany.englishtutor.module.payment.repository.PaymentTransactionRepository;
import com.mycompany.englishtutor.shared.exception.AppException;

@ExtendWith(MockitoExtension.class)
class PaymentTransactionServiceTest {
    @Mock PaymentRepository paymentRepository;
    @Mock PaymentQueryRepository queryRepository;
    @Mock PaymentTransactionRepository transactionRepository;
    @Mock PaymentTransactionEventRepository eventRepository;
    @Mock PaymentService paymentService;
    @Mock ParentTuitionService parentTuitionService;
    @Mock PayosGateway gateway;
    @Mock AuditLogService auditLogService;

    PaymentTransactionService service;
    PayosProperties properties;
    Payment payment;

    @BeforeEach
    void setUp() {
        properties = new PayosProperties();
        properties.setEnabled(true);
        properties.setClientId("client");
        properties.setApiKey("api");
        properties.setChecksumKey("checksum");
        properties.setReturnUrl("http://return");
        properties.setCancelUrl("http://cancel");
        service = new PaymentTransactionService(paymentRepository, queryRepository, transactionRepository,
                eventRepository, paymentService, parentTuitionService, gateway, properties, new ObjectMapper(), auditLogService);
        payment = Payment.builder().id(1L).classId(2L).payerType(PayerType.TUTOR)
                .amount(BigDecimal.valueOf(100)).status(PaymentStatus.UNPAID).build();
        lenient().when(paymentRepository.findByIdForUpdate(1L)).thenReturn(Optional.of(payment));
        lenient().when(queryRepository.findClassFeeInfo(2L)).thenReturn(Optional.of(
                new PaymentQueryRepository.ClassFeeInfo(2L, 9L, BigDecimal.TEN, 1)));
    }

    @Test
    void reusesUnexpiredPendingQrWithoutCallingPayos() {
        var existing = com.mycompany.englishtutor.module.payment.domain.PaymentTransaction.builder()
                .id(7L).payment(payment).providerOrderCode("old").requestedAmount(payment.getAmount())
                .status(com.mycompany.englishtutor.module.payment.domain.enums.PaymentTransactionStatus.PENDING)
                .expiresAt(OffsetDateTime.now(ZoneOffset.UTC).plusMinutes(5))
                .checkoutUrl("https://pay/old").qrCode("old-qr").build();
        when(transactionRepository.findPendingByPaymentIdForUpdate(any(), any())).thenReturn(List.of(existing));

        PayosQrResponse response = service.createQr(1L, 9L);

        assertThat(response.getTransactionId()).isEqualTo(7L);
        assertThat(response.getProviderOrderCode()).isEqualTo("old");
        verify(gateway, org.mockito.Mockito.never()).createPayment(any());
    }

    @Test
    void expiresPendingQrBeforeCreatingReplacement() {
        var existing = com.mycompany.englishtutor.module.payment.domain.PaymentTransaction.builder()
                .id(7L).payment(payment).providerOrderCode("old").requestedAmount(payment.getAmount())
                .status(com.mycompany.englishtutor.module.payment.domain.enums.PaymentTransactionStatus.PENDING)
                .expiresAt(OffsetDateTime.now(ZoneOffset.UTC).minusMinutes(1)).build();
        when(transactionRepository.findPendingByPaymentIdForUpdate(any(), any())).thenReturn(List.of(existing));
        when(gateway.createPayment(any())).thenReturn(new PayosGateway.CreatePaymentResponse(
                "123", BigDecimal.valueOf(100), "https://pay", "qr", OffsetDateTime.now(ZoneOffset.UTC).plusMinutes(15),
                "Phi nhan lop 1", "970436", "VQ123456", "NGUYEN VAN A"));
        when(transactionRepository.saveAndFlush(any())).thenAnswer(inv -> {
            var transaction = inv.getArgument(0, com.mycompany.englishtutor.module.payment.domain.PaymentTransaction.class);
            if (transaction.getId() == null) transaction.setId(5L);
            return transaction;
        });

        service.createQr(1L, 9L);

        assertThat(existing.getStatus()).isEqualTo(com.mycompany.englishtutor.module.payment.domain.enums.PaymentTransactionStatus.EXPIRED);
        verify(gateway).createPayment(any());
    }

    @Test
    void createsQrWithoutChangingPaymentStatus() {
        when(gateway.createPayment(any())).thenReturn(new PayosGateway.CreatePaymentResponse(
                "123", BigDecimal.valueOf(100), "https://pay", "qr", null,
                "Phi nhan lop 1", "970436", "VQ123456", "NGUYEN VAN A"));
        when(transactionRepository.saveAndFlush(any())).thenAnswer(inv -> {
            var transaction = inv.getArgument(0, com.mycompany.englishtutor.module.payment.domain.PaymentTransaction.class);
            transaction.setId(5L);
            return transaction;
        });
        PayosQrResponse response = service.createQr(1L, 9L);
        ArgumentCaptor<PayosGateway.CreatePaymentRequest> requestCaptor = ArgumentCaptor.forClass(
                PayosGateway.CreatePaymentRequest.class);
        verify(gateway).createPayment(requestCaptor.capture());
        assertThat(requestCaptor.getValue().orderCode()).matches(Pattern.compile("\\d{10,15}"));
        assertThat(response.getProviderOrderCode()).isEqualTo("123");
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.UNPAID);
        verify(eventRepository).save(any());
    }

    @Test
    void tutorCannotCreateQrForParentTuition() {
        payment.setPayerType(PayerType.PARENT);

        assertThatThrownBy(() -> service.createQr(1L, 9L)).isInstanceOf(AppException.class);
        verify(gateway, org.mockito.Mockito.never()).createPayment(any());
    }

    @Test
    void parentQrIsRejectedBeforeAmountIsRequested() {
        payment.setPayerType(PayerType.PARENT);
        payment.setAmount(null);

        assertThatThrownBy(() -> service.createParentQr(1L, "/pay/abc")).isInstanceOf(AppException.class);
        verify(gateway, org.mockito.Mockito.never()).createPayment(any());
    }

    @Test
    void syncCancelledQrReleasesPaymentForNewQr() {
        var existing = com.mycompany.englishtutor.module.payment.domain.PaymentTransaction.builder()
                .id(7L).payment(payment).providerOrderCode("123").requestedAmount(payment.getAmount())
                .status(com.mycompany.englishtutor.module.payment.domain.enums.PaymentTransactionStatus.PENDING).build();
        when(transactionRepository.findPendingByPaymentIdForUpdate(any(), any())).thenReturn(List.of(existing));
        when(transactionRepository.findByProviderAndProviderOrderCode(any(), any())).thenReturn(Optional.of(existing));
        when(transactionRepository.findByIdForUpdate(7L)).thenReturn(Optional.of(existing));
        when(gateway.getPayment("123")).thenReturn(
                new PayosGateway.PaymentStatusResult("CANCELLED", BigDecimal.ZERO, "{}"));

        service.syncPending(1L);

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.UNPAID);
    }
}
