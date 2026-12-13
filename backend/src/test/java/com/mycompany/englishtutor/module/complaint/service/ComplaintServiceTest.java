package com.mycompany.englishtutor.module.complaint.service;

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
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.complaint.api.request.ComplaintCreateRequest;
import com.mycompany.englishtutor.module.complaint.api.response.ComplaintResponse;
import com.mycompany.englishtutor.module.complaint.domain.Complaint;
import com.mycompany.englishtutor.module.complaint.domain.Refund;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintCaseType;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.RequestOutcome;
import com.mycompany.englishtutor.module.complaint.domain.enums.TransferType;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintAttachmentRepository;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintQueryRepository;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintQueryRepository.ClassContext;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintRepository;
import com.mycompany.englishtutor.module.complaint.repository.RefundRepository;
import com.mycompany.englishtutor.module.complaint.repository.SettlementRepository;
import com.mycompany.englishtutor.module.complaint.service.ComplaintService.BankInfo;
import com.mycompany.englishtutor.module.complaint.service.ComplaintService.ResolveCommand;
import com.mycompany.englishtutor.module.matching.service.StaffClassRequestService;
import com.mycompany.englishtutor.module.payment.config.PaymentProperties;
import com.mycompany.englishtutor.module.payment.service.PaymentService;
import com.mycompany.englishtutor.module.tutor.service.StorageService;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

@ExtendWith(MockitoExtension.class)
class ComplaintServiceTest {

    private static final Long COMPLAINT_ID = 12L;
    private static final Long REQUEST_ID = 5L;
    private static final Long CLASS_ID = 21L;
    private static final Long TUTOR_ID = 3L;
    private static final Long SUPPORT_STAFF_ID = 7L;
    private static final Long PARENT_PAYMENT_ID = 30L;
    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");

    @Mock ComplaintRepository complaintRepository;
    @Mock ComplaintAttachmentRepository attachmentRepository;
    @Mock RefundRepository refundRepository;
    @Mock ComplaintQueryRepository queryRepository;
    @Mock SettlementRepository settlementRepository;
    @Mock StaffClassRequestService classRequestService;
    @Mock PaymentService paymentService;
    @Mock StorageService storageService;
    @Mock AuditLogService auditLogService;
    @Mock ActorProvider actorProvider;
    @Mock SessionCounter sessionCounter;

    PaymentProperties fileProperties = new PaymentProperties();
    ComplaintService service;

    @BeforeEach
    void setUp() {
        service = new ComplaintService(complaintRepository, attachmentRepository, refundRepository, queryRepository,
                settlementRepository, classRequestService, paymentService, storageService, fileProperties,
                auditLogService, actorProvider, sessionCounter);
        lenient().when(actorProvider.current())
                .thenReturn(new ActorProvider.Actor(SUPPORT_STAFF_ID, "Nguyễn Thu Hà", "SUPPORT_STAFF"));
        lenient().when(queryRepository.findComplaint(anyLong()))
                .thenReturn(Optional.of(ComplaintResponse.builder().id(COMPLAINT_ID).classId(CLASS_ID)
                        .complainantRole("PARENT").createdAt(OffsetDateTime.now()).build()));
        lenient().when(queryRepository.findOpenComplaintId(anyLong(), any())).thenReturn(Optional.empty());
        lenient().when(complaintRepository.saveAndFlush(any(Complaint.class))).thenAnswer(inv -> {
            Complaint c = inv.getArgument(0);
            if (c.getId() == null) {
                c.setId(COMPLAINT_ID);
            }
            return c;
        });
        lenient().when(refundRepository.saveAndFlush(any(Refund.class))).thenAnswer(inv -> {
            Refund r = inv.getArgument(0);
            r.setId(99L);
            return r;
        });
    }

    // ----------------------------------------------------------------- create

    @Test
    void create_onActiveOnlineClass_savesPendingComplaint() {
        givenClass(online("ACTIVE", today().minusDays(5), true));

        when(sessionCounter.count(eq(CLASS_ID), any(), any())).thenReturn(3);

        service.create(createRequest(RequestOutcome.CANCELLED));

        ArgumentCaptor<Complaint> saved = ArgumentCaptor.forClass(Complaint.class);
        verify(complaintRepository).saveAndFlush(saved.capture());
        assertEquals(ComplaintStatus.PENDING, saved.getValue().getStatus());
        assertEquals(CLASS_ID, saved.getValue().getClassId());
        assertEquals(RequestOutcome.CANCELLED, saved.getValue().getDesiredOutcome());
        assertEquals(3, saved.getValue().getSessionsTaught());
        verify(classRequestService, never()).cancelForComplaint(anyLong(), any(), any());
    }

