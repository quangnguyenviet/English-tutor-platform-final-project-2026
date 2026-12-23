package com.mycompany.englishtutor.module.complaint.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.mycompany.englishtutor.module.complaint.api.request.ComplaintCreateRequest;
import com.mycompany.englishtutor.module.complaint.api.request.ComplaintPreviewRequest;
import com.mycompany.englishtutor.module.complaint.api.request.ComplaintRejectRequest;
import com.mycompany.englishtutor.module.complaint.api.request.ComplaintUpdateRequest;
import com.mycompany.englishtutor.module.complaint.api.request.TransferInfoRequest;
import com.mycompany.englishtutor.module.complaint.api.response.ComplaintDetailResponse;
import com.mycompany.englishtutor.module.complaint.api.response.ComplaintEstimateResponse;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplainantRole;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintCaseType;
import com.mycompany.englishtutor.module.complaint.api.response.ComplaintResponse;
import com.mycompany.englishtutor.module.complaint.api.response.EligibleClassResponse;
import com.mycompany.englishtutor.module.complaint.api.response.SettlementPreviewResponse;
import com.mycompany.englishtutor.module.complaint.api.response.TutorClassLineResponse;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintCaseType;
import com.mycompany.englishtutor.module.complaint.domain.enums.ComplaintStatus;
import com.mycompany.englishtutor.module.complaint.domain.enums.RequestOutcome;
import com.mycompany.englishtutor.module.complaint.service.ComplaintService;
import com.mycompany.englishtutor.module.complaint.service.ComplaintService.BankInfo;
import com.mycompany.englishtutor.module.complaint.service.ComplaintService.ResolveCommand;
import com.mycompany.englishtutor.shared.api.ApiResponse;
import com.mycompany.englishtutor.shared.api.PageResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** API đơn yêu cầu hủy lớp / ghép lại gia sư trong tháng đầu (API_DESIGN mục 3.9). */
@RestController
@RequestMapping("/api/v1/complaints")
@RequiredArgsConstructor
@Tag(name = "Complaints - Khiếu nại", description = "Tạo, xem trước tiền, giải quyết, từ chối và rút đơn")
public class ComplaintController {

    private final ComplaintService complaintService;

    @GetMapping
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN', 'ACCOUNTANT')")
    @Operation(summary = "Danh sách đơn theo trạng thái và từ khóa",
            security = @SecurityRequirement(name = "bearerAuth"))
    /** GET (gốc): danh sách đơn khiếu nại/yêu cầu hủy lớp theo tab, lọc và phân trang. Nhân viên, Admin và Kế toán đều xem được. */
    public ResponseEntity<ApiResponse<PageResponse<ComplaintResponse>>> search(
            @Parameter(description = "Một hoặc nhiều trạng thái, cách nhau bằng dấu phẩy")
                    @RequestParam(required = false) List<ComplaintStatus> status,
            @Parameter(description = "Mã KN, tên/SĐT người yêu cầu, học sinh, phụ huynh, gia sư, tên lớp")
                    @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ok(complaintService.search(status, keyword, page, size));
    }

    @GetMapping("/counts")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN', 'ACCOUNTANT')")
    @Operation(summary = "Số đơn theo trạng thái (badge, Dashboard)",
            security = @SecurityRequirement(name = "bearerAuth"))
    /** GET /counts: số đơn theo từng tab trạng thái (PENDING, PROCESSING, NEEDS_INFO, ...). */
    public ResponseEntity<ApiResponse<Map<String, Long>>> counts() {
        return ok(complaintService.counts());
    }

