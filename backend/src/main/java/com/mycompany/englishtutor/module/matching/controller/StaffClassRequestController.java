package com.mycompany.englishtutor.module.matching.controller;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import com.mycompany.englishtutor.module.matching.service.ClassRequestAssignmentService;
import com.mycompany.englishtutor.module.matching.service.ParentAccountService;
import com.mycompany.englishtutor.module.messaging.api.StaffDtos.AssignRoomRequest;
import com.mycompany.englishtutor.module.messaging.service.PostingOwnerService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.mycompany.englishtutor.module.matching.api.request.CancelClassRequest;
import com.mycompany.englishtutor.module.matching.api.request.CreateClassRequest;
import com.mycompany.englishtutor.module.matching.api.request.ParentCheckRequest;
import com.mycompany.englishtutor.module.matching.api.request.RematchMatchRequest;
import com.mycompany.englishtutor.module.matching.api.request.UpdateClassRequest;
import com.mycompany.englishtutor.module.matching.api.response.ClassApplicationResponse;
import com.mycompany.englishtutor.module.matching.api.response.ClassRequestDetailResponse;
import com.mycompany.englishtutor.module.matching.api.response.InboxSummaryResponse;
import com.mycompany.englishtutor.module.matching.api.response.ClassRequestSummaryResponse;
import com.mycompany.englishtutor.module.matching.api.response.ParentCheckResponse;
import com.mycompany.englishtutor.module.matching.service.StaffClassRequestService;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ContractItem;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ContractRequest;
import com.mycompany.englishtutor.module.messaging.service.ContractService;
import com.mycompany.englishtutor.shared.api.ApiResponse;
import com.mycompany.englishtutor.shared.api.PageResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** API Nhân viên hỗ trợ/Admin quản lý Lớp cần gia sư, gồm cả lớp có gia sư chỉ định và lớp đăng tuyển. */
@RestController
@RequestMapping({"/api/v1/class-requests", "/api/v1/admin/class-requests"})
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('SUPPORT_STAFF', 'ADMIN')")
@Tag(name = "Staff Class Requests", description = "Quản lý Lớp cần gia sư dành cho Nhân viên hỗ trợ và Admin")
public class StaffClassRequestController {

    private final StaffClassRequestService classRequestService;
    private final ParentAccountService parentAccountService;
    private final PostingOwnerService postingOwnerService;
    private final ClassRequestAssignmentService assignmentService;
    private final ContractService contractService;