    @Test
    void create_afterFirstMonth_throwsWindowExpired() {
        givenClass(online("ACTIVE", today().minusMonths(1).minusDays(3), true));

        AppException ex = assertThrows(AppException.class, () -> service.create(createRequest(RequestOutcome.CANCELLED)));

        assertEquals(ErrorCode.COMPLAINT_WINDOW_EXPIRED, ex.getErrorCode());
        verify(complaintRepository, never()).saveAndFlush(any());
    }

    @Test
    void create_whenAnotherOpenComplaintExists_throwsAlreadyOpen() {
        givenClass(online("ACTIVE", today().minusDays(5), true));
        when(queryRepository.findOpenComplaintId(CLASS_ID, null)).thenReturn(Optional.of(40L));

        AppException ex = assertThrows(AppException.class, () -> service.create(createRequest(RequestOutcome.CANCELLED)));

        assertEquals(ErrorCode.COMPLAINT_ALREADY_OPEN, ex.getErrorCode());
    }

    // ---------------------------------------------------------------- estimate

    @Test
    void estimate_parentOnPaidOnlineClass_returnsSessionsPaidAndRefund() {
        givenClass(online("ACTIVE", today().minusDays(10), true));
        when(sessionCounter.count(eq(CLASS_ID), any(), any())).thenReturn(2);

        var estimate = service.estimate(CLASS_ID, ComplainantRole.PARENT, null, null);

        assertEquals(2, estimate.getSessionsTaught());
        assertEquals(new BigDecimal("1600000"), estimate.getPaymentAmount());
        assertEquals(new BigDecimal("1200000"), estimate.getParentRefund());
        assertEquals(new BigDecimal("260000"), estimate.getTutorPayout());
    }

    @Test
    void estimate_trialClass_hasNoSessionsAndNoMoney() {
        givenClass(new ClassContext(CLASS_ID, "Tiếng Anh lớp 8", "TRIAL", "ONLINE", null, REQUEST_ID, TUTOR_ID, 8L,
                2, new BigDecimal("200000"), new BigDecimal("35"), "Lê Minh", "Trần Hà", "Lê Hoàng Nam", "0912345678",
                null, null, null, null, null, null, null));

        var estimate = service.estimate(CLASS_ID, ComplainantRole.TUTOR, null, null);

        assertEquals(0, estimate.getSessionsTaught());
        assertEquals(0, estimate.getParentRefund().signum());
        verify(sessionCounter, never()).count(anyLong(), any(), any());
    }

    @Test
    void estimate_withChosenCaseAndSessions_usesThem() {
        givenClass(online("ACTIVE", today().minusDays(10), true));

        var estimate = service.estimate(CLASS_ID, ComplainantRole.PARENT, ComplaintCaseType.FIRST_MONTH_CANCEL, 5);

        assertEquals("FIRST_MONTH_CANCEL", estimate.getCaseType());
        assertEquals(5, estimate.getSessionsTaught());
        assertEquals(new BigDecimal("600000"), estimate.getParentRefund());
        assertEquals(List.of("FIRST_MONTH_CANCEL"), estimate.getAllowedCases());
    }

    @Test
    void create_withCaseAndSessions_savesThemOnPendingComplaint() {
        givenClass(online("ACTIVE", today().minusDays(5), true));
        ComplaintCreateRequest request = createRequest(RequestOutcome.CANCELLED);
        request.setCaseType(ComplaintCaseType.FIRST_MONTH_CANCEL);
        request.setSessionsTaught(4);

        service.create(request);

        ArgumentCaptor<Complaint> saved = ArgumentCaptor.forClass(Complaint.class);
        verify(complaintRepository).saveAndFlush(saved.capture());
        assertEquals(ComplaintCaseType.FIRST_MONTH_CANCEL, saved.getValue().getCaseType());
        assertEquals(4, saved.getValue().getSessionsTaught());
        assertEquals(ComplaintStatus.PENDING, saved.getValue().getStatus());
    }

    @Test
    void create_withCaseNotAllowedForRole_throwsCaseInvalid() {
        givenClass(online("ACTIVE", today().minusDays(5), true));
        ComplaintCreateRequest request = createRequest(RequestOutcome.CANCELLED);
        request.setCaseType(ComplaintCaseType.TUTOR_ABANDONED);

        AppException ex = assertThrows(AppException.class, () -> service.create(request));

        assertEquals(ErrorCode.COMPLAINT_CASE_INVALID, ex.getErrorCode());
    }

