package com.mycompany.englishtutor.module.complaint.service;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.complaint.api.response.RefundResponse;
import com.mycompany.englishtutor.module.complaint.domain.AbnormalTransaction;
import com.mycompany.englishtutor.module.complaint.domain.Complaint;
import com.mycompany.englishtutor.module.complaint.domain.Refund;
import com.mycompany.englishtutor.module.complaint.domain.enums.AbnormalStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.RefundStatus;
import com.mycompany.englishtutor.module.complaint.repository.AbnormalTransactionQueryRepository;
import com.mycompany.englishtutor.module.complaint.repository.AbnormalTransactionRepository;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintQueryRepository;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintRepository;
import com.mycompany.englishtutor.module.complaint.repository.RefundRepository;
import com.mycompany.englishtutor.module.payment.config.PaymentProperties;
import com.mycompany.englishtutor.module.payment.domain.Payment;
import com.mycompany.englishtutor.module.payment.repository.PaymentRepository;
import com.mycompany.englishtutor.module.tutor.service.StorageService;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

/**
 * Kế toán xử lý yêu cầu hoàn tiền (FR-43, UC-ACC-04, UC-ADM-18): chi tiền kèm biên lai hoặc từ chối kèm lý do.
 * Trạng thái khiếu nại đổi cùng transaction: hoàn xong {@code RESOLVED}, từ chối về {@code PENDING}.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class RefundService {

    static final String ENTITY_TYPE = "REFUND";
    static final String PROOF_FOLDER = "refunds/proofs";

    RefundRepository refundRepository;
    ComplaintRepository complaintRepository;
    PaymentRepository paymentRepository;
    ComplaintQueryRepository queryRepository;
    ComplaintSettlementCloser settlementCloser;
    StorageService storageService;
    PaymentProperties fileProperties;
    AuditLogService auditLogService;
    ActorProvider actorProvider;
    AbnormalTransactionRepository abnormalRepository;

    /** Danh sách khoản chuyển theo tab trạng thái (PENDING/PAID/REJECTED); trang >= 0, kích thước 1..100. */
    @Transactional(readOnly = true)
    public PageResponse<RefundResponse> search(RefundStatus tab, int page, int size) {
        return queryRepository.searchRefunds(tab, Math.max(0, page), Math.max(1, Math.min(size, 100)));
    }

    /** Số khoản theo từng trạng thái, hiện trên các tab. */
    @Transactional(readOnly = true)
    public Map<String, Long> counts() {
        return queryRepository.countRefundsByStatus();
    }

    /** Chi tiết một khoản chuyển; link biên lai được ký tạm thời vì file nằm ở MinIO (ký lỗi chỉ ghi log). */
    @Transactional(readOnly = true)
    public RefundResponse getDetail(Long id) {
        RefundResponse response = queryRepository.findRefund(id)
                .orElseThrow(() -> new AppException(ErrorCode.REFUND_NOT_FOUND));
        if (response.getProofUrl() != null) {
            try {
                response.setProofUrl(storageService.presignedUrl(
                        response.getProofUrl(), Duration.ofSeconds(fileProperties.getProofLinkTtlSeconds())));
            } catch (RuntimeException e) {
                log.warn("Không tạo được link biên lai hoàn tiền #{}: {}", id, e.getMessage());
            }
        }
        return response;
    }

    /**
     * Kế toán đã chuyển khoản đúng số hệ thống đã tính, nộp biên lai và xác nhận: {@code PENDING → PAID}.
     * Hết khoản phải chuyển thì đơn tự đóng.
     */
    @Transactional
    public RefundResponse pay(Long id, MultipartFile file) {
        // Bước 1: kiểm tra biên lai TRƯỚC khi khóa bất cứ dòng nào: bắt buộc có file, đúng dung lượng và đúng loại (ảnh/PDF).
        ActorProvider.Actor actor = actorProvider.current();
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.REFUND_PROOF_REQUIRED);
        }
        if (file.getSize() > fileProperties.getProofMaxBytes()) {
            throw new AppException(ErrorCode.FILE_TOO_LARGE);
        }
        if (file.getContentType() == null || !fileProperties.getProofAllowedTypes().contains(file.getContentType())) {
            throw new AppException(ErrorCode.FILE_INVALID_TYPE);
        }

        // Bước 2: khóa khoản chuyển và bắt buộc còn PENDING; nguyên tắc "bốn mắt": người chuyển phải khác người yêu cầu.
        // Thứ tự khóa refund → complaint → payment, giống reject, để tránh deadlock.
        Refund refund = lockPending(id);
        requireDifferentActor(refund, actor);
        // Khoản chuyển của đơn giao dịch bất thường đi nhánh riêng (không có khoản phí để đối soát).
        if (refund.getAbnormalTransactionId() != null) {
            return payAbnormal(refund, file, actor);
        }
        Complaint complaint = complaintRepository.findByIdForUpdate(refund.getComplaintId())
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_NOT_FOUND));
        Payment payment = paymentRepository.findByIdForUpdate(refund.getPaymentId())
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));

        // Bước 3: chặn hoàn vượt quá số trung tâm đã thu: còn lại = số khoản phí đã nhận - tổng các khoản đã hoàn (PAID) khác.
        BigDecimal remaining = remaining(payment, queryRepository.sumPaidRefunds(payment.getId(), refund.getId()));
        BigDecimal approvedAmount = refund.getRequestedAmount();
        if (approvedAmount.compareTo(remaining) > 0) {
            throw new AppException(ErrorCode.REFUND_AMOUNT_EXCEEDED,
                    "Số tiền hoàn (" + formatVnd(approvedAmount)
                            + ") vượt quá giới hạn tiền trung tâm đã thu của lớp này (còn lại: "
                            + formatVnd(remaining) + ").");
        }

        // Bước 4: đưa biên lai lên MinIO (ngoài giao dịch DB) rồi ghi PENDING -> PAID kèm số tiền duyệt, biên lai, người và giờ xử lý;
        // closeIfSettled đóng đơn khiếu nại (RESOLVED) khi không còn khoản nào chờ chuyển. DB lỗi thì xóa biên lai vừa tải để khỏi mồ côi.
        String proofUrl = storageService.uploadFile(PROOF_FOLDER, file);
        try {
            OffsetDateTime now = OffsetDateTime.now();
            refund.setStatus(RefundStatus.PAID);
            refund.setApprovedAmount(approvedAmount);
            refund.setProofUrl(proofUrl);
            refund.setProcessedBy(actor.id());
            refund.setProcessedAt(now);
            refundRepository.saveAndFlush(refund);
            settlementCloser.closeIfSettled(complaint.getId(), actor.id());
        } catch (RuntimeException e) {
            try {
                storageService.deleteFile(proofUrl);
            } catch (RuntimeException deleteError) {
                log.warn("Không xóa được biên lai hoàn tiền {}: {}", proofUrl, deleteError.getMessage());
            }
            throw e;
        }

        // Bước 5: ghi audit PAY_REFUND rồi báo: người tiếp nhận đơn, người yêu cầu (nếu khác) và bên được hoàn
        // (gia sư nếu người khiếu nại là gia sư, còn lại là học sinh/phụ huynh).
        Map<String, Object> details = new LinkedHashMap<>();
        details.put("complaintId", complaint.getId());
        details.put("paymentId", payment.getId());
        details.put("requestedAmount", refund.getRequestedAmount());
        details.put("approvedAmount", approvedAmount);
        audit(actor, "PAY_REFUND", id, details);

        String content = "Khiếu nại " + ComplaintQueryRepository.complaintCode(complaint.getId()) + " đã được hoàn "
                + formatVnd(approvedAmount) + " qua ngân hàng " + refund.getBankName() + ".";
        queryRepository.notifyUser(complaint.getReceivedBy(), "Đã hoàn tiền khiếu nại", content,
                "COMPLAINT", complaint.getId());
        if (!complaint.getReceivedBy().equals(refund.getRequestedBy())) {
            queryRepository.notifyUser(refund.getRequestedBy(), "Đã hoàn tiền khiếu nại", content,
                    "COMPLAINT", complaint.getId());
        }
        queryRepository.loadClassContext(complaint.getClassId(), false).ifPresent(cl -> queryRepository.notifyUser(
                complaint.getComplainantRole() == ComplainantRole.TUTOR ? cl.tutorId() : cl.studentId(),
                "Trung tâm đã hoàn tiền",
                "Trung tâm đã hoàn " + formatVnd(approvedAmount) + " vào tài khoản " + refund.getBankName()
                        + " theo khiếu nại của bạn.",
                "COMPLAINT", complaint.getId()));
        return getDetail(id);
    }

    /** Kế toán trả lại kèm lý do (sai thông tin nhận tiền...): refund {@code REJECTED}, đơn sang {@code NEEDS_INFO}. */
    @Transactional
    public RefundResponse reject(Long id, String reason) {
        // Bước 1: bắt buộc có lý do; khóa khoản chuyển (phải PENDING) và áp dụng quy tắc người xử lý khác người yêu cầu.
        ActorProvider.Actor actor = actorProvider.current();
        if (reason == null || reason.isBlank()) {
            throw new AppException(ErrorCode.REFUND_REJECT_REASON_REQUIRED);
        }
        Refund refund = lockPending(id);
        requireDifferentActor(refund, actor);
        if (refund.getAbnormalTransactionId() != null) {
            return rejectAbnormal(refund, reason.trim(), actor);
        }
        // Bước 2: khóa đơn khiếu nại, đánh dấu khoản chuyển REJECTED kèm lý do, người và giờ xử lý.
        Complaint complaint = complaintRepository.findByIdForUpdate(refund.getComplaintId())
                .orElseThrow(() -> new AppException(ErrorCode.COMPLAINT_NOT_FOUND));

        refund.setStatus(RefundStatus.REJECTED);
        refund.setRejectReason(reason.trim());
        refund.setProcessedBy(actor.id());
        refund.setProcessedAt(OffsetDateTime.now());
        refundRepository.saveAndFlush(refund);

        // Bước 3: đơn PROCESSING -> NEEDS_INFO để nhân viên hỗ trợ bổ sung thông tin nhận tiền (C3: updateTransferInfo).
        if (complaint.getStatus() == ComplaintStatus.PROCESSING) {
            complaint.setStatus(ComplaintStatus.NEEDS_INFO);
            complaintRepository.saveAndFlush(complaint);
        }

        // Bước 4: ghi audit REJECT_REFUND và báo người đã yêu cầu chuyển kèm lý do.
        audit(actor, "REJECT_REFUND", id, Map.of("complaintId", complaint.getId(), "reason", reason.trim()));
        queryRepository.notifyUser(refund.getRequestedBy(), "Kế toán trả lại khoản chuyển",
                "Đơn " + ComplaintQueryRepository.complaintCode(complaint.getId())
                        + " bị Kế toán trả lại, cần bổ sung thông tin. Lý do: " + reason.trim(),
                "COMPLAINT", complaint.getId());
        return getDetail(id);
    }

    // ------------------------------------------------- GIAO DỊCH BẤT THƯỜNG

    /** Hoàn tiền đơn giao dịch bất thường: không có khoản phí để đối soát, đơn chuyển {@code REFUNDED}. */
    private RefundResponse payAbnormal(Refund refund, MultipartFile file, ActorProvider.Actor actor) {
        // Khóa đơn bất thường; tải biên lai; khoản chuyển PENDING -> PAID, đơn AWAITING_REFUND -> REFUNDED (cùng giao dịch);
        // DB lỗi thì xóa biên lai; cuối cùng audit + báo người lập đơn.
        AbnormalTransaction item = lockAbnormal(refund);
        String proofUrl = storageService.uploadFile(PROOF_FOLDER, file);
        try {
            refund.setStatus(RefundStatus.PAID);
            refund.setApprovedAmount(refund.getRequestedAmount());
            refund.setProofUrl(proofUrl);
            refund.setProcessedBy(actor.id());
            refund.setProcessedAt(OffsetDateTime.now());
            refundRepository.saveAndFlush(refund);
            item.setStatus(AbnormalStatus.REFUNDED);
            abnormalRepository.saveAndFlush(item);
        } catch (RuntimeException e) {
            try {
                storageService.deleteFile(proofUrl);
            } catch (RuntimeException deleteError) {
                log.warn("Không xóa được biên lai hoàn tiền {}: {}", proofUrl, deleteError.getMessage());
            }
            throw e;
        }
        audit(actor, "PAY_REFUND", refund.getId(), Map.of(
                "abnormalTransactionId", item.getId(), "approvedAmount", refund.getApprovedAmount()));
        queryRepository.notifyUser(item.getCreatedBy(), "Đã hoàn tiền giao dịch bất thường",
                "Đơn " + AbnormalTransactionQueryRepository.code(item.getId()) + " đã được hoàn "
                        + formatVnd(refund.getApprovedAmount()) + " qua ngân hàng " + refund.getBankName() + ".",
                AbnormalTransactionService.ENTITY_TYPE, item.getId());
        return getDetail(refund.getId());
    }

    /** Kế toán trả lại khoản chuyển của đơn bất thường: khoản REJECTED, đơn bất thường sang NEEDS_INFO để người lập đơn bổ sung. */
    private RefundResponse rejectAbnormal(Refund refund, String reason, ActorProvider.Actor actor) {
        AbnormalTransaction item = lockAbnormal(refund);
        refund.setStatus(RefundStatus.REJECTED);
        refund.setRejectReason(reason);
        refund.setProcessedBy(actor.id());
        refund.setProcessedAt(OffsetDateTime.now());
        refundRepository.saveAndFlush(refund);
        item.setStatus(AbnormalStatus.NEEDS_INFO);
        abnormalRepository.saveAndFlush(item);

        audit(actor, "REJECT_REFUND", refund.getId(), Map.of("abnormalTransactionId", item.getId(), "reason", reason));
        queryRepository.notifyUser(item.getCreatedBy(), "Kế toán trả lại khoản chuyển",
                "Đơn " + AbnormalTransactionQueryRepository.code(item.getId())
                        + " cần bổ sung thông tin. Lý do: " + reason,
                AbnormalTransactionService.ENTITY_TYPE, item.getId());
        return getDetail(refund.getId());
    }

    /** Khóa dòng đơn giao dịch bất thường gắn với khoản chuyển (SELECT ... FOR UPDATE). */
    private AbnormalTransaction lockAbnormal(Refund refund) {
        return abnormalRepository.findByIdForUpdate(refund.getAbnormalTransactionId())
                .orElseThrow(() -> new AppException(ErrorCode.ABNORMAL_NOT_FOUND));
    }

    // ---------------------------------------------------------------- HELPER

    /** Số còn có thể hoàn từ một khoản phí: số thực nhận trừ tổng đã hoàn. */
    static BigDecimal remaining(Payment payment, BigDecimal paidRefunds) {
        BigDecimal received = payment.getAmount() != null ? payment.getAmount() : BigDecimal.ZERO;
        BigDecimal paid = paidRefunds == null ? BigDecimal.ZERO : paidRefunds;
        return received.subtract(paid).max(BigDecimal.ZERO);
    }

    /** Định dạng tiền Việt cho thông báo: 1500000 -> "1.500.000₫". */
    static String formatVnd(BigDecimal amount) {
        if (amount == null) {
            return "0₫";
        }
        return String.format("%,d", amount.longValue()).replace(',', '.') + "₫";
    }

    /** Khóa dòng khoản chuyển; chỉ PENDING mới xử lý được, đã PAID/REJECTED thì REFUND_INVALID_STATE (409): chặn bấm hai lần. */
    private Refund lockPending(Long id) {
        Refund refund = refundRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new AppException(ErrorCode.REFUND_NOT_FOUND));
        if (refund.getStatus() != RefundStatus.PENDING) {
            throw new AppException(ErrorCode.REFUND_INVALID_STATE);
        }
        return refund;
    }

    /** Bốn mắt: người chuyển/từ chối không được là người đã yêu cầu chuyển (REFUND_SAME_ACTOR); DB cũng có ràng buộc chk_*_separation_of_duties. */
    private static void requireDifferentActor(Refund refund, ActorProvider.Actor actor) {
        if (actor.id().equals(refund.getRequestedBy())) {
            throw new AppException(ErrorCode.REFUND_SAME_ACTOR);
        }
    }

    /** Ghi nhật ký audit cho khoản chuyển (loại thực thể REFUND). */
    private void audit(ActorProvider.Actor actor, String action, Long refundId, Object details) {
        auditLogService.log(actor.id(), action, ENTITY_TYPE, refundId, details, actorProvider.currentHttpRequest());
    }
}