    /** GET (gốc): danh sách đơn theo tab (hộp thư Của tôi/Chưa gán/Tất cả), lọc và phân trang. */
    @GetMapping
    @Operation(summary = "Danh sách lớp cần gia sư phân trang theo tab", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<PageResponse<ClassRequestSummaryResponse>>> getClassRequests(
            @RequestParam(required = false) String tab,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String view,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String sort,
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size) {
        return ResponseEntity.ok(ApiResponse.<PageResponse<ClassRequestSummaryResponse>>builder()
                .result(classRequestService.getClassRequests(tab, status, view, keyword, sort, page, size))
                .build());
    }

    /** GET /fee-rates: tỷ lệ phí nhận lớp mặc định theo loại lớp; FE lấy về để điền sẵn khi tạo đơn. */
    @GetMapping("/fee-rates")
    @Operation(summary = "Tỷ lệ phí nhận lớp mặc định theo loại lớp")
    public ApiResponse<Map<String, BigDecimal>> feeRates() {
        return ApiResponse.<Map<String, BigDecimal>>builder().result(parentAccountService.feeRates()).build();
    }

    /** GET /counts: số đơn theo từng tab trạng thái. */
    @GetMapping("/counts")
    @Operation(summary = "Số lượng lớp theo từng tab thống kê", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<Map<String, Long>>> getTabCounts() {
        return ResponseEntity.ok(ApiResponse.<Map<String, Long>>builder()
                .result(classRequestService.getTabCounts())
                .build());
    }

    /** GET /inbox-summary: số đơn theo hộp thư (của tôi/chưa gán/tất cả) và trạng thái. */
    @GetMapping("/inbox-summary")
    @Operation(summary = "Số đếm hộp thư lớp cần gia sư theo tab và trạng thái", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<InboxSummaryResponse>> getInboxSummary() {
        return ResponseEntity.ok(ApiResponse.<InboxSummaryResponse>builder()
                .result(classRequestService.getInboxSummary())
                .build());
    }

    /** GET /{id}: chi tiết đơn kèm danh sách ứng tuyển và lịch sử sự kiện. */
    @GetMapping("/{id}")
    @Operation(summary = "Chi tiết lớp cần gia sư kèm danh sách ứng tuyển", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<ClassRequestDetailResponse>> getClassRequest(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.<ClassRequestDetailResponse>builder()
                .result(classRequestService.getClassRequest(id))
                .build());
    }

    /** GET /{id}/applications: các gia sư đã ứng tuyển đơn này. */
    @GetMapping("/{id}/applications")
    @Operation(summary = "Danh sách gia sư ứng tuyển lớp (UC-REC-03)", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<List<ClassApplicationResponse>>> getApplications(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.<List<ClassApplicationResponse>>builder()
                .result(classRequestService.getApplications(id))
                .build());
    }

    /** POST (gốc): nhân viên tạo đơn mới (nguồn STAFF) cho phụ huynh; Service tìm/tạo hồ sơ phụ huynh theo số điện thoại. */
    @PostMapping
    @Operation(summary = "Tạo mới lớp cần gia sư (UC-REC-02, UC-ADM-01)", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<ClassRequestDetailResponse>> create(
            @Valid @RequestBody CreateClassRequest request, HttpServletRequest httpRequest) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.<ClassRequestDetailResponse>builder()
                        .message("Tạo lớp cần gia sư thành công")
                        .result(classRequestService.create(request, httpRequest))
                        .build());
    }

    /** POST /parent-check: tra số điện thoại xem đã có phụ huynh nào, tên có khớp không (chỉ đọc, dùng khi nhập form). */
    @PostMapping("/parent-check")
    @Operation(summary = "Kiểm tra SĐT đã thuộc về phụ huynh nào và họ tên có khớp không", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<ParentCheckResponse>> checkParent(@Valid @RequestBody ParentCheckRequest request) {
        return ResponseEntity.ok(ApiResponse.<ParentCheckResponse>builder()
                .result(classRequestService.checkParent(request))
                .build());
    }

    /** PUT /{id}: sửa đơn; trường nào cho sửa tùy trạng thái (WORKING/REMATCH). Người sửa phải là chủ đơn. */
    @PutMapping("/{id}")
    @Operation(summary = "Sửa thông tin lớp: đủ trường khi chờ xử lý, chỉ học phí, mục tiêu, yêu cầu gia sư khi đang ghép lại", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<ClassRequestDetailResponse>> update(
            @PathVariable Long id, @Valid @RequestBody UpdateClassRequest request, HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.<ClassRequestDetailResponse>builder()
                .message("Cập nhật lớp cần gia sư thành công")
                .result(classRequestService.update(id, request, httpRequest))
                .build());
    }

    /** POST /{id}/publish: đăng đơn lên trang gia sư (WORKING -> OPEN). */
    @PostMapping("/{id}/publish")
    @Operation(summary = "Đăng tuyển lớp lên trang gia sư (NEW → OPEN)", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<ClassRequestDetailResponse>> publish(
            @PathVariable Long id, HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.<ClassRequestDetailResponse>builder()
                .message("Đã đăng lớp cần gia sư, gia sư có thể ứng tuyển")
                .result(classRequestService.publish(id, httpRequest))
                .build());
    }

    @PostMapping("/{id}/unpublish")
    @Operation(
            summary = "Gỡ đăng tuyển để sửa lại thông tin (OPEN → WORKING hoặc NEW)",
            security = @SecurityRequirement(name = "bearerAuth"))
    /** POST /{id}/unpublish: gỡ đăng để sửa (OPEN -> WORKING hoặc NEW); các lượt ứng tuyển APPLIED bị xóa. */
    public ResponseEntity<ApiResponse<ClassRequestDetailResponse>> unpublish(
            @PathVariable Long id,
            @RequestParam(required = false, defaultValue = "WORKING") String status,
            HttpServletRequest httpRequest) {
        ClassRequestDetailResponse result = classRequestService.unpublish(id, status, httpRequest);
        String message = "NEW".equalsIgnoreCase(status)
                ? "Đã gỡ đăng tuyển, lớp chuyển về Chờ xử lý"
                : "Đã gỡ đăng tuyển, lớp chuyển về Đang xử lý";
        return ResponseEntity.ok(ApiResponse.<ClassRequestDetailResponse>builder()
                .message(message)
                .result(result)
                .build());
    }

    @PostMapping("/{id}/applications/{applicationId}/contracts")
    @Operation(summary = "Tạo hợp đồng cho một lượt ứng tuyển (UC-REC-03, UC-ADM-02); cần gia sư và phụ huynh cùng xác nhận mới tạo lớp dạy thử",
            security = @SecurityRequirement(name = "bearerAuth"))
    /** POST /{id}/applications/{applicationId}/contracts: tạo hợp đồng cho một gia sư đã ứng tuyển; cần cả gia sư và phụ huynh chấp nhận thì mới ghép xong. */
    public ResponseEntity<ApiResponse<ContractItem>> createContract(
            @PathVariable Long id, @PathVariable Long applicationId,
            @Valid @RequestBody ContractRequest request, HttpServletRequest httpRequest) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.<ContractItem>builder()
                .message("Đã tạo hợp đồng, đang gửi tới gia sư và phụ huynh để xác nhận")
                .result(contractService.createByStaff(applicationId, request, httpRequest))
                .build());
    }

    /** POST /{id}/complete-match: xác nhận ghép thành công sau dạy thử (lớp TRIAL -> ACTIVE). */
    @PostMapping("/{id}/complete-match")
    @Operation(summary = "Xác nhận ghép thành công sau dạy thử", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<ClassRequestDetailResponse>> complete(
            @PathVariable Long id, HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.<ClassRequestDetailResponse>builder()
                .message("Đã xác nhận ghép thành công, lớp học chuyển sang chính thức")
                .result(classRequestService.complete(id, httpRequest))
                .build());
    }

    /** POST /{id}/rematch: ghép lại khi dạy thử không đạt; gia sư cũ bị loại, đơn về REMATCH. */
    @PostMapping("/{id}/rematch")
    @Operation(summary = "Ghép lại khi dạy thử không thành công, gia sư cũ bị loại khỏi lớp", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<ClassRequestDetailResponse>> rematch(
            @PathVariable Long id, @Valid @RequestBody RematchMatchRequest request, HttpServletRequest httpRequest) {
        return ResponseEntity.ok(ApiResponse.<ClassRequestDetailResponse>builder()
                .message("Đã chuyển lớp sang đang ghép lại")
                .result(classRequestService.rematch(id, request, httpRequest))
                .build());
    }

    /** POST /{id}/cancel: hủy đơn, bắt buộc có lý do; lớp đã ACTIVE chỉ hủy qua khiếu nại. */
    @PostMapping("/{id}/cancel")
    @Operation(summary = "Hủy lớp kèm lý do, lớp đã ghép thành công chỉ hủy trong 7 ngày", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<Void>> cancel(
            @PathVariable Long id, @Valid @RequestBody CancelClassRequest request, HttpServletRequest httpRequest) {
        classRequestService.cancel(id, request, httpRequest);
        return ResponseEntity.ok(ApiResponse.<Void>builder()
                .message("Đã hủy lớp cần gia sư")
                .build());
    }

    /** POST /{id}/assign: Admin đổi nhân viên phụ trách đơn. */
    @PostMapping("/{id}/assign")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Admin đổi nhân viên hỗ trợ phụ trách tin đăng, các đoạn chat của tin đi theo", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<Void>> assign(
            @PathVariable Long id, @Valid @RequestBody AssignRoomRequest request, HttpServletRequest httpRequest) {
        postingOwnerService.transfer(id, request.staffId(), httpRequest);
        return ResponseEntity.ok(ApiResponse.<Void>builder()
                .message("Đã đổi nhân viên hỗ trợ phụ trách tin")
                .build());
    }

    /** POST /{id}/claim: nhân viên tự nhận đơn chưa gán (ClassRequestAssignmentService.claim). */
    @PostMapping("/{id}/claim")
    @PreAuthorize("hasRole('SUPPORT_STAFF')")
    @Operation(summary = "Nhân viên hỗ trợ tự nhận đơn chưa gán", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<Void>> claim(@PathVariable Long id, HttpServletRequest httpRequest) {
        assignmentService.claim(id, httpRequest);
        return ResponseEntity.ok(ApiResponse.<Void>builder().message("Đã nhận xử lý đơn").build());
    }

    /** POST /{id}/release: chủ đơn trả đơn về mục Chưa gán. */
    @PostMapping("/{id}/release")
    @Operation(summary = "Chủ đơn trả đơn về mục Chưa gán", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<Void>> release(@PathVariable Long id, HttpServletRequest httpRequest) {
        assignmentService.release(id, httpRequest);
        return ResponseEntity.ok(ApiResponse.<Void>builder().message("Đã trả đơn về mục Chưa gán").build());
    }

    /** POST /{id}/start: chủ đơn bắt đầu xử lý (NEW -> WORKING) sau khi đã gọi điện cho phụ huynh. */
    @PostMapping("/{id}/start")
    @Operation(summary = "Chủ đơn bắt đầu xử lý: Chờ xử lý -> Đang xử lý", security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApiResponse<Void>> start(@PathVariable Long id, HttpServletRequest httpRequest) {
        assignmentService.start(id, httpRequest);
        return ResponseEntity.ok(ApiResponse.<Void>builder().message("Đơn đã chuyển sang Đang xử lý").build());
    }
}
