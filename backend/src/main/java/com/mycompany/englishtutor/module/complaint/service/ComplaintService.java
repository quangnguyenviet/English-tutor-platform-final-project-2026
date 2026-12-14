package com.mycompany.englishtutor.module.complaint.service;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.complaint.api.request.ComplaintCreateRequest;
import com.mycompany.englishtutor.module.complaint.api.request.ComplaintPreviewRequest;
import com.mycompany.englishtutor.module.complaint.api.request.ComplaintUpdateRequest;
import com.mycompany.englishtutor.module.complaint.api.request.TransferInfoRequest;
import com.mycompany.englishtutor.module.complaint.api.response.ComplaintAttachmentResponse;
import com.mycompany.englishtutor.module.complaint.api.response.ComplaintDetailResponse;
import com.mycompany.englishtutor.module.complaint.api.response.ComplaintEstimateResponse;
import com.mycompany.englishtutor.module.complaint.api.response.ComplaintResponse;
import com.mycompany.englishtutor.module.complaint.api.response.ComplaintTargetResponse;
import com.mycompany.englishtutor.module.complaint.api.response.EligibleClassResponse;
import com.mycompany.englishtutor.module.complaint.api.response.RefundResponse;
import com.mycompany.englishtutor.module.complaint.api.response.SettlementPreviewResponse;
import com.mycompany.englishtutor.module.complaint.api.response.TutorClassLineResponse;
import com.mycompany.englishtutor.module.complaint.domain.Complaint;
import com.mycompany.englishtutor.module.complaint.domain.ComplaintAttachment;
import com.mycompany.englishtutor.module.complaint.domain.Refund;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintCaseType;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.RefundStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.RequestOutcome;
import com.mycompany.englishtutor.module.complaint.domain.enums.TransferType;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintAttachmentRepository;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintQueryRepository;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintQueryRepository.ClassContext;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintRepository;
import com.mycompany.englishtutor.module.complaint.repository.RefundRepository;
import com.mycompany.englishtutor.module.complaint.repository.SettlementRepository;
import com.mycompany.englishtutor.module.complaint.service.ComplaintTargetEvaluator.ClassState;
import com.mycompany.englishtutor.module.complaint.service.ComplaintTargetEvaluator.Evaluation;
import com.mycompany.englishtutor.module.complaint.service.SettlementCalculator.Input;
import com.mycompany.englishtutor.module.complaint.service.SettlementCalculator.Result;
import com.mycompany.englishtutor.module.matching.service.StaffClassRequestService;
import com.mycompany.englishtutor.module.payment.config.PaymentProperties;
import com.mycompany.englishtutor.module.payment.service.PaymentService;
import com.mycompany.englishtutor.module.tutor.service.StorageService;
import com.mycompany.englishtutor.module.user.domain.UserRole;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

