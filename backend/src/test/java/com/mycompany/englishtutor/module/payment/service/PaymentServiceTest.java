package com.mycompany.englishtutor.module.payment.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.payment.api.response.PaymentResponse;
import com.mycompany.englishtutor.module.payment.config.PaymentProperties;
import com.mycompany.englishtutor.module.payment.domain.Payment;
import com.mycompany.englishtutor.module.payment.domain.enums.PayerType;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentMethod;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentStatus;
import com.mycompany.englishtutor.module.payment.repository.PaymentQueryRepository;
import com.mycompany.englishtutor.module.payment.repository.PaymentQueryRepository.ClassFeeInfo;
import com.mycompany.englishtutor.module.payment.repository.PaymentRepository;
import com.mycompany.englishtutor.module.user.domain.User;
import com.mycompany.englishtutor.module.user.repository.UserRepository;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {
    private static final Long PAYMENT_ID = 7L;
    private static final Long CLASS_ID = 3L;
    private static final Long TUTOR_ID = 10L;
    private static final Long ACCOUNTANT_ID = 30L;

    @Mock PaymentRepository paymentRepository;
    @Mock PaymentQueryRepository queryRepository;
    @Mock UserRepository userRepository;
    @Mock AuditLogService auditLogService;

    PaymentProperties properties = new PaymentProperties();
    PaymentService service;
    Payment payment;

    @BeforeEach
    void setUp() {
        service = new PaymentService(paymentRepository, queryRepository, userRepository, auditLogService, properties);

        payment = Payment.builder()
                .id(PAYMENT_ID)
                .classId(CLASS_ID)
                .payerType(PayerType.TUTOR)
                .feePercentage(BigDecimal.valueOf(40))
                .amount(BigDecimal.valueOf(640_000))
                .status(PaymentStatus.UNPAID)
                .build();

        lenient().when(paymentRepository.findById(PAYMENT_ID)).thenReturn(Optional.of(payment));
        lenient().when(paymentRepository.findByIdForUpdate(PAYMENT_ID)).thenReturn(Optional.of(payment));
        lenient().when(paymentRepository.saveAndFlush(any(Payment.class))).thenAnswer(inv -> inv.getArgument(0));
        lenient()
                .when(queryRepository.findClassFeeInfo(CLASS_ID))
                .thenReturn(Optional.of(new ClassFeeInfo(CLASS_ID, TUTOR_ID, BigDecimal.valueOf(200_000), 2)));
        lenient().when(queryRepository.findDetail(PAYMENT_ID)).thenAnswer(inv -> Optional.of(PaymentResponse.builder()
                .id(PAYMENT_ID)
                .tutorId(TUTOR_ID)
                .status(payment.getStatus())
                .amount(payment.getAmount())
                .build()));

        user("tutor", TUTOR_ID, "TUTOR");
        user("ketoan", ACCOUNTANT_ID, "ACCOUNTANT");
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    private void user(String username, Long id, String role) {
        lenient()
                .when(userRepository.findByUsername(username))
                .thenReturn(Optional.of(User.builder().id(id).username(username).role(role).build()));
    }

    private void loginAs(String username) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(username, null));
    }

    private void assertError(ErrorCode expected, Runnable action) {
        AppException ex = assertThrows(AppException.class, action::run);
        assertEquals(expected, ex.getErrorCode());
    }

    @Test
    void createForClass_createsUnpaidPayment() {
        when(paymentRepository.findFirstByClassIdAndPayerType(CLASS_ID, PayerType.TUTOR)).thenReturn(Optional.empty());
        when(paymentRepository.saveAndFlush(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(PAYMENT_ID);
            return p;
        });
        loginAs("tutor");

        service.createForClass(CLASS_ID);

        ArgumentCaptor<Payment> captor = ArgumentCaptor.forClass(Payment.class);
        verify(paymentRepository).saveAndFlush(captor.capture());
        Payment saved = captor.getValue();
        assertThat(saved.getStatus()).isEqualTo(PaymentStatus.UNPAID);
        assertThat(saved.getPayerType()).isEqualTo(PayerType.TUTOR);
        assertThat(saved.getAmount()).isEqualByComparingTo("560000");
    }

    @Test
    void createForClass_isIdempotent() {
        when(paymentRepository.findFirstByClassIdAndPayerType(CLASS_ID, PayerType.TUTOR))
                .thenReturn(Optional.of(payment));

        service.createForClass(CLASS_ID);

        verify(paymentRepository, never()).saveAndFlush(any(Payment.class));
    }

    @Test
    void createForClassWithFeeInfo_setsUnpaidAndAmount() {
        when(paymentRepository.findFirstByClassIdAndPayerType(CLASS_ID, PayerType.TUTOR))
                .thenReturn(Optional.empty());
        when(paymentRepository.saveAndFlush(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(PAYMENT_ID);
            return p;
        });
        loginAs("tutor");

        service.createForClassWithFeeInfo(CLASS_ID, BigDecimal.valueOf(40), 2, BigDecimal.valueOf(300_000));

        ArgumentCaptor<Payment> captor = ArgumentCaptor.forClass(Payment.class);
        verify(paymentRepository).saveAndFlush(captor.capture());
        assertThat(captor.getValue().getStatus()).isEqualTo(PaymentStatus.UNPAID);
        assertThat(captor.getValue().getAmount()).isEqualByComparingTo("960000");
    }

    @Test
    void createForClassWithFeeInfo_paidKeepsExisting() {
        payment.setStatus(PaymentStatus.PAID);
        when(paymentRepository.findFirstByClassIdAndPayerType(CLASS_ID, PayerType.TUTOR))
                .thenReturn(Optional.of(payment));

        service.createForClassWithFeeInfo(CLASS_ID, BigDecimal.valueOf(40), 2, BigDecimal.valueOf(300_000));

        verify(paymentRepository, never()).saveAndFlush(any(Payment.class));
    }

    @Test
    void cancelDraftPayment_cancelsUnpaid() {
        payment.setStatus(PaymentStatus.UNPAID);
        when(paymentRepository.findFirstByClassIdAndPayerType(CLASS_ID, PayerType.TUTOR))
                .thenReturn(Optional.of(payment));
        loginAs("tutor");

        when(paymentRepository.findFirstByClassIdAndPayerType(CLASS_ID, PayerType.PARENT))
                .thenReturn(Optional.empty());
        service.cancelDraftPayment(CLASS_ID);

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.CANCELLED);
    }

    @Test
    void cancelDraftPayment_paidKeeps() {
        payment.setStatus(PaymentStatus.PAID);
        when(paymentRepository.findFirstByClassIdAndPayerType(CLASS_ID, PayerType.TUTOR))
                .thenReturn(Optional.of(payment));

        when(paymentRepository.findFirstByClassIdAndPayerType(CLASS_ID, PayerType.PARENT))
                .thenReturn(Optional.empty());
        service.cancelDraftPayment(CLASS_ID);

        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.PAID);
        verify(paymentRepository, never()).saveAndFlush(any(Payment.class));
    }

    @Test
    void updateFeePercentage_recalculatesUnpaidAmount() {
        loginAs("tutor");

        service.updateFeePercentage(PAYMENT_ID, BigDecimal.valueOf(35));

        assertThat(payment.getFeePercentage()).isEqualByComparingTo("35");
        assertThat(payment.getAmount()).isEqualByComparingTo("560000");
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.UNPAID);
    }

    @Test
    void updateFeePercentage_paidIsRejected() {
        payment.setStatus(PaymentStatus.PAID);
        loginAs("tutor");

        assertError(ErrorCode.PAYMENT_INVALID_STATE, () -> service.updateFeePercentage(PAYMENT_ID, BigDecimal.valueOf(35)));
    }

    @Test
    void markPaid_requiresEnoughReceived() {
        loginAs("tutor");

        Payment result = service.markPaid(PAYMENT_ID, 11L, BigDecimal.valueOf(640_000));

        assertThat(result.getStatus()).isEqualTo(PaymentStatus.PAID);
        assertThat(result.getPaymentMethod()).isEqualTo(PaymentMethod.PAYOS_QR);
        assertThat(result.getPaidTransactionId()).isEqualTo(11L);
    }

    @Test
    void markPaid_shortReceivedIsRejected() {
        loginAs("tutor");

        assertError(ErrorCode.PAYMENT_INVALID_STATE, () -> service.markPaid(PAYMENT_ID, 11L, BigDecimal.valueOf(100_000)));
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.UNPAID);
    }

    @Test
    void markPaid_isIdempotentWhenAlreadyPaid() {
        payment.setStatus(PaymentStatus.PAID);
        payment.setPaidTransactionId(11L);
        loginAs("tutor");

        service.markPaid(PAYMENT_ID, 99L, BigDecimal.valueOf(640_000));

        assertThat(payment.getPaidTransactionId()).isEqualTo(11L);
    }

    @Test
    void getDetail_tutorCannotSeeOtherTutorsPayment() {
        user("tutor2", 11L, "TUTOR");
        loginAs("tutor2");

        assertError(ErrorCode.PAYMENT_ACCESS_DENIED, () -> service.getDetail(PAYMENT_ID));
    }

    @Test
    void getDetail_unknownPaymentIsNotFound() {
        loginAs("tutor");
        when(queryRepository.findDetail(anyLong())).thenReturn(Optional.empty());

        assertError(ErrorCode.PAYMENT_NOT_FOUND, () -> service.getDetail(999L));
    }

    @Test
    void createDraftForClass_onlineClassChargesParentWithoutAmountYet() {
        when(queryRepository.isOnlineClass(CLASS_ID)).thenReturn(true);
        when(paymentRepository.saveAndFlush(any(Payment.class))).thenAnswer(inv -> {
            Payment p = inv.getArgument(0);
            p.setId(PAYMENT_ID);
            return p;
        });

        service.createDraftForClass(CLASS_ID, BigDecimal.valueOf(40), BigDecimal.valueOf(200_000));

        ArgumentCaptor<Payment> captor = ArgumentCaptor.forClass(Payment.class);
        verify(paymentRepository).saveAndFlush(captor.capture());
        assertThat(captor.getValue().getPayerType()).isEqualTo(PayerType.PARENT);
        assertThat(captor.getValue().getAmount()).isNull();
    }

    @Test
    void getDetail_tutorCannotSeeParentTuitionOfOwnClass() {
        when(queryRepository.findDetail(PAYMENT_ID)).thenReturn(Optional.of(PaymentResponse.builder()
                .id(PAYMENT_ID).tutorId(TUTOR_ID).payerType(PayerType.PARENT).build()));
        loginAs("tutor");

        assertError(ErrorCode.PAYMENT_ACCESS_DENIED, () -> service.getDetail(PAYMENT_ID));
    }

    private PaymentResponse unpaid(PayerType payerType) {
        return PaymentResponse.builder()
                .id(PAYMENT_ID).tutorId(TUTOR_ID).className("IELTS 6.5").payerType(payerType)
                .status(PaymentStatus.UNPAID).amount(BigDecimal.valueOf(960_000))
                .dueDate(java.time.LocalDate.of(2026, 12, 5)).build();
    }

    @Test
    void remind_tutorFee_notifiesTutor() {
        when(queryRepository.findDetail(PAYMENT_ID)).thenReturn(Optional.of(unpaid(PayerType.TUTOR)));

        service.remind(PAYMENT_ID);

        ArgumentCaptor<String> content = ArgumentCaptor.forClass(String.class);
        verify(queryRepository).notifyUser(eq(TUTOR_ID), eq("Nhắc thanh toán phí nhận lớp"), content.capture(),
                eq(PAYMENT_ID));
        assertThat(content.getValue()).contains("960.000 ₫").contains("05/12/2026");
    }

    @Test
    void remind_parentTuition_notifiesParentAccount() {
        when(queryRepository.findDetail(PAYMENT_ID)).thenReturn(Optional.of(unpaid(PayerType.PARENT)));
        when(queryRepository.findParentUserId(PAYMENT_ID)).thenReturn(Optional.of(55L));

        service.remind(PAYMENT_ID);

        verify(queryRepository).notifyUser(eq(55L), eq("Nhắc đóng học phí tháng đầu"), any(), eq(PAYMENT_ID));
    }

    @Test
    void remind_parentWithoutAccount_isRejected() {
        when(queryRepository.findDetail(PAYMENT_ID)).thenReturn(Optional.of(unpaid(PayerType.PARENT)));
        when(queryRepository.findParentUserId(PAYMENT_ID)).thenReturn(Optional.empty());

        assertError(ErrorCode.PAYMENT_PARENT_NO_ACCOUNT, () -> service.remind(PAYMENT_ID));
        verify(queryRepository, never()).notifyUser(anyLong(), any(), any(), anyLong());
    }

    @Test
    void remind_paidPayment_isRejected() {
        PaymentResponse paid = unpaid(PayerType.TUTOR);
        paid.setStatus(PaymentStatus.PAID);
        when(queryRepository.findDetail(PAYMENT_ID)).thenReturn(Optional.of(paid));

        assertError(ErrorCode.PAYMENT_INVALID_STATE, () -> service.remind(PAYMENT_ID));
    }

    @Test
    void firstMonthAmount_isFourWeeksOfSessions() {
        assertThat(ParentTuitionService.firstMonthAmount(BigDecimal.valueOf(200_000), 2))
                .isEqualByComparingTo("1600000");
    }
}
