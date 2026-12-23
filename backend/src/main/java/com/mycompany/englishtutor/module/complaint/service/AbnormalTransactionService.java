package com.mycompany.englishtutor.module.complaint.service;

import java.time.Duration;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.complaint.api.request.AbnormalCreateRequest;
import com.mycompany.englishtutor.module.complaint.api.request.TransferInfoRequest;
import com.mycompany.englishtutor.module.complaint.api.response.AbnormalClassResponse;
import com.mycompany.englishtutor.module.complaint.api.response.AbnormalResponse;
import com.mycompany.englishtutor.module.complaint.domain.AbnormalTransaction;
import com.mycompany.englishtutor.module.complaint.domain.Refund;
import com.mycompany.englishtutor.module.complaint.domain.enums.AbnormalStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;
import com.mycompany.englishtutor.module.complaint.domain.enums.RefundStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.TransferType;
import com.mycompany.englishtutor.module.complaint.repository.AbnormalTransactionQueryRepository;
import com.mycompany.englishtutor.module.complaint.repository.AbnormalTransactionRepository;
import com.mycompany.englishtutor.module.complaint.repository.ComplaintQueryRepository;
import com.mycompany.englishtutor.module.complaint.repository.RefundRepository;
import com.mycompany.englishtutor.module.payment.config.PaymentProperties;
import com.mycompany.englishtutor.module.tutor.service.StorageService;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.extern.slf4j.Slf4j;