/**
 * Đơn yêu cầu hủy lớp / ghép lại gia sư trong tháng đầu: Nhân viên hỗ trợ chọn tình huống, hệ thống tính tiền,
 * Kế toán chỉ chuyển khoản. Mọi thao tác ghi audit trong cùng transaction.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class ComplaintService {

    static final String ENTITY_TYPE = "COMPLAINT";
    static final String EVIDENCE_FOLDER = "complaints/evidence";
    static final int MAX_EVIDENCE_FILES = 5;
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    ComplaintRepository complaintRepository;
    ComplaintAttachmentRepository attachmentRepository;
    RefundRepository refundRepository;
    ComplaintQueryRepository queryRepository;
    SettlementRepository settlementRepository;
    StaffClassRequestService classRequestService;
    PaymentService paymentService;
    StorageService storageService;
    PaymentProperties fileProperties;
    AuditLogService auditLogService;
    ActorProvider actorProvider;
    SessionCounter sessionCounter;

    /** Thông tin tài khoản nhận tiền Nhân viên hỗ trợ nhập khi giải quyết. */
    public record BankInfo(String recipientName, String bankName, String bankAccountNumber) {
        boolean complete() {
            return notBlank(recipientName) && notBlank(bankName) && notBlank(bankAccountNumber);
        }
    }

    /** Dữ liệu Nhân viên hỗ trợ chọn khi giải quyết đơn. */
    public record ResolveCommand(
            ComplaintCaseType caseType, Integer sessionsTaught, RequestOutcome outcome, String resolution,
            BankInfo bank, BankInfo tutorBank, List<MultipartFile> files) {}

    // ------------------------------------------------------------------ READ

    @Transactional(readOnly = true)
    public PageResponse<ComplaintResponse> search(List<ComplaintStatus> statuses, String keyword, int page, int size) {
        return queryRepository.search(statuses, keyword, Math.max(0, page), Math.max(1, Math.min(size, 100)));
    }

    @Transactional(readOnly = true)
    public Map<String, Long> counts() {
        return queryRepository.countByStatus();
    }

    @Transactional(readOnly = true)
    public List<EligibleClassResponse> eligibleClasses(String keyword) {
        return queryRepository.findEligibleClasses(keyword, today());
    }

    @Transactional(readOnly = true)
    public ComplaintDetailResponse getDetail(Long id) {
        ComplaintResponse complaint = queryRepository.findComplaint(id)
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_NOT_FOUND));

        List<ComplaintAttachmentResponse> attachments = attachmentRepository.findByComplaintIdOrderByIdAsc(id)
                .stream()
                .map(a -> ComplaintAttachmentResponse.builder()
                        .id(a.getId())
                        .fileName(a.getFileName())
                        .fileUrl(presign(a.getFileUrl()))
                        .createdAt(a.getCreatedAt())
                        .build())
                .toList();

        List<RefundResponse> refunds = queryRepository.findRefundsOfComplaint(id);
        refunds.forEach(r -> r.setProofUrl(presign(r.getProofUrl())));

        return ComplaintDetailResponse.builder()
                .complaint(complaint)
                .target(buildTarget(complaint))
                .attachments(attachments)
                .refunds(refunds)
                .payouts(queryRepository.findPayoutsOfComplaint(id).stream()
                        .peek(p -> p.setProofUrl(presign(p.getProofUrl())))
                        .toList())
                .build();
    }

    /**
     * Ước tính số buổi và tiền theo lớp, vai trò người gọi và tình huống, dùng ngay khi tạo đơn để Nhân viên hỗ trợ đọc cho
     * người gọi. {@code caseType} và {@code sessions} bỏ trống thì lấy tình huống đầu tiên được phép và số buổi hệ
     * thống đếm theo lịch học.
     */
    @Transactional(readOnly = true)
    public ComplaintEstimateResponse estimate(
            Long classId, ComplainantRole role, ComplaintCaseType caseType, Integer sessions) {
        ClassContext cls = queryRepository.loadClassContext(classId, false)
                .orElseThrow(() -> new AppException(ErrorCode.CLASS_NOT_FOUND));
        Evaluation evaluation = ComplaintTargetEvaluator.evaluate(stateOf(cls), role, today());
        List<ComplaintCaseType> allowed = evaluation.allowedCases();
        int counted = ComplaintCaseType.TRIAL.equals(allowed.isEmpty() ? null : allowed.get(0)) ? 0
                : sessionCounter.count(cls.id(), cls.activeFrom(), LocalDateTime.now(VN_ZONE));
        ComplaintEstimateResponse.ComplaintEstimateResponseBuilder out = ComplaintEstimateResponse.builder()
                .allowedCases(allowed.stream().map(Enum::name).toList())
                .sessionsTaught(sessions != null ? sessions : counted)
                .online(cls.online())
                .feePercentage(feeOf(cls));
        boolean hasPayment = cls.online() ? cls.parentPaymentId() != null : cls.tutorPaymentId() != null;
        out.paymentAmount(!hasPayment ? null : cls.online() ? cls.parentPaymentAmount() : cls.tutorPaymentAmount())
                .paymentPaid(cls.online() ? cls.parentPaid() : cls.tutorFeePaid());
        if (allowed.isEmpty()) {
            return out.parentRefund(BigDecimal.ZERO).tutorPayout(BigDecimal.ZERO).tutorFeeRefund(BigDecimal.ZERO).build();
        }
        ComplaintCaseType used = caseType != null && allowed.contains(caseType) ? caseType : allowed.get(0);
        int taught = used == ComplaintCaseType.TRIAL ? 0 : sessions != null ? Math.max(0, sessions) : counted;
        Result money;
        try {
            money = calculate(cls, used, taught);
        } catch (AppException e) {
            // Thiếu học phí hoặc tỷ lệ phí của lớp: vẫn cho chọn tình huống, báo rõ lý do không tính được tiền.
            return out.caseType(used.name()).sessionsTaught(taught).warning(e.getMessage())
                    .parentRefund(BigDecimal.ZERO).tutorPayout(BigDecimal.ZERO).tutorFeeRefund(BigDecimal.ZERO).build();
        }
        return out.caseType(used.name())
                .sessionsTaught(taught)
                .parentRefund(money.parentRefund())
                .tutorPayout(money.tutorPayout())
                .tutorFeeRefund(money.tutorFeeRefund())
                .amountDue(money.paymentDue())
                .build();
    }

    // ----------------------------------------------------------------- WRITE

    /** Tạo đơn ở {@code PENDING}. Chỉ lưu đơn, lớp chưa đổi trạng thái. */
    @Transactional
    public ComplaintDetailResponse create(ComplaintCreateRequest request) {
        ActorProvider.Actor actor = actorProvider.current();
        ClassContext cls = queryRepository.loadClassContext(request.getClassId(), true)
                .orElseThrow(() -> new AppException(ErrorCode.CLASS_NOT_FOUND));
        if (queryRepository.findOpenComplaintId(cls.id(), null).isPresent()) {
            throw new AppException(ErrorCode.COMPLAINT_ALREADY_OPEN);
        }
        ComplaintTargetEvaluator.requireEligible(
                ComplaintTargetEvaluator.evaluate(stateOf(cls), request.getComplainantRole(), today()),
                request.getDesiredOutcome());

        // Số buổi: Nhân viên hỗ trợ đã chốt khi tạo đơn, hoặc hệ thống đếm theo lịch học; còn xác nhận lại với bên kia trước khi chuyển Kế toán.
        int suggestedSessions = request.getSessionsTaught() != null ? request.getSessionsTaught()
                : "ACTIVE".equalsIgnoreCase(cls.status())
                        ? sessionCounter.count(cls.id(), cls.activeFrom(), LocalDateTime.now(VN_ZONE))
                        : 0;
        if (request.getCaseType() != null && !ComplaintTargetEvaluator
                .evaluate(stateOf(cls), request.getComplainantRole(), today()).allowedCases()
                .contains(request.getCaseType())) {
            throw new AppException(ErrorCode.COMPLAINT_CASE_INVALID);
        }
        Complaint complaint = complaintRepository.saveAndFlush(Complaint.builder()
                .classId(cls.id())
                .sessionsTaught(suggestedSessions)
                .caseType(request.getCaseType())
                .classRequestId(cls.classRequestId())
                .complainantName(request.getComplainantName().trim())
                .complainantPhone(request.getComplainantPhone().trim())
                .complainantRole(request.getComplainantRole())
                .desiredOutcome(request.getDesiredOutcome())
                .complaintContent(request.getComplaintContent().trim())
                .status(ComplaintStatus.PENDING)
                .receivedBy(actor.id())
                .build());

        Map<String, Object> details = new HashMap<>();
        details.put("classId", cls.id());
        details.put("desiredOutcome", request.getDesiredOutcome());
        audit(actor, "CREATE_COMPLAINT", complaint.getId(), details);
        return getDetail(complaint.getId());
    }

    @Transactional
    public ComplaintDetailResponse update(Long id, ComplaintUpdateRequest request) {
        ActorProvider.Actor actor = actorProvider.current();
        Complaint complaint = lockWithStatus(id, ComplaintStatus.PENDING);
        requireNewFlow(complaint);
        ClassContext cls = queryRepository.loadClassContext(complaint.getClassId(), false)
                .orElseThrow(() -> new AppException(ErrorCode.CLASS_NOT_FOUND));
        ComplaintTargetEvaluator.requireEligible(
                ComplaintTargetEvaluator.evaluate(stateOf(cls), request.getComplainantRole(), createdDate(complaint)),
                request.getDesiredOutcome());

        complaint.setComplainantName(request.getComplainantName().trim());
        complaint.setComplainantPhone(request.getComplainantPhone().trim());
        complaint.setComplainantRole(request.getComplainantRole());
        complaint.setDesiredOutcome(request.getDesiredOutcome());
        complaint.setComplaintContent(request.getComplaintContent().trim());
        complaintRepository.saveAndFlush(complaint);
        audit(actor, "UPDATE_COMPLAINT", id, null);
        return getDetail(id);
    }

    /** Rút đơn: chỉ đóng đơn, lớp giữ nguyên. */
    @Transactional
    public ComplaintDetailResponse cancel(Long id) {
        ActorProvider.Actor actor = actorProvider.current();
        Complaint complaint = lockWithStatus(id, ComplaintStatus.PENDING);
        complaint.setStatus(ComplaintStatus.CANCELLED);
        complaintRepository.saveAndFlush(complaint);
        audit(actor, "CANCEL_COMPLAINT", id, null);
        return getDetail(id);
    }

    /** Từ chối đơn không đủ điều kiện, lớp giữ nguyên. */
    @Transactional
    public ComplaintDetailResponse reject(Long id, String reason) {
        ActorProvider.Actor actor = actorProvider.current();
        if (reason == null || reason.isBlank()) {
            throw new AppException(ErrorCode.COMPLAINT_RESOLUTION_REQUIRED, "Vui lòng nhập lý do từ chối.");
        }
        Complaint complaint = lockWithStatus(id, ComplaintStatus.PENDING);
        requireResponsible(actor, complaint.getClassId());
        complaint.setStatus(ComplaintStatus.REJECTED);
        complaint.setRejectReason(reason.trim());
        complaint.setResolvedBy(actor.id());
        complaint.setResolvedAt(OffsetDateTime.now());
        complaintRepository.saveAndFlush(complaint);
        audit(actor, "REJECT_COMPLAINT", id, Map.of("reason", reason.trim()));
        queryRepository.notifyUser(complaint.getReceivedBy(), "Đơn khiếu nại bị từ chối",
                "Đơn " + ComplaintQueryRepository.complaintCode(id) + " bị từ chối. Lý do: " + reason.trim(),
                "COMPLAINT", id);
        return getDetail(id);
    }

    /** Xem trước số tiền theo tình huống và số buổi đã dạy, không thay đổi dữ liệu. */
    @Transactional(readOnly = true)
    public SettlementPreviewResponse preview(Long id, ComplaintPreviewRequest request) {
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_NOT_FOUND));
        if (complaint.getStatus() != ComplaintStatus.PENDING) {
            throw new AppException(ErrorCode.COMPLAINT_INVALID_STATE);
        }
        requireNewFlow(complaint);
        ClassContext cls = queryRepository.loadClassContext(complaint.getClassId(), false)
                .orElseThrow(() -> new AppException(ErrorCode.CLASS_NOT_FOUND));
        Evaluation evaluation = ComplaintTargetEvaluator.evaluate(
                stateOf(cls), complaint.getComplainantRole(), createdDate(complaint));
        ComplaintTargetEvaluator.require(evaluation, request.getCaseType(), complaint.getDesiredOutcome());
        return toPreview(request.getCaseType(), request.getSessionsTaught(), cls,
                calculate(cls, request.getCaseType(), request.getSessionsTaught()));
    }

    /**
     * Giải quyết đơn trong một transaction: kiểm tra điều kiện, hủy lớp hoặc ghép lại, tính tiền, tạo các khoản
     * Kế toán phải chuyển. Không có khoản nào cần chuyển thì đơn đóng ngay; ngược lại chuyển sang Chờ kế toán.
     */
    @Transactional
    public ComplaintDetailResponse resolve(Long id, ResolveCommand command) {
        ActorProvider.Actor actor = actorProvider.current();
        if (command.caseType() == null) {
            throw new AppException(ErrorCode.COMPLAINT_CASE_INVALID);
        }
        if (command.sessionsTaught() == null) {
            throw new AppException(ErrorCode.COMPLAINT_SESSIONS_INVALID);
        }
        if (command.outcome() == null) {
            throw new AppException(ErrorCode.COMPLAINT_OUTCOME_REQUIRED);
        }
        List<MultipartFile> evidence = command.files() == null
                ? List.of()
                : command.files().stream().filter(f -> f != null && !f.isEmpty()).toList();
        validateEvidence(evidence);

        Complaint complaint = lockWithStatus(id, ComplaintStatus.PENDING);
        requireResponsible(actor, complaint.getClassId());
        requireNewFlow(complaint);
        ClassContext cls = queryRepository.loadClassContext(complaint.getClassId(), true)
                .orElseThrow(() -> new AppException(ErrorCode.CLASS_NOT_FOUND));
        Evaluation evaluation = ComplaintTargetEvaluator.evaluate(
                stateOf(cls), complaint.getComplainantRole(), createdDate(complaint));
        ComplaintTargetEvaluator.require(evaluation, command.caseType(), command.outcome());

        Result money = calculate(cls, command.caseType(), command.sessionsTaught());
        // Phụ huynh nhận hoàn tiền; gia sư nhận công (lớp Online) hoặc hoàn phí nhận lớp (lớp Offline).
        boolean parentNeedsBank = money.parentRefund().signum() > 0;
        boolean tutorNeedsBank = needsTutorBank(cls, money);
        if (parentNeedsBank && (command.bank() == null || !command.bank().complete())) {
            throw new AppException(ErrorCode.COMPLAINT_BANK_REQUIRED, "Vui lòng nhập đủ tài khoản nhận của phụ huynh.");
        }
        if (tutorNeedsBank && (command.tutorBank() == null || !command.tutorBank().complete())) {
            throw new AppException(ErrorCode.COMPLAINT_BANK_REQUIRED, "Vui lòng nhập đủ tài khoản nhận của gia sư.");
        }
        if (cls.online() && cls.parentPaymentId() != null
                && "PAID".equals(settlementRepository.findPayoutStatus(cls.parentPaymentId()).orElse(null))) {
            throw new AppException(ErrorCode.COMPLAINT_PAYOUT_ALREADY_PAID);
        }

        String note = command.resolution() == null ? "" : command.resolution().trim();
        closeClass(complaint, cls, command.outcome(), "Giải quyết khiếu nại "
                + ComplaintQueryRepository.complaintCode(id) + (note.isEmpty() ? "" : ": " + note));

        Refund refund = applyMoney(complaint, cls, money, command.bank(), command.tutorBank(), actor);
        // Công gia sư chỉ được ghi khi phụ huynh đã đóng học phí (xem applyMoney); không thì không có gì để Kế toán chuyển.
        boolean payoutCreated = cls.online() && cls.parentPaymentId() != null && cls.parentPaid()
                && money.tutorPayout().signum() > 0;
        boolean awaitsAccountant = refund != null || payoutCreated;

        complaint.setCaseType(command.caseType());
        complaint.setSessionsTaught(command.sessionsTaught());
        complaint.setRequestOutcome(command.outcome());
        complaint.setResolution(note.isEmpty() ? null : note);
        if (awaitsAccountant) {
            complaint.setStatus(ComplaintStatus.PROCESSING);
        } else {
            complaint.setStatus(ComplaintStatus.RESOLVED);
            complaint.setResolvedBy(actor.id());
            complaint.setResolvedAt(OffsetDateTime.now());
        }

        List<String> uploaded = new ArrayList<>();
        try {
            for (MultipartFile file : evidence) {
                String url = storageService.uploadFile(EVIDENCE_FOLDER, file);
                uploaded.add(url);
                attachmentRepository.save(ComplaintAttachment.builder()
                        .complaintId(id)
                        .fileUrl(url)
                        .fileName(file.getOriginalFilename())
                        .uploadedBy(actor.id())
                        .build());
            }
            complaintRepository.saveAndFlush(complaint);
        } catch (RuntimeException e) {
            deleteQuietly(uploaded);
            throw e;
        }

        Map<String, Object> details = new LinkedHashMap<>();
        details.put("classId", cls.id());
        details.put("caseType", command.caseType());
        details.put("sessionsTaught", command.sessionsTaught());
        details.put("outcome", command.outcome());
        details.put("parentRefund", money.parentRefund());
        details.put("tutorPayout", money.tutorPayout());
        details.put("paymentDue", money.paymentDue());
        details.put("tutorFeeRefund", money.tutorFeeRefund());
        details.put("attachments", uploaded.size());
        audit(actor, "RESOLVE_COMPLAINT", id, details);

        if (awaitsAccountant) {
            queryRepository.notifyRole(UserRole.ACCOUNTANT.name(), "Có khoản cần chuyển theo khiếu nại",
                    "Đơn " + ComplaintQueryRepository.complaintCode(id) + " đã được Nhân viên hỗ trợ xử lý, cần Kế toán chuyển tiền.",
                    refund != null ? "REFUND" : "COMPLAINT", refund != null ? refund.getId() : id);
        }
        return getDetail(id);
    }

    /** Lớp khác của gia sư bị khóa, hiện trong hộp xác nhận. */
    @Transactional(readOnly = true)
    public List<TutorClassLineResponse> tutorOtherClasses(Long id) {
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_NOT_FOUND));
        ClassContext cls = queryRepository.loadClassContext(complaint.getClassId(), false)
                .orElseThrow(() -> new AppException(ErrorCode.CLASS_NOT_FOUND));
        return cls.tutorId() == null ? List.of() : settlementRepository.findOtherOpenClasses(cls.tutorId(), cls.id());
    }

    /** Khóa tài khoản gia sư bỏ lớp. Chỉ áp dụng cho đơn "Gia sư bỏ lớp" đã được giải quyết. */
    @Transactional
    public ComplaintDetailResponse lockTutor(Long id) {
        ActorProvider.Actor actor = actorProvider.current();
        Complaint complaint = complaintRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_NOT_FOUND));
        if (complaint.getCaseType() != ComplaintCaseType.TUTOR_ABANDONED) {
            throw new AppException(ErrorCode.COMPLAINT_CASE_INVALID, "Chỉ khóa gia sư với đơn Gia sư bỏ lớp.");
        }
        if (complaint.getStatus() == ComplaintStatus.PENDING || complaint.getStatus() == ComplaintStatus.REJECTED
                || complaint.getStatus() == ComplaintStatus.CANCELLED) {
            throw new AppException(ErrorCode.COMPLAINT_INVALID_STATE);
        }
        ClassContext cls = queryRepository.loadClassContext(complaint.getClassId(), false)
                .orElseThrow(() -> new AppException(ErrorCode.CLASS_NOT_FOUND));
        if (cls.tutorId() == null) {
            throw new AppException(ErrorCode.CLASS_NOT_FOUND);
        }
        settlementRepository.lockTutor(cls.tutorId());
        audit(actor, "LOCK_TUTOR_BY_COMPLAINT", id, Map.of("tutorId", cls.tutorId()));
        return getDetail(id);
    }

    /** Nhân viên hỗ trợ sửa thông tin nhận tiền khi Kế toán trả lại, đơn quay về Chờ kế toán. */
    @Transactional
    public ComplaintDetailResponse updateTransferInfo(Long id, TransferInfoRequest request) {
        ActorProvider.Actor actor = actorProvider.current();
        Complaint complaint = lockWithStatus(id, ComplaintStatus.NEEDS_INFO);
        Refund rejected = queryRepository.findLatestRefundId(id)
                .flatMap(refundRepository::findById)
                .filter(r -> r.getStatus() == RefundStatus.REJECTED)
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_INVALID_STATE));
        Refund resubmitted = newTransfer(complaint, rejected.getPaymentId(), rejected.getTransferType(),
                rejected.getRequestedAmount(),
                new BankInfo(request.getRecipientName(), request.getBankName(), request.getBankAccountNumber()), actor);
        complaint.setStatus(ComplaintStatus.PROCESSING);
        complaintRepository.saveAndFlush(complaint);
        audit(actor, "UPDATE_TRANSFER_INFO", id, Map.of("refundId", resubmitted.getId()));
        queryRepository.notifyRole(UserRole.ACCOUNTANT.name(), "Khoản chuyển đã được bổ sung thông tin",
                "Đơn " + ComplaintQueryRepository.complaintCode(id) + " đã sửa thông tin nhận tiền, cần Kế toán chuyển.",
                "REFUND", resubmitted.getId());
        return getDetail(id);
    }

    // ---------------------------------------------------------------- HELPER

    /** Hủy lớp hoặc ghép lại gia sư theo lớp có đơn "lớp cần gia sư" hoặc lớp tạo từ nhắn tin. */
    private void closeClass(Complaint complaint, ClassContext cls, RequestOutcome outcome, String reason) {
        if (cls.classRequestId() == null) {
            classRequestService.cancelDirectClassForComplaint(cls.id(), reason, actorProvider.currentHttpRequest());
        } else if (outcome == RequestOutcome.CANCELLED) {
            classRequestService.cancelForComplaint(cls.classRequestId(), reason, actorProvider.currentHttpRequest());
        } else {
            classRequestService.rematchClass(cls.classRequestId(), reason, true, actorProvider.currentHttpRequest());
        }
    }

    /**
     * Ghi các khoản tiền phát sinh. Trả về khoản Kế toán phải chuyển cho phụ huynh hoặc gia sư,
     * null nếu không có. Công gia sư lớp Online ghi vào bảng chi công.
     */
    private Refund applyMoney(Complaint complaint, ClassContext cls, Result money, BankInfo parentBank,
            BankInfo tutorBank, ActorProvider.Actor actor) {
        if (cls.online()) {
            if (cls.parentPaymentId() == null) {
                return null;
            }
            if (!cls.parentPaid()) {
                // Chưa đóng: sửa học phí về đúng số thực tế (0 thì hủy khoản thu) và công gia sư theo đó.
                // Công gia sư chưa gắn với đơn vì chưa có gì để Kế toán chuyển.
                settlementRepository.setPendingPayoutAmount(cls.parentPaymentId(), money.tutorPayout());
                setUnpaidPayment(cls, cls.parentPaymentId(), money.paymentDue());
                return null;
            }
            BigDecimal paid = cls.parentPaymentAmount() == null ? BigDecimal.ZERO : cls.parentPaymentAmount();
            if (money.parentRefund().compareTo(paid) > 0) {
                throw new AppException(ErrorCode.REFUND_AMOUNT_EXCEEDED);
            }
            settlementRepository.setComplaintPayout(
                    cls.parentPaymentId(), money.tutorPayout(), complaint.getId(), tutorBank);
            return money.parentRefund().signum() > 0
                    ? newTransfer(complaint, cls.parentPaymentId(), TransferType.PARENT_REFUND, money.parentRefund(),
                            parentBank, actor)
                    : null;
        }

        // Offline: phí nhận lớp của gia sư được tính lại theo số buổi thực tế.
        if (cls.tutorPaymentId() == null || "TRIAL".equalsIgnoreCase(cls.status())) {
            return null;
        }
        if (cls.tutorFeePaid()) {
            return money.tutorFeeRefund().signum() > 0
                    ? newTransfer(complaint, cls.tutorPaymentId(), TransferType.TUTOR_FEE_REFUND,
                            money.tutorFeeRefund(), tutorBank, actor)
                    : null;
        }
        setUnpaidPayment(cls, cls.tutorPaymentId(), money.paymentDue());
        return null;
    }

    /** Khoản thu chưa đóng: đổi về số đã tính lại, bằng 0 thì hủy khoản thu của lớp. */
    private void setUnpaidPayment(ClassContext cls, Long paymentId, BigDecimal due) {
        if (due != null && due.signum() > 0) {
            settlementRepository.setUnpaidPaymentAmount(paymentId, due);
        } else {
            paymentService.cancelDraftPayment(cls.id());
        }
    }

    /** Có khoản tiền Kế toán chuyển cho gia sư nên cần tài khoản nhận: công (Online đã đóng) hoặc hoàn phí. */
    private static boolean needsTutorBank(ClassContext cls, Result money) {
        if (cls.online()) {
            return cls.parentPaymentId() != null && cls.parentPaid() && money.tutorPayout().signum() > 0;
        }
        return money.tutorFeeRefund().signum() > 0;
    }

    private Refund newTransfer(Complaint complaint, Long paymentId, TransferType type, BigDecimal amount,
            BankInfo bank, ActorProvider.Actor actor) {
        return refundRepository.saveAndFlush(Refund.builder()
                .complaintId(complaint.getId())
                .paymentId(paymentId)
                .transferType(type)
                .requestedAmount(amount)
                .recipientName(bank.recipientName().trim())
                .bankName(bank.bankName().trim())
                .bankAccountNumber(bank.bankAccountNumber().trim())
                .status(RefundStatus.PENDING)
                .requestedBy(actor.id())
                .build());
    }

    private static BigDecimal feeOf(ClassContext cls) {
        return cls.feePercentage() != null ? cls.feePercentage() : cls.tutorFeePercentage();
    }

    private Result calculate(ClassContext cls, ComplaintCaseType caseType, int sessionsTaught) {
        if (caseType == ComplaintCaseType.TRIAL) {
            return SettlementCalculator.calculate(new Input(
                    cls.online(), caseType, 0, BigDecimal.ZERO, BigDecimal.ZERO, null, false));
        }
        boolean hasPayment = cls.online() ? cls.parentPaymentId() != null : cls.tutorPaymentId() != null;
        if (!hasPayment) {
            // Lớp chưa có khoản thu nào: không có tiền để hoàn hay chi.
            return new Result(BigDecimal.ZERO, BigDecimal.ZERO, null, BigDecimal.ZERO);
        }
        BigDecimal fee = feeOf(cls);
        if (cls.pricePerSession() == null || fee == null) {
            throw new AppException(ErrorCode.COMPLAINT_CASE_INVALID,
                    "Lớp chưa có đủ học phí mỗi buổi hoặc tỷ lệ phí để tính tiền.");
        }
        BigDecimal amount = !hasPayment ? null
                : cls.online() ? cls.parentPaymentAmount() : cls.tutorPaymentAmount();
        boolean paid = cls.online() ? cls.parentPaid() : cls.tutorFeePaid();
        return SettlementCalculator.calculate(new Input(
                cls.online(), caseType, sessionsTaught, cls.pricePerSession(), fee,
                hasPayment && amount == null ? BigDecimal.ZERO : amount, paid));
    }

    private static SettlementPreviewResponse toPreview(
            ComplaintCaseType caseType, int sessionsTaught, ClassContext cls, Result r) {
        boolean parent = r.parentRefund().signum() > 0;
        return SettlementPreviewResponse.builder()
                .caseType(caseType.name())
                .sessionsTaught(sessionsTaught)
                .feePercentage(feeOf(cls))
                .firstMonthSessions(cls.sessionsPerWeek() == null ? 0
                        : SettlementCalculator.firstMonthSessions(cls.sessionsPerWeek()))
                .parentRefund(r.parentRefund())
                .tutorPayout(r.tutorPayout())
                .tutorFeeDue(!cls.online() && r.paymentDue() != null ? r.paymentDue() : BigDecimal.ZERO)
                .tutorFeeRefund(r.tutorFeeRefund())
                .needsParentAccount(parent)
                .needsTutorAccount(needsTutorBank(cls, r))
                .build();
    }

    /** Nhân viên hỗ trợ phụ trách lớp hoặc Admin mới giải quyết / từ chối đơn; lớp chưa có người phụ trách thì ai cũng được. */
    private void requireResponsible(ActorProvider.Actor actor, Long classId) {
        if (!canHandle(actor, classId)) {
            throw new AppException(ErrorCode.COMPLAINT_NOT_RESPONSIBLE);
        }
    }

    private boolean canHandle(ActorProvider.Actor actor, Long classId) {
        if (actor.role() != null && actor.role().toUpperCase().contains("ADMIN")) {
            return true;
        }
        return queryRepository.findResponsibleStaff(classId)
                .map(owner -> owner.id().equals(actor.id()))
                .orElse(true);
    }

    private ComplaintTargetResponse buildTarget(ComplaintResponse complaint) {
        ClassContext cls = queryRepository.loadClassContext(complaint.getClassId(), false).orElse(null);
        if (cls == null) {
            return null;
        }
        ComplainantRole role = ComplainantRole.valueOf(complaint.getComplainantRole());
        Evaluation evaluation = ComplaintTargetEvaluator.evaluate(
                stateOf(cls), role, complaint.getCreatedAt().atZoneSameInstant(VN_ZONE).toLocalDate());
        Integer perWeek = cls.sessionsPerWeek();
        Optional<ComplaintQueryRepository.ResponsibleStaff> owner = queryRepository.findResponsibleStaff(cls.id());
        Optional<ComplaintQueryRepository.TutorBank> tutorBank = queryRepository.findTutorBank(cls.tutorId());
        return ComplaintTargetResponse.builder()
                .classId(cls.id())
                .className(cls.className())
                .classStatus(cls.status())
                .teachingMode(cls.teachingMode())
                .online(cls.online())
                .classRequestId(cls.classRequestId())
                .responsibleStaffId(owner.map(o -> o.id()).orElse(null))
                .responsibleStaffName(owner.map(o -> o.fullName()).orElse(null))
                .canHandle(canHandle(actorProvider.current(), cls.id()))
                .tutorAccountName(tutorBank.map(b -> b.accountName()).orElse(null))
                .tutorBankName(tutorBank.map(b -> b.bankName()).orElse(null))
                .tutorAccountNumber(tutorBank.map(b -> b.accountNumber()).orElse(null))
                .requestCode(complaint.getRequestCode())
                .studentName(cls.studentName())
                .parentName(cls.parentName())
                .parentPhone(cls.parentPhone())
                .tutorId(cls.tutorId())
                .tutorName(cls.tutorName())
                .tutorLocked(settlementRepository.isTutorLocked(cls.tutorId()))
                .activeFrom(cls.activeFrom())
                .windowEnd(ComplaintTargetEvaluator.windowEnd(cls.activeFrom()))
                .windowExpired(evaluation.windowExpired())
                .sessionsPerWeek(perWeek)
                .pricePerSession(cls.pricePerSession())
                .feePercentage(cls.feePercentage() != null ? cls.feePercentage() : cls.tutorFeePercentage())
                .firstMonthSessions(perWeek == null ? null : SettlementCalculator.firstMonthSessions(perWeek))
                .loggedSessions(queryRepository.countLoggedSessions(cls.id()))
                .parentPaymentStatus(cls.parentPaymentStatus())
                .tutorFeeStatus(cls.tutorPaymentStatus())
                .tutorFeeAmount(cls.tutorPaymentAmount())
                .allowedCases(evaluation.allowedCases().stream().map(Enum::name).toList())
                .allowedOutcomes(evaluation.allowedOutcomes().stream().map(Enum::name).toList())
                .build();
    }

    private static ClassState stateOf(ClassContext cls) {
        return new ClassState(
                cls.status(), cls.online(), cls.activeFrom(), cls.classRequestId() != null, cls.parentPaid());
    }

    private Complaint lockWithStatus(Long id, ComplaintStatus expected) {
        Complaint complaint = complaintRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_NOT_FOUND));
        if (complaint.getStatus() != expected) {
            throw new AppException(ErrorCode.COMPLAINT_INVALID_STATE);
        }
        return complaint;
    }

    /** Đơn theo luồng cũ (không có mong muốn) chỉ để xem, rút hoặc từ chối. */
    private static void requireNewFlow(Complaint complaint) {
        if (complaint.getDesiredOutcome() == null || complaint.getClassId() == null) {
            throw new AppException(ErrorCode.COMPLAINT_TYPE_MISMATCH);
        }
    }

    private static LocalDate createdDate(Complaint complaint) {
        return complaint.getCreatedAt().atZoneSameInstant(VN_ZONE).toLocalDate();
    }

    private static LocalDate today() {
        return LocalDate.now(VN_ZONE);
    }

    private static boolean notBlank(String value) {
        return value != null && !value.isBlank();
    }

    private void validateEvidence(List<MultipartFile> files) {
        if (files.size() > MAX_EVIDENCE_FILES) {
            throw new AppException(ErrorCode.COMPLAINT_TOO_MANY_FILES);
        }
        for (MultipartFile file : files) {
            if (file.getSize() > fileProperties.getProofMaxBytes()) {
                throw new AppException(ErrorCode.FILE_TOO_LARGE);
            }
            String contentType = file.getContentType();
            if (contentType == null || !fileProperties.getProofAllowedTypes().contains(contentType)) {
                throw new AppException(ErrorCode.FILE_INVALID_TYPE);
            }
        }
    }

    private String presign(String keyOrUrl) {
        if (keyOrUrl == null) {
            return null;
        }
        try {
            return storageService.presignedUrl(keyOrUrl, Duration.ofSeconds(fileProperties.getProofLinkTtlSeconds()));
        } catch (RuntimeException e) {
            log.warn("Không tạo được link xem tệp {}: {}", keyOrUrl, e.getMessage());
            return keyOrUrl;
        }
    }

    private void deleteQuietly(List<String> urls) {
        for (String url : urls) {
            try {
                storageService.deleteFile(url);
            } catch (RuntimeException e) {
                log.warn("Không xóa được tệp minh chứng {}: {}", url, e.getMessage());
            }
        }
    }

    private void audit(ActorProvider.Actor actor, String action, Long complaintId, Object details) {
        auditLogService.log(actor.id(), action, ENTITY_TYPE, complaintId, details, actorProvider.currentHttpRequest());
    }
}
