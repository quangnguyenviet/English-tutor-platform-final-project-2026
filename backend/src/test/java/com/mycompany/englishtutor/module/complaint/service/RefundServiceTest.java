package com.mycompany.englishtutor.module.complaint.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.complaint.api.response.RefundResponse;
import com.mycompany.englishtutor.module.complaint.domain.Complaint;
import com.mycompany.englishtutor.module.complaint.domain.Refund;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintType;
import com.mycompany.englishtutor.module.complaint.domain.enums.RefundStatus;
import com.mycompany.englishtutor.module.complaint.repository.AbnormalTransactionRepository;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintQueryRepository;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintRepository;
import com.mycompany.englishtutor.module.complaint.repository.RefundRepository;
import com.mycompany.englishtutor.module.payment.config.PaymentProperties;
import com.mycompany.englishtutor.module.payment.domain.Payment;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentStatus;
import com.mycompany.englishtutor.module.payment.repository.PaymentRepository;
import com.mycompany.englishtutor.module.tutor.service.StorageService;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

@ExtendWith(MockitoExtension.class)
class RefundServiceTest {

    private static final Long REFUND_ID = 40L;
    private static final Long COMPLAINT_ID = 12L;
    private static final Long PAYMENT_ID = 30L;
    private static final Long SUPPORT_STAFF_ID = 7L;
    private static final Long ACCOUNTANT_ID = 9L;

    @Mock RefundRepository refundRepository;
    @Mock ComplaintRepository complaintRepository;
    @Mock PaymentRepository paymentRepository;
    @Mock ComplaintQueryRepository queryRepository;
    @Mock ComplaintSettlementCloser settlementCloser;
    @Mock StorageService storageService;
    @Mock AuditLogService auditLogService;
    @Mock ActorProvider actorProvider;
    @Mock AbnormalTransactionRepository abnormalRepository;

    RefundService service;
    Refund refund;
    Complaint complaint;

    @BeforeEach
    void setUp() {
        service = new RefundService(refundRepository, complaintRepository, paymentRepository, queryRepository,
                settlementCloser, storageService, new PaymentProperties(), auditLogService, actorProvider,
                abnormalRepository);
        lenient().when(actorProvider.current())
                .thenReturn(new ActorProvider.Actor(ACCOUNTANT_ID, "Phạm Minh Châu", "ACCOUNTANT"));
        refund = Refund.builder()
                .id(REFUND_ID)
                .complaintId(COMPLAINT_ID)
                .paymentId(PAYMENT_ID)
                .requestedAmount(BigDecimal.valueOf(1_000_000))
                .recipientName("Lê Hoàng Nam")
                .bankName("Vietcombank")
                .bankAccountNumber("0123456789")
                .status(RefundStatus.PENDING)
                .requestedBy(SUPPORT_STAFF_ID)
                .build();
        complaint = Complaint.builder()
                .id(COMPLAINT_ID)
                .classId(21L)
                .complaintType(ComplaintType.REFUND)
                .complainantRole(ComplainantRole.PARENT)
                .status(ComplaintStatus.PROCESSING)
                .receivedBy(SUPPORT_STAFF_ID)
                .build();
        lenient().when(refundRepository.findByIdForUpdate(REFUND_ID)).thenReturn(Optional.of(refund));
        lenient().when(complaintRepository.findByIdForUpdate(COMPLAINT_ID)).thenReturn(Optional.of(complaint));
        lenient().when(paymentRepository.findByIdForUpdate(PAYMENT_ID)).thenReturn(Optional.of(Payment.builder()
                .id(PAYMENT_ID).classId(21L).status(PaymentStatus.PAID)
                .amount(BigDecimal.valueOf(2_400_000)).build()));
        lenient().when(queryRepository.findRefund(REFUND_ID))
                .thenReturn(Optional.of(RefundResponse.builder().id(REFUND_ID).build()));
    }

    @Test
    void pay_paysRequestedAmountAndClosesComplaintWhenSettled() {
        when(queryRepository.sumPaidRefunds(PAYMENT_ID, REFUND_ID)).thenReturn(BigDecimal.ZERO);
        when(storageService.uploadFile(anyString(), any(MultipartFile.class))).thenReturn("refunds/proofs/a.png");

        service.pay(REFUND_ID, proof());

        assertEquals(RefundStatus.PAID, refund.getStatus());
        assertEquals(BigDecimal.valueOf(1_000_000), refund.getApprovedAmount());
        assertEquals(ACCOUNTANT_ID, refund.getProcessedBy());
        verify(settlementCloser).closeIfSettled(COMPLAINT_ID, ACCOUNTANT_ID);
        verify(auditLogService).log(eq(ACCOUNTANT_ID), eq("PAY_REFUND"), eq("REFUND"), eq(REFUND_ID), any(), any());
    }

