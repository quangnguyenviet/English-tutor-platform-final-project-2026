package com.mycompany.englishtutor.module.complaint.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.web.MockMultipartFile;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.complaint.api.response.AbnormalResponse;
import com.mycompany.englishtutor.module.complaint.domain.AbnormalTransaction;
import com.mycompany.englishtutor.module.complaint.domain.Refund;
import com.mycompany.englishtutor.module.complaint.domain.enums.AbnormalStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;
import com.mycompany.englishtutor.module.complaint.domain.enums.TransferType;
import com.mycompany.englishtutor.module.complaint.repository.AbnormalTransactionQueryRepository;
import com.mycompany.englishtutor.module.complaint.repository.AbnormalTransactionRepository;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintQueryRepository;
import com.mycompany.englishtutor.module.complaint.repository.RefundRepository;
import com.mycompany.englishtutor.module.payment.config.PaymentProperties;
import com.mycompany.englishtutor.module.tutor.service.StorageService;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

@ExtendWith(MockitoExtension.class)
class AbnormalTransactionServiceTest {

    private static final Long ID = 5L;
    private static final Long SUPPORT_STAFF_ID = 7L;
    private static final Long ACCOUNTANT_ID = 9L;

    @Mock AbnormalTransactionRepository repository;
    @Mock AbnormalTransactionQueryRepository queryRepository;
    @Mock ComplaintQueryRepository notifications;
    @Mock RefundRepository refundRepository;
    @Mock StorageService storageService;
    @Mock AuditLogService auditLogService;
    @Mock ActorProvider actorProvider;

    AbnormalTransactionService service;
    AbnormalTransaction item;
    final MockMultipartFile proof = new MockMultipartFile("file", "a.png", "image/png", new byte[] {1});

    @BeforeEach
    void setUp() {
        service = new AbnormalTransactionService(repository, queryRepository, notifications, refundRepository,
                storageService, new PaymentProperties(), auditLogService, actorProvider);
        lenient().when(actorProvider.current())
                .thenReturn(new ActorProvider.Actor(ACCOUNTANT_ID, "Phạm Minh Châu", "ACCOUNTANT"));
        item = AbnormalTransaction.builder()
                .id(ID)
                .classId(21L)
                .requesterRole(ComplainantRole.PARENT)
                .amount(BigDecimal.valueOf(500_000))
                .recipientName("Lê Hoàng Nam")
                .bankName("Vietcombank")
                .bankAccountNumber("0123456789")
                .status(AbnormalStatus.PENDING)
                .createdBy(SUPPORT_STAFF_ID)
                .build();
        lenient().when(repository.findByIdForUpdate(ID)).thenReturn(Optional.of(item));
        lenient().when(queryRepository.findById(ID)).thenReturn(Optional.of(new AbnormalResponse()));
    }

    @Test
    void confirmCreatesPendingRefund() {
        when(storageService.uploadFile(anyString(), any())).thenReturn("abnormal/proofs/a.png");

        service.confirm(ID, proof);

        assertEquals(AbnormalStatus.AWAITING_REFUND, item.getStatus());
        ArgumentCaptor<Refund> refund = ArgumentCaptor.forClass(Refund.class);
        verify(refundRepository).saveAndFlush(refund.capture());
        assertEquals(TransferType.ABNORMAL_REFUND, refund.getValue().getTransferType());
        assertEquals(ID, refund.getValue().getAbnormalTransactionId());
        assertEquals(SUPPORT_STAFF_ID, refund.getValue().getRequestedBy());
        assertEquals(item.getAmount(), refund.getValue().getRequestedAmount());
    }

    @Test
    void confirmRequiresProof() {
        AppException error = assertThrows(AppException.class, () -> service.confirm(ID, null));

        assertEquals(ErrorCode.ABNORMAL_PROOF_REQUIRED, error.getErrorCode());
        verifyNoInteractions(refundRepository, storageService);
    }

    @Test
    void creatorCannotVerifyOwnRequest() {
        item.setCreatedBy(ACCOUNTANT_ID);

        AppException error = assertThrows(AppException.class, () -> service.confirm(ID, proof));

        assertEquals(ErrorCode.ABNORMAL_SAME_ACTOR, error.getErrorCode());
    }

    @Test
    void rejectKeepsReasonAndCreatesNoRefund() {
        service.reject(ID, " Không có giao dịch ");

        assertEquals(AbnormalStatus.REJECTED, item.getStatus());
        assertEquals("Không có giao dịch", item.getRejectReason());
        verify(refundRepository, never()).saveAndFlush(any());
    }

    @Test
    void processedRequestCannotBeRejected() {
        item.setStatus(AbnormalStatus.REFUNDED);

        AppException error = assertThrows(AppException.class, () -> service.reject(ID, "x"));

        assertEquals(ErrorCode.ABNORMAL_INVALID_STATE, error.getErrorCode());
    }

    @Test
    void shortPhoneReturnsNothing() {
        assertEquals(List.of(), service.findClasses("09"));
        verifyNoInteractions(queryRepository);
    }
}