    @GetMapping("/eligible-classes")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Lớp đang dạy thử hoặc trong tháng đầu, để chọn khi tạo đơn",
            security = @SecurityRequirement(name = "bearerAuth"))
    /** GET /eligible-classes: tìm lớp (theo số điện thoại/từ khóa) có thể lập đơn khiếu nại, dùng cho ô chọn lớp ở bước tạo đơn. */
    public ResponseEntity<ApiResponse<List<EligibleClassResponse>>> eligibleClasses(
            @RequestParam(required = false) String keyword) {
        return ok(complaintService.eligibleClasses(keyword));
    }

    @GetMapping("/estimate")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Ước tính số buổi thực tế và tiền theo lớp và vai trò người khiếu nại, dùng khi tạo đơn",
            security = @SecurityRequirement(name = "bearerAuth"))
    /** GET /estimate: ước tính tình huống và số buổi gợi ý cho một lớp trước khi tạo đơn (chỉ đọc, không ghi dữ liệu). */
    public ResponseEntity<ApiResponse<ComplaintEstimateResponse>> estimate(
            @RequestParam Long classId, @RequestParam ComplainantRole role,
            @RequestParam(required = false) ComplaintCaseType caseType,
            @RequestParam(required = false) Integer sessions) {
        return ok(complaintService.estimate(classId, role, caseType, sessions));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN', 'ACCOUNTANT')")
    @Operation(summary = "Chi tiết đơn, lớp bị khiếu nại và lựa chọn xử lý hợp lệ",
            security = @SecurityRequirement(name = "bearerAuth"))
    /** GET /{id}: chi tiết một đơn kèm tệp minh chứng và các khoản chuyển tiền liên quan. */
    public ResponseEntity<ApiResponse<ComplaintDetailResponse>> getDetail(@PathVariable Long id) {
        return ok(complaintService.getDetail(id));
    }

    /** POST (gốc): nhân viên lập đơn mới (PENDING). Lớp chưa có đơn mở (BR-19) và còn trong hạn (BR-18). */
    @PostMapping
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Tạo đơn (Chờ xử lý)", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<ComplaintDetailResponse>> create(
            @Valid @RequestBody ComplaintCreateRequest request) {
        return ok(complaintService.create(request));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Sửa thông tin người yêu cầu, mong muốn và lý do khi đơn còn Chờ xử lý",
            security = @SecurityRequirement(name = "bearerAuth"))
    /** PUT /{id}: sửa đơn khi còn PENDING (thông tin người khiếu nại, mong muốn, nội dung). */
    public ResponseEntity<ApiResponse<ComplaintDetailResponse>> update(
            @PathVariable Long id, @Valid @RequestBody ComplaintUpdateRequest request) {
        return ok(complaintService.update(id, request));
    }

    @PostMapping("/{id}/preview")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Xem trước số tiền theo tình huống và số buổi đã dạy",
            security = @SecurityRequirement(name = "bearerAuth"))
    /** POST /{id}/preview: tính thử số tiền sẽ hoàn/chi nếu giải quyết theo lựa chọn hiện tại; chỉ đọc, chưa ghi gì. */
    public ResponseEntity<ApiResponse<SettlementPreviewResponse>> preview(
            @PathVariable Long id, @Valid @RequestBody ComplaintPreviewRequest request) {
        return ok(complaintService.preview(id, request));
    }

    @PostMapping(value = "/{id}/resolve", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Giải quyết đơn: hủy lớp hoặc ghép lại, hệ thống tính tiền theo tình huống",
            security = @SecurityRequirement(name = "bearerAuth"))
    /**
     * POST /{id}/resolve (multipart): giải quyết đơn. Nhận tình huống, số buổi, hướng xử lý, thông tin tài khoản nhận tiền và tối đa 5 tệp minh chứng.
     * Service tính tiền, đóng lớp, tạo các khoản chuyển cho Kế toán (hoặc RESOLVED luôn nếu không có khoản nào).
     */
    public ResponseEntity<ApiResponse<ComplaintDetailResponse>> resolve(
            @PathVariable Long id,
            @RequestParam(required = false) ComplaintCaseType caseType,
            @RequestParam(required = false) Integer sessionsTaught,
            @RequestParam(required = false) RequestOutcome outcome,
            @RequestParam(required = false) String resolution,
            @RequestParam(required = false) String recipientName,
            @RequestParam(required = false) String bankName,
            @RequestParam(required = false) String bankAccountNumber,
            @RequestParam(required = false) String tutorRecipientName,
            @RequestParam(required = false) String tutorBankName,
            @RequestParam(required = false) String tutorBankAccountNumber,
            @RequestPart(value = "files", required = false) List<MultipartFile> files) {
        return ok(complaintService.resolve(id, new ResolveCommand(
                caseType, sessionsTaught, outcome, resolution,
                new BankInfo(recipientName, bankName, bankAccountNumber),
                new BankInfo(tutorRecipientName, tutorBankName, tutorBankAccountNumber), files)));
    }

    @PostMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Từ chối đơn không đủ điều kiện, kèm lý do",
            security = @SecurityRequirement(name = "bearerAuth"))
    /** POST /{id}/reject: từ chối đơn, bắt buộc có lý do; người xử lý phải là nhân viên phụ trách lớp hoặc Admin. */
    public ResponseEntity<ApiResponse<ComplaintDetailResponse>> reject(
            @PathVariable Long id, @Valid @RequestBody ComplaintRejectRequest request) {
        return ok(complaintService.reject(id, request.getReason()));
    }

    /** GET /{id}/tutor-classes: các lớp khác của gia sư trong đơn, để nhân viên xem ảnh hưởng trước khi quyết định. */
    @GetMapping("/{id}/tutor-classes")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Lớp khác của gia sư sắp bị khóa", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<List<TutorClassLineResponse>>> tutorClasses(@PathVariable Long id) {
        return ok(complaintService.tutorOtherClasses(id));
    }

    /** POST /{id}/lock-tutor: khóa tài khoản gia sư (chỉ dùng cho tình huống cũ TUTOR_ABANDONED). */
    @PostMapping("/{id}/lock-tutor")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Khóa tài khoản gia sư bỏ lớp", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<ComplaintDetailResponse>> lockTutor(@PathVariable Long id) {
        return ok(complaintService.lockTutor(id));
    }

    @PutMapping("/{id}/transfer-info")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Sửa thông tin nhận tiền khi Kế toán trả lại (Cần bổ sung)",
            security = @SecurityRequirement(name = "bearerAuth"))
    /** PUT /{id}/transfer-info: nhân viên sửa thông tin nhận tiền khi Kế toán trả lại (NEEDS_INFO); tạo khoản chuyển mới. */
    public ResponseEntity<ApiResponse<ComplaintDetailResponse>> transferInfo(
            @PathVariable Long id, @Valid @RequestBody TransferInfoRequest request) {
        return ok(complaintService.updateTransferInfo(id, request));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Rút đơn khi còn Chờ xử lý, lớp giữ nguyên",
            security = @SecurityRequirement(name = "bearerAuth"))
    /** POST /{id}/cancel: rút đơn PENDING (-> CANCELLED), lớp giữ nguyên. */
    public ResponseEntity<ApiResponse<ComplaintDetailResponse>> cancel(@PathVariable Long id) {
        return ok(complaintService.cancel(id));
    }

    /** Hàm gói kết quả vào ApiResponse rồi trả HTTP 200, để các hàm trên viết gọn. */
    private static <T> ResponseEntity<ApiResponse<T>> ok(T result) {
        return ResponseEntity.ok(ApiResponse.<T>builder().result(result).build());
    }
}