    @Test
    void pay_aboveRemainingOfPayment_throwsExceededWithUcMessage() {
        when(queryRepository.sumPaidRefunds(PAYMENT_ID, REFUND_ID)).thenReturn(BigDecimal.valueOf(2_000_000));

        AppException ex = assertThrows(AppException.class, () -> service.pay(REFUND_ID, proof()));

        assertEquals(ErrorCode.REFUND_AMOUNT_EXCEEDED, ex.getErrorCode());
        assertTrue(ex.getMessage().contains("còn lại: 400.000₫"));
        verify(storageService, never()).uploadFile(anyString(), any(MultipartFile.class));
    }

    @Test
    void pay_withoutProof_throwsProofRequired() {
        AppException ex = assertThrows(AppException.class,
                () -> service.pay(REFUND_ID, null));

        assertEquals(ErrorCode.REFUND_PROOF_REQUIRED, ex.getErrorCode());
        verify(refundRepository, never()).findByIdForUpdate(anyLong());
    }

    @Test
    void pay_byRequester_throwsSameActor() {
        when(actorProvider.current()).thenReturn(new ActorProvider.Actor(SUPPORT_STAFF_ID, "Admin", "ADMIN"));

        AppException ex = assertThrows(AppException.class,
                () -> service.pay(REFUND_ID, proof()));

        assertEquals(ErrorCode.REFUND_SAME_ACTOR, ex.getErrorCode());
    }

    @Test
    void pay_alreadyPaid_throwsInvalidState() {
        refund.setStatus(RefundStatus.PAID);

        AppException ex = assertThrows(AppException.class,
                () -> service.pay(REFUND_ID, proof()));

        assertEquals(ErrorCode.REFUND_INVALID_STATE, ex.getErrorCode());
    }

    @Test
    void reject_movesComplaintToNeedsInfoAndNotifiesRequester() {
        service.reject(REFUND_ID, "  Sai số tài khoản  ");

        assertEquals(RefundStatus.REJECTED, refund.getStatus());
        assertEquals("Sai số tài khoản", refund.getRejectReason());
        assertEquals(ComplaintStatus.NEEDS_INFO, complaint.getStatus());
        verify(queryRepository).notifyUser(eq(SUPPORT_STAFF_ID), anyString(), anyString(), eq("COMPLAINT"),
                eq(COMPLAINT_ID));
    }

    @Test
    void reject_withoutReason_throwsReasonRequired() {
        AppException ex = assertThrows(AppException.class, () -> service.reject(REFUND_ID, " "));

        assertEquals(ErrorCode.REFUND_REJECT_REASON_REQUIRED, ex.getErrorCode());
    }

    private static MockMultipartFile proof() {
        return new MockMultipartFile("file", "bien-lai.png", "image/png", new byte[] {1, 2, 3});
    }

    @Test
    void payingAbnormalRefundMarksRequestRefunded() {
        refund.setComplaintId(null);
        refund.setPaymentId(null);
        refund.setAbnormalTransactionId(5L);
        var item = com.mycompany.englishtutor.module.complaint.domain.AbnormalTransaction.builder()
                .id(5L).createdBy(SUPPORT_STAFF_ID).build();
        when(refundRepository.findByIdForUpdate(REFUND_ID)).thenReturn(Optional.of(refund));
        when(abnormalRepository.findByIdForUpdate(5L)).thenReturn(Optional.of(item));
        when(queryRepository.findRefund(REFUND_ID)).thenReturn(Optional.of(new RefundResponse()));
        when(storageService.uploadFile(anyString(), any())).thenReturn("refunds/proofs/a.png");

        service.pay(REFUND_ID, new MockMultipartFile("file", "a.png", "image/png", new byte[] {1}));

        assertEquals(RefundStatus.PAID, refund.getStatus());
        assertEquals(com.mycompany.englishtutor.module.complaint.domain.enums.AbnormalStatus.REFUNDED,
                item.getStatus());
        verify(paymentRepository, never()).findByIdForUpdate(anyLong());
    }

}