    // ---------------------------------------------------------------- resolve

    @Test
    void resolve_onlineParentRequest_cancelsClassAndCreatesRefundAndPayout() {
        Complaint complaint = givenPending(RequestOutcome.CANCELLED);
        givenClass(online("ACTIVE", today().minusDays(10), true));
        when(settlementRepository.findPayoutStatus(PARENT_PAYMENT_ID)).thenReturn(Optional.empty());

        service.resolve(COMPLAINT_ID, command(ComplaintCaseType.FIRST_MONTH_CANCEL, 2, RequestOutcome.CANCELLED, bank()));

        verify(classRequestService).cancelForComplaint(eq(REQUEST_ID), any(), any());
        verify(settlementRepository).setComplaintPayout(
                eq(PARENT_PAYMENT_ID), eq(new BigDecimal("260000")), eq(COMPLAINT_ID), eq(tutorBank()));
        ArgumentCaptor<Refund> refund = ArgumentCaptor.forClass(Refund.class);
        verify(refundRepository).saveAndFlush(refund.capture());
        assertEquals(new BigDecimal("1200000"), refund.getValue().getRequestedAmount());
        assertEquals(TransferType.PARENT_REFUND, refund.getValue().getTransferType());
        assertEquals(ComplaintStatus.PROCESSING, complaint.getStatus());
    }

    @Test
    void resolve_onlineParentNotPaid_recalculatesTuitionAndClosesImmediatelyWithoutBank() {
        Complaint complaint = givenPending(RequestOutcome.CANCELLED);
        givenClass(online("ACTIVE", today().minusDays(10), false));

        service.resolve(COMPLAINT_ID, command(ComplaintCaseType.FIRST_MONTH_CANCEL, 2, RequestOutcome.CANCELLED, null, null));

        verify(classRequestService).cancelForComplaint(eq(REQUEST_ID), any(), any());
        verify(refundRepository, never()).saveAndFlush(any());
        verify(settlementRepository).setUnpaidPaymentAmount(PARENT_PAYMENT_ID, new BigDecimal("400000"));
        verify(settlementRepository).setPendingPayoutAmount(PARENT_PAYMENT_ID, new BigDecimal("260000"));
        verify(settlementRepository, never()).setComplaintPayout(any(), any(), any(), any());
        assertEquals(ComplaintStatus.RESOLVED, complaint.getStatus());
    }

    @Test
    void resolve_rematch_callsRematchAllowingActive() {
        givenPending(RequestOutcome.REMATCH);
        givenClass(online("ACTIVE", today().minusDays(10), true));
        when(settlementRepository.findPayoutStatus(PARENT_PAYMENT_ID)).thenReturn(Optional.empty());

        service.resolve(COMPLAINT_ID, command(ComplaintCaseType.FIRST_MONTH_CANCEL, 2, RequestOutcome.REMATCH, bank()));

        verify(classRequestService).rematchClass(eq(REQUEST_ID), any(), eq(true), any());
    }

    @Test
    void resolve_tutorPayoutWithoutTutorBank_throwsAndChangesNothing() {
        givenPending(RequestOutcome.CANCELLED);
        givenClass(online("ACTIVE", today().minusDays(10), true));

        AppException ex = assertThrows(AppException.class, () -> service.resolve(COMPLAINT_ID,
                command(ComplaintCaseType.FIRST_MONTH_CANCEL, 2, RequestOutcome.CANCELLED, bank(),
                        new BankInfo(null, null, null))));

        assertEquals(ErrorCode.COMPLAINT_BANK_REQUIRED, ex.getErrorCode());
        verify(classRequestService, never()).cancelForComplaint(anyLong(), any(), any());
    }

    @Test
    void resolve_moneyOwedWithoutBank_throwsAndChangesNothing() {
        givenPending(RequestOutcome.CANCELLED);
        givenClass(online("ACTIVE", today().minusDays(10), true));

        AppException ex = assertThrows(AppException.class, () -> service.resolve(COMPLAINT_ID,
                command(ComplaintCaseType.FIRST_MONTH_CANCEL, 2, RequestOutcome.CANCELLED, new BankInfo(null, null, null))));

        assertEquals(ErrorCode.COMPLAINT_BANK_REQUIRED, ex.getErrorCode());
        verify(classRequestService, never()).cancelForComplaint(anyLong(), any(), any());
    }