/**
 * Đơn giao dịch bất thường: Nhân viên hỗ trợ gửi, Kế toán xác minh kèm ảnh hoặc từ chối.
 * Xác nhận thì sinh khoản {@code ABNORMAL_REFUND} để Kế toán chuyển ở trang Hoàn tiền.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
public class AbnormalTransactionService {

    static final String ENTITY_TYPE = "ABNORMAL_TRANSACTION";
    static final String PROOF_FOLDER = "abnormal/proofs";
    static final int MIN_PHONE_DIGITS = 4;

    AbnormalTransactionRepository repository;
    AbnormalTransactionQueryRepository queryRepository;
    ComplaintQueryRepository notifications;
    RefundRepository refundRepository;
    StorageService storageService;
    PaymentProperties fileProperties;
    AuditLogService auditLogService;
    ActorProvider actorProvider;

    /** Gợi ý lớp theo SĐT người liên hệ: chỉ tìm khi gõ từ 4 chữ số trở lên (tránh quét cả bảng), bỏ ký tự không phải số. */
    @Transactional(readOnly = true)
    public List<AbnormalClassResponse> findClasses(String phone) {
        String digits = phone == null ? "" : phone.replaceAll("\\D", "");
        return digits.length() < MIN_PHONE_DIGITS ? List.of() : queryRepository.findClassesByPhone(digits);
    }

    /** Danh sách đơn theo trạng thái; trang >= 0, kích thước 1..100. */
    @Transactional(readOnly = true)
    public PageResponse<AbnormalResponse> search(List<AbnormalStatus> statuses, int page, int size) {
        return queryRepository.search(statuses, Math.max(0, page), Math.max(1, Math.min(size, 100)));
    }

    /** Số đơn theo từng trạng thái, hiện trên các tab. */
    @Transactional(readOnly = true)
    public Map<String, Long> counts() {
        return queryRepository.counts();
    }

    /** Chi tiết đơn; link ảnh xác minh và biên lai hoàn tiền được ký tạm thời (file ở MinIO). */
    @Transactional(readOnly = true)
    public AbnormalResponse getDetail(Long id) {
        AbnormalResponse response = queryRepository.findById(id)
                .orElseThrow(() -> new AppException(ErrorCode.ABNORMAL_NOT_FOUND));
        response.setVerifyProofUrl(presign(response.getVerifyProofUrl()));
        response.setRefundProofUrl(presign(response.getRefundProofUrl()));
        return response;
    }

    /** Nhân viên hỗ trợ lập đơn giao dịch bất thường (người dùng chuyển nhầm/chuyển thừa tiền): tạo đơn PENDING, báo Kế toán. */
    @Transactional
    public AbnormalResponse create(AbnormalCreateRequest request) {
        // Bước 1: lớp phải tồn tại và người yêu cầu (phụ huynh hay gia sư) phải thật sự thuộc lớp đó; sai -> ABNORMAL_REQUESTER_INVALID.
        ActorProvider.Actor actor = actorProvider.current();
        AbnormalClassResponse cls = queryRepository.findClass(request.getClassId())
                .orElseThrow(() -> new AppException(ErrorCode.ABNORMAL_REQUESTER_INVALID));
        boolean roleInClass = (request.getRequesterRole() == ComplainantRole.PARENT && cls.parent() != null)
                || (request.getRequesterRole() == ComplainantRole.TUTOR && cls.tutor() != null);
        if (!roleInClass) {
            throw new AppException(ErrorCode.ABNORMAL_REQUESTER_INVALID);
        }
        // Bước 2: lưu đơn ở PENDING kèm số tiền, lý do, tài khoản nhận lại tiền; createdBy = nhân viên lập đơn (dùng cho quy tắc bốn mắt).
        AbnormalTransaction saved = repository.saveAndFlush(AbnormalTransaction.builder()
                .classId(request.getClassId())
                .requesterRole(request.getRequesterRole())
                .requesterName(request.getRequesterName().trim())
                .requesterPhone(request.getRequesterPhone().trim())
                .amount(request.getAmount())
                .reason(request.getReason().trim())
                .recipientName(request.getRecipientName().trim())
                .bankName(request.getBankName().trim())
                .bankAccountNumber(request.getBankAccountNumber().trim())
                .status(AbnormalStatus.PENDING)
                .createdBy(actor.id())
                .build());
        // Bước 3: ghi audit và báo tất cả Kế toán có đơn chờ xác minh.
        audit(actor, "CREATE_ABNORMAL_TRANSACTION", saved);
        notifyAccountants("Giao dịch bất thường mới",
                "Đơn " + code(saved) + " chờ xác minh, số tiền " + RefundService.formatVnd(saved.getAmount()) + ".",
                saved);
        return getDetail(saved.getId());
    }

    /** Kế toán xác nhận đúng là giao dịch bất thường: {@code PENDING → AWAITING_REFUND}. */
    @Transactional
    public AbnormalResponse confirm(Long id, MultipartFile file) {
        // Bước 1: bắt buộc có ảnh xác minh hợp lệ; khóa đơn (phải PENDING); người xác minh khác người lập đơn (bốn mắt).
        ActorProvider.Actor actor = actorProvider.current();
        validateProof(file);
        AbnormalTransaction item = lock(id, AbnormalStatus.PENDING);
        requireDifferentActor(item, actor);
        // Bước 2: tải ảnh lên MinIO; PENDING -> AWAITING_REFUND kèm ảnh, người và giờ xác minh; tạo khoản chuyển ABNORMAL_REFUND (PENDING)
        // để Kế toán chuyển ở trang Hoàn tiền. Lỗi DB thì xóa ảnh vừa tải.
        String proofUrl = storageService.uploadFile(PROOF_FOLDER, file);
        try {
            item.setStatus(AbnormalStatus.AWAITING_REFUND);
            item.setVerifyProofUrl(proofUrl);
            item.setVerifiedBy(actor.id());
            item.setVerifiedAt(OffsetDateTime.now());
            repository.saveAndFlush(item);
            createRefund(item);
        } catch (RuntimeException e) {
            try {
                storageService.deleteFile(proofUrl);
            } catch (RuntimeException deleteError) {
                log.warn("Không xóa được ảnh xác minh {}: {}", proofUrl, deleteError.getMessage());
            }
            throw e;
        }
        // Bước 3: ghi audit và báo người lập đơn.
        audit(actor, "CONFIRM_ABNORMAL_TRANSACTION", item);
        notifyCreator(item, "Kế toán đã xác nhận giao dịch bất thường",
                "Đơn " + code(item) + " đã được xác nhận, đang chờ hoàn tiền.");
        return getDetail(id);
    }

    /** Kế toán từ chối đơn (không phải giao dịch bất thường): PENDING -> REJECTED kèm lý do, trạng thái cuối, không sinh khoản hoàn. */
    @Transactional
    public AbnormalResponse reject(Long id, String reason) {
        // Bước 1: khóa đơn (phải PENDING) và áp dụng quy tắc bốn mắt.
        ActorProvider.Actor actor = actorProvider.current();
        AbnormalTransaction item = lock(id, AbnormalStatus.PENDING);
        requireDifferentActor(item, actor);
        // Bước 2: ghi REJECTED + lý do + người/giờ xử lý, audit và báo người lập đơn.
        item.setStatus(AbnormalStatus.REJECTED);
        item.setRejectReason(reason.trim());
        item.setVerifiedBy(actor.id());
        item.setVerifiedAt(OffsetDateTime.now());
        repository.saveAndFlush(item);
        audit(actor, "REJECT_ABNORMAL_TRANSACTION", item);
        notifyCreator(item, "Kế toán từ chối giao dịch bất thường",
                "Đơn " + code(item) + " bị từ chối. Lý do: " + reason.trim());
        return getDetail(id);
    }

    /** Nhân viên hỗ trợ sửa tài khoản nhận sau khi khoản hoàn bị trả lại, rồi gửi lại: {@code NEEDS_INFO → AWAITING_REFUND}. */
    @Transactional
    public AbnormalResponse updateTransferInfo(Long id, TransferInfoRequest request) {
        // Bước 1: khóa đơn, phải đang NEEDS_INFO (Kế toán đã trả lại khoản chuyển).
        ActorProvider.Actor actor = actorProvider.current();
        AbnormalTransaction item = lock(id, AbnormalStatus.NEEDS_INFO);
        // Bước 2: cập nhật tài khoản nhận, đưa đơn về AWAITING_REFUND và tạo khoản chuyển MỚI (khoản cũ REJECTED giữ làm lịch sử).
        item.setRecipientName(request.getRecipientName().trim());
        item.setBankName(request.getBankName().trim());
        item.setBankAccountNumber(request.getBankAccountNumber().trim());
        item.setStatus(AbnormalStatus.AWAITING_REFUND);
        repository.saveAndFlush(item);
        createRefund(item);
        // Bước 3: ghi audit và báo Kế toán chuyển lại.
        audit(actor, "RESUBMIT_ABNORMAL_TRANSACTION", item);
        notifyAccountants("Giao dịch bất thường đã bổ sung thông tin",
                "Đơn " + code(item) + " chờ hoàn tiền lại.", item);
        return getDetail(id);
    }

    // ---------------------------------------------------------------- HELPER

    /** Sinh khoản chuyển ABNORMAL_REFUND ở PENDING: số tiền và tài khoản nhận lấy từ đơn, requestedBy = người lập đơn. */
    private void createRefund(AbnormalTransaction item) {
        refundRepository.saveAndFlush(Refund.builder()
                .abnormalTransactionId(item.getId())
                .transferType(TransferType.ABNORMAL_REFUND)
                .requestedAmount(item.getAmount())
                .recipientName(item.getRecipientName())
                .bankName(item.getBankName())
                .bankAccountNumber(item.getBankAccountNumber())
                .status(RefundStatus.PENDING)
                .requestedBy(item.getCreatedBy())
                .build());
    }

    /** Khóa dòng đơn (FOR UPDATE) và bắt buộc đang ở trạng thái mong đợi, không thì ABNORMAL_INVALID_STATE (409). */
    private AbnormalTransaction lock(Long id, AbnormalStatus expected) {
        AbnormalTransaction item = repository.findByIdForUpdate(id)
                .orElseThrow(() -> new AppException(ErrorCode.ABNORMAL_NOT_FOUND));
        if (item.getStatus() != expected) {
            throw new AppException(ErrorCode.ABNORMAL_INVALID_STATE);
        }
        return item;
    }

    /** Bốn mắt: người xác minh/từ chối phải khác người lập đơn, không thì ABNORMAL_SAME_ACTOR. */
    private static void requireDifferentActor(AbnormalTransaction item, ActorProvider.Actor actor) {
        if (actor.id().equals(item.getCreatedBy())) {
            throw new AppException(ErrorCode.ABNORMAL_SAME_ACTOR);
        }
    }

    /** Ảnh xác minh bắt buộc, không quá dung lượng, đúng loại cho phép. */
    private void validateProof(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new AppException(ErrorCode.ABNORMAL_PROOF_REQUIRED);
        }
        if (file.getSize() > fileProperties.getProofMaxBytes()) {
            throw new AppException(ErrorCode.FILE_TOO_LARGE);
        }
        if (file.getContentType() == null || !fileProperties.getProofAllowedTypes().contains(file.getContentType())) {
            throw new AppException(ErrorCode.FILE_INVALID_TYPE);
        }
    }

    /** Ký link xem tạm thời; lỗi thì trả null (khác ComplaintService.presign trả lại chuỗi gốc). */
    private String presign(String key) {
        if (key == null) {
            return null;
        }
        try {
            return storageService.presignedUrl(key, Duration.ofSeconds(fileProperties.getProofLinkTtlSeconds()));
        } catch (RuntimeException e) {
            log.warn("Không tạo được link minh chứng {}: {}", key, e.getMessage());
            return null;
        }
    }

    private void notifyAccountants(String title, String content, AbnormalTransaction item) {
        notifications.notifyRole("ACCOUNTANT", title, content, ENTITY_TYPE, item.getId());
    }

    private void notifyCreator(AbnormalTransaction item, String title, String content) {
        notifications.notifyUser(item.getCreatedBy(), title, content, ENTITY_TYPE, item.getId());
    }

    private static String code(AbnormalTransaction item) {
        return AbnormalTransactionQueryRepository.code(item.getId());
    }

    private void audit(ActorProvider.Actor actor, String action, AbnormalTransaction item) {
        auditLogService.log(actor.id(), action, ENTITY_TYPE, item.getId(),
                Map.of("amount", item.getAmount(), "status", item.getStatus().name()),
                actorProvider.currentHttpRequest());
    }
}