    @Test
    void resolve_payoutAlreadyPaid_throws() {
        givenPending(RequestOutcome.CANCELLED);
        givenClass(online("ACTIVE", today().minusDays(10), true));
        when(settlementRepository.findPayoutStatus(PARENT_PAYMENT_ID)).thenReturn(Optional.of("PAID"));

        AppException ex = assertThrows(AppException.class, () -> service.resolve(COMPLAINT_ID,
                command(ComplaintCaseType.FIRST_MONTH_CANCEL, 2, RequestOutcome.CANCELLED, bank())));

        assertEquals(ErrorCode.COMPLAINT_PAYOUT_ALREADY_PAID, ex.getErrorCode());
    }

    @Test
    void resolve_trialClass_noMoneyClosesComplaintImmediately() {
        Complaint complaint = givenPending(RequestOutcome.CANCELLED);
        givenClass(new ClassContext(CLASS_ID, "Tiếng Anh lớp 8", "TRIAL", "ONLINE", null, REQUEST_ID, TUTOR_ID, 8L,
                2, new BigDecimal("200000"), new BigDecimal("35"), "Lê Minh", "Trần Hà", "Lê Hoàng Nam", "0912345678",
                null, null, null, null, null, null, null));

        service.resolve(COMPLAINT_ID, command(ComplaintCaseType.TRIAL, 0, RequestOutcome.CANCELLED, null));

        verify(refundRepository, never()).saveAndFlush(any());
        assertEquals(ComplaintStatus.RESOLVED, complaint.getStatus());
    }

    @Test
    void resolve_caseNotAllowedForRole_throwsCaseInvalid() {
        givenPending(RequestOutcome.CANCELLED);
        givenClass(online("ACTIVE", today().minusDays(10), true));

        AppException ex = assertThrows(AppException.class, () -> service.resolve(COMPLAINT_ID,
                command(ComplaintCaseType.TUTOR_ABANDONED, 2, RequestOutcome.CANCELLED, bank())));

        assertEquals(ErrorCode.COMPLAINT_CASE_INVALID, ex.getErrorCode());
    }

    // ------------------------------------------------------------ reject, cancel

    @Test
    void reject_pending_setsRejectedWithReason() {
        Complaint complaint = givenPending(RequestOutcome.CANCELLED);

        service.reject(COMPLAINT_ID, "Không đủ căn cứ");

        assertEquals(ComplaintStatus.REJECTED, complaint.getStatus());
        assertEquals("Không đủ căn cứ", complaint.getRejectReason());
    }

    @Test
    void reject_withoutReason_throws() {
        AppException ex = assertThrows(AppException.class, () -> service.reject(COMPLAINT_ID, " "));

        assertEquals(ErrorCode.COMPLAINT_RESOLUTION_REQUIRED, ex.getErrorCode());
    }

    @Test
    void reject_bySupportStaffNotResponsible_throwsAndKeepsPending() {
        Complaint complaint = givenPending(RequestOutcome.CANCELLED);
        givenResponsible(SUPPORT_STAFF_ID + 1);

        AppException ex = assertThrows(AppException.class, () -> service.reject(COMPLAINT_ID, "Không đủ căn cứ"));

        assertEquals(ErrorCode.COMPLAINT_NOT_RESPONSIBLE, ex.getErrorCode());
        assertEquals(ComplaintStatus.PENDING, complaint.getStatus());
    }

    @Test
    void reject_byAdminWhenAnotherIsResponsible_succeeds() {
        Complaint complaint = givenPending(RequestOutcome.CANCELLED);
        givenResponsible(SUPPORT_STAFF_ID + 1);
        when(actorProvider.current()).thenReturn(new ActorProvider.Actor(99L, "Quản trị viên", "ADMIN"));

        service.reject(COMPLAINT_ID, "Không đủ căn cứ");

        assertEquals(ComplaintStatus.REJECTED, complaint.getStatus());
    }

    @Test
    void reject_whenClassHasNoResponsible_anySupportStaffCan() {
        Complaint complaint = givenPending(RequestOutcome.CANCELLED);

        service.reject(COMPLAINT_ID, "Không đủ căn cứ");

        assertEquals(ComplaintStatus.REJECTED, complaint.getStatus());
    }

    @Test
    void resolve_bySupportStaffNotResponsible_throwsBeforeChangingClass() {
        givenPending(RequestOutcome.CANCELLED);
        givenClass(online("ACTIVE", today().minusDays(10), true));
        givenResponsible(SUPPORT_STAFF_ID + 1);

        AppException ex = assertThrows(AppException.class, () -> service.resolve(COMPLAINT_ID,
                command(ComplaintCaseType.FIRST_MONTH_CANCEL, 2, RequestOutcome.CANCELLED, bank())));

        assertEquals(ErrorCode.COMPLAINT_NOT_RESPONSIBLE, ex.getErrorCode());
        verify(classRequestService, never()).cancelForComplaint(anyLong(), any(), any());
    }

    @Test
    void cancel_notPending_throwsInvalidState() {
        Complaint complaint = givenPending(RequestOutcome.CANCELLED);
        complaint.setStatus(ComplaintStatus.PROCESSING);

        AppException ex = assertThrows(AppException.class, () -> service.cancel(COMPLAINT_ID));

        assertEquals(ErrorCode.COMPLAINT_INVALID_STATE, ex.getErrorCode());
    }

    // ----------------------------------------------------------------- helpers

    private void givenResponsible(Long staffId) {
        lenient().when(queryRepository.findResponsibleStaff(CLASS_ID))
                .thenReturn(Optional.of(new ComplaintQueryRepository.ResponsibleStaff(staffId, "Trần Thu Lễ Tân")));
    }

    private void givenClass(ClassContext cls) {
        lenient().when(queryRepository.loadClassContext(eq(CLASS_ID), org.mockito.ArgumentMatchers.anyBoolean()))
                .thenReturn(Optional.of(cls));
    }

    private Complaint givenPending(RequestOutcome outcome) {
        Complaint complaint = Complaint.builder()
                .id(COMPLAINT_ID)
                .classId(CLASS_ID)
                .classRequestId(REQUEST_ID)
                .complainantName("Lê Hoàng Nam")
                .complainantPhone("0912345678")
                .complainantRole(ComplainantRole.PARENT)
                .desiredOutcome(outcome)
                .complaintContent("Gia sư thường xuyên đến muộn")
                .status(ComplaintStatus.PENDING)
                .receivedBy(SUPPORT_STAFF_ID)
                .createdAt(OffsetDateTime.now(VN))
                .build();
        lenient().when(complaintRepository.findByIdForUpdate(COMPLAINT_ID)).thenReturn(Optional.of(complaint));
        lenient().when(complaintRepository.findById(COMPLAINT_ID)).thenReturn(Optional.of(complaint));
        return complaint;
    }

    /** Lớp online 2 buổi/tuần, 200.000đ/buổi, phí 35%, phụ huynh đã đóng 1.600.000đ. */
    private static ClassContext online(String status, LocalDate activeFrom, boolean parentPaid) {
        return new ClassContext(CLASS_ID, "Tiếng Anh lớp 8", status, "ONLINE", activeFrom, REQUEST_ID, TUTOR_ID, 8L,
                2, new BigDecimal("200000"), new BigDecimal("35"), "Lê Minh", "Trần Hà", "Lê Hoàng Nam", "0912345678",
                PARENT_PAYMENT_ID, parentPaid ? "PAID" : "PENDING", new BigDecimal("1600000"),
                null, null, null, null);
    }

    private static ResolveCommand command(
            ComplaintCaseType caseType, int taught, RequestOutcome outcome, BankInfo bank) {
        return command(caseType, taught, outcome, bank, tutorBank());
    }

    private static ResolveCommand command(
            ComplaintCaseType caseType, int taught, RequestOutcome outcome, BankInfo bank, BankInfo tutorBank) {
        return new ResolveCommand(
                caseType, taught, outcome, "Đã xác minh với phụ huynh", bank, tutorBank, List.of());
    }

    private static BankInfo tutorBank() {
        return new BankInfo("Phạm Ngọc Gia Sư", "Techcombank", "9876543210");
    }

    private static BankInfo bank() {
        return new BankInfo("Lê Hoàng Nam", "Vietcombank", "0123456789");
    }

    private static ComplaintCreateRequest createRequest(RequestOutcome outcome) {
        return ComplaintCreateRequest.builder()
                .classId(CLASS_ID)
                .complainantName("Lê Hoàng Nam")
                .complainantPhone("0912345678")
                .complainantRole(ComplainantRole.PARENT)
                .desiredOutcome(outcome)
                .complaintContent("Gia sư thường xuyên đến muộn")
                .build();
    }

    private static LocalDate today() {
        return LocalDate.now(VN);
    }
}
