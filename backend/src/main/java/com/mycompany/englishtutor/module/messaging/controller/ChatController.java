package com.mycompany.englishtutor.module.messaging.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.mycompany.englishtutor.module.messaging.api.ChatDtos.AcceptResult;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.MessageItem;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.MessagePage;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.OpenApplicationRoomRequest;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.OpenDirectRoomRequest;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.Participant;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.PiiViolationItem;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.PreCheckResponse;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ContractItem;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.ContractRequest;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.RejectRequest;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.RoomDetail;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.RoomIdResponse;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.RoomSummary;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.SendMessageRequest;
import com.mycompany.englishtutor.module.messaging.api.ChatDtos.WithdrawRequest;
import com.mycompany.englishtutor.module.messaging.service.ChatEventHub;
import com.mycompany.englishtutor.module.messaging.service.ChatMessageService;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService;
import com.mycompany.englishtutor.module.messaging.service.MessagingActor;
import com.mycompany.englishtutor.module.messaging.service.PiiBlockedException;
import com.mycompany.englishtutor.module.messaging.service.ContractAcceptService;
import com.mycompany.englishtutor.module.messaging.service.ContractPolicyService;
import com.mycompany.englishtutor.module.messaging.service.ContractService;
import com.mycompany.englishtutor.module.messaging.service.FeePolicyService;
import com.mycompany.englishtutor.shared.api.ApiResponse;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

/** API chat phụ huynh - gia sư và đề xuất lớp học. Rocket.Chat không bao giờ được truy cập trực tiếp từ trình duyệt. */
@RestController
@RequestMapping("/api/v1/chat")
@RequiredArgsConstructor
@Tag(name = "Chat", description = "Nhắn tin phụ huynh - gia sư và đề xuất lớp học")
public class ChatController {

    private static final String BEARER = "bearerAuth";

    private final ChatRoomService roomService;
    private final ChatMessageService messageService;
    private final ContractService contractService;
    private final ContractAcceptService acceptService;
    private final ContractPolicyService contractPolicyService;
    private final FeePolicyService feePolicyService;
    private final ChatEventHub hub;
    private final MessagingActor actor;

    @GetMapping("/rooms")
    @PreAuthorize("hasAnyRole('PARENT', 'TUTOR')")
    @Operation(summary = "Danh sách phòng chat của tôi (kèm unread)", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<List<RoomSummary>> rooms() {
        return ApiResponse.<List<RoomSummary>>builder().result(roomService.listMyRooms()).build();
    }

    @PostMapping("/rooms/direct")
    @PreAuthorize("hasRole('PARENT')")
    @Operation(summary = "Mở (hoặc lấy lại) phòng chat trực tiếp với gia sư", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<RoomIdResponse> openDirect(@Valid @RequestBody OpenDirectRoomRequest request) {
        return ApiResponse.<RoomIdResponse>builder()
                .result(new RoomIdResponse(roomService.openDirectRoom(request.tutorId()))).build();
    }

    @PostMapping("/rooms/application")
    @PreAuthorize("hasRole('PARENT')")
    @Operation(summary = "Mở (hoặc lấy lại) phòng chat với một ứng viên của tin đăng", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<RoomIdResponse> openApplication(@Valid @RequestBody OpenApplicationRoomRequest request) {
        return ApiResponse.<RoomIdResponse>builder()
                .result(new RoomIdResponse(roomService.openApplicationRoom(request.applicationId()))).build();
    }

    @DeleteMapping("/rooms/{roomId}")
    @PreAuthorize("hasRole('PARENT')")
    @Operation(summary = "Xóa đoạn chat khỏi danh sách của phụ huynh (gia sư và nhân viên hỗ trợ vẫn giữ lịch sử)", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<Void> hide(@PathVariable Long roomId) {
        roomService.hideForParent(roomId);
        return ApiResponse.<Void>builder().message("Đã xóa đoạn chat").build();
    }

    @GetMapping("/rooms/{roomId}")
    @PreAuthorize("hasAnyRole('PARENT', 'TUTOR', 'SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Chi tiết phòng; SĐT phụ huynh chỉ có sau khi đề xuất được đồng ý", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<RoomDetail> room(@PathVariable Long roomId) {
        return ApiResponse.<RoomDetail>builder().result(roomService.getDetail(roomId)).build();
    }

    @GetMapping("/rooms/{roomId}/participants")
    @PreAuthorize("hasAnyRole('PARENT', 'TUTOR', 'SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Thành viên phòng (phụ huynh, gia sư, nhân viên hỗ trợ phụ trách) kèm trạng thái online", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<List<Participant>> participants(@PathVariable Long roomId) {
        return ApiResponse.<List<Participant>>builder().result(roomService.participants(roomId)).build();
    }

    @GetMapping("/rooms/{roomId}/messages")
    @PreAuthorize("hasAnyRole('PARENT', 'TUTOR', 'SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Lịch sử tin nhắn theo cursor (before = mốc thời gian của tin cũ nhất đã có; around = id tin cần xem, chỉ nhân viên)", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<MessagePage> history(
            @PathVariable Long roomId, @RequestParam(required = false) String before, @RequestParam(required = false) Integer limit,
            @RequestParam(required = false) String around) {
        MessagePage page = around == null || around.isBlank()
                ? messageService.history(roomId, before, limit)
                : messageService.historyAround(roomId, around);
        return ApiResponse.<MessagePage>builder().result(page).build();
    }

    @PostMapping("/rooms/{roomId}/messages")
    @PreAuthorize("hasAnyRole('PARENT', 'TUTOR', 'SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Gửi tin nhắn văn bản (kiểm duyệt PII, tối đa 2.000 ký tự, 10 tin/phút)", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<MessageItem> send(@PathVariable Long roomId, @Valid @RequestBody SendMessageRequest request) {
        return ApiResponse.<MessageItem>builder().result(messageService.send(roomId, request.text(), request.audience())).build();
    }

    @PostMapping("/rooms/{roomId}/messages/check")
    @PreAuthorize("hasAnyRole('PARENT', 'TUTOR', 'SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Kiểm tra trước khi gửi, trả vị trí vi phạm để tô đỏ", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<PreCheckResponse> check(@PathVariable Long roomId, @RequestBody SendMessageRequest request) {
        return ApiResponse.<PreCheckResponse>builder().result(messageService.preCheck(roomId, request.text())).build();
    }

    @PostMapping("/rooms/{roomId}/read")
    @PreAuthorize("hasAnyRole('PARENT', 'TUTOR')")
    @Operation(summary = "Đánh dấu đã đọc phòng", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<Void> read(@PathVariable Long roomId) {
        messageService.markRead(roomId);
        return ApiResponse.<Void>builder().message("Đã đánh dấu đã đọc").build();
    }

    @GetMapping("/rooms/{roomId}/contracts")
    @PreAuthorize("hasAnyRole('PARENT', 'TUTOR', 'SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Các đề xuất trong phòng", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<List<ContractItem>> contracts(@PathVariable Long roomId) {
        return ApiResponse.<List<ContractItem>>builder().result(contractService.listByRoom(roomId)).build();
    }

    @GetMapping("/contracts")
    @PreAuthorize("hasRole('PARENT')")
    @Operation(summary = "Tất cả hợp đồng của phụ huynh đang đăng nhập", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<List<ContractItem>> myContracts() {
        return ApiResponse.<List<ContractItem>>builder().result(contractService.listMine()).build();
    }

    @GetMapping("/contract-policy/preview")
    @PreAuthorize("hasAnyRole('TUTOR', 'SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "Xem trước điều khoản hợp đồng theo hình thức học và tỷ lệ phí (trước khi tạo hợp đồng)",
            security = @SecurityRequirement(name = BEARER))
    public ApiResponse<java.util.Map<String, Object>> contractPolicyPreview(
            @RequestParam String classMode, @RequestParam(required = false) String classType,
            @RequestParam(required = false) java.math.BigDecimal feePercentage) {
        var policy = contractPolicyService.current();
        java.math.BigDecimal resolvedFee = feePercentage != null ? feePercentage
                : (classType != null ? feePolicyService.currentPercentage(classType) : null);
        var rendered = new java.util.LinkedHashMap<>(contractPolicyService.render(policy.content(), classMode, resolvedFee));
        rendered.put("feePercentage", resolvedFee);
        return ApiResponse.<java.util.Map<String, Object>>builder().result(rendered).build();
    }

    @GetMapping("/contracts/{contractId}/student-account")
    @PreAuthorize("hasRole('PARENT')")
    @Operation(summary = "Tài khoản học sinh tạo từ đề xuất đã đồng ý", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<com.mycompany.englishtutor.module.messaging.api.ChatDtos.StudentAccountInfo> studentAccount(
            @PathVariable Long contractId) {
        return ApiResponse.<com.mycompany.englishtutor.module.messaging.api.ChatDtos.StudentAccountInfo>builder()
                .result(contractService.studentAccount(contractId)).build();
    }

    @PostMapping("/rooms/{roomId}/contracts")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Gia sư tạo đề xuất lớp học", security = @SecurityRequirement(name = BEARER))
    public ResponseEntity<ApiResponse<ContractItem>> createContract(
            @PathVariable Long roomId, @Valid @RequestBody ContractRequest request, HttpServletRequest http) {
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.<ContractItem>builder()
                .message("Đã gửi đề xuất cho phụ huynh").result(contractService.create(roomId, request, http)).build());
    }

    @PostMapping("/contracts/{contractId}/accept")
    @PreAuthorize("hasRole('PARENT')")
    @Operation(summary = "Phụ huynh đồng ý đề xuất: tạo lớp dạy thử, mở khóa SĐT", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<AcceptResult> accept(@PathVariable Long contractId, HttpServletRequest http) {
        return ApiResponse.<AcceptResult>builder()
                .message("Đã đồng ý đề xuất, lớp dạy thử đã được tạo").result(acceptService.accept(contractId, http)).build();
    }

    @PostMapping("/contracts/{contractId}/reject")
    @PreAuthorize("hasRole('PARENT')")
    @Operation(summary = "Phụ huynh từ chối đề xuất", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<ContractItem> reject(
            @PathVariable Long contractId, @Valid @RequestBody(required = false) RejectRequest request, HttpServletRequest http) {
        return ApiResponse.<ContractItem>builder()
                .result(contractService.reject(contractId, request == null ? null : request.reason(), http)).build();
    }

    @PostMapping("/contracts/{contractId}/withdraw")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Gia sư rút đề xuất đang chờ", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<ContractItem> withdraw(
            @PathVariable Long contractId, @Valid @RequestBody WithdrawRequest request, HttpServletRequest http) {
        return ApiResponse.<ContractItem>builder().result(contractService.withdraw(contractId, request.reason(), http)).build();
    }

    @PostMapping("/contracts/{contractId}/tutor-confirm")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Gia sư xác nhận hợp đồng do nhân viên hỗ trợ tạo", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<AcceptResult> tutorConfirm(@PathVariable Long contractId, HttpServletRequest http) {
        return ApiResponse.<AcceptResult>builder().result(acceptService.tutorConfirm(contractId, http)).build();
    }

    @PostMapping("/contracts/{contractId}/tutor-decline")
    @PreAuthorize("hasRole('TUTOR')")
    @Operation(summary = "Gia sư từ chối hợp đồng do nhân viên hỗ trợ tạo", security = @SecurityRequirement(name = BEARER))
    public ApiResponse<ContractItem> tutorDecline(
            @PathVariable Long contractId, @Valid @RequestBody(required = false) RejectRequest request, HttpServletRequest http) {
        return ApiResponse.<ContractItem>builder()
                .result(contractService.tutorDecline(contractId, request == null ? null : request.reason(), http)).build();
    }

    /** Kênh realtime một chiều. Client dùng fetch có header Authorization (EventSource không gửi được header). */
    @GetMapping("/stream")
    @PreAuthorize("hasAnyRole('PARENT', 'TUTOR', 'SUPPORT_STAFF', 'ADMIN')")
    @Operation(summary = "SSE nhận tin nhắn/đề xuất mới", security = @SecurityRequirement(name = BEARER))
    public SseEmitter stream() {
        return hub.subscribe(actor.currentUserId());
    }

    /** Tin bị chặn: trả 422 kèm vị trí vi phạm để frontend tô đỏ. */
    @ExceptionHandler(PiiBlockedException.class)
    public ResponseEntity<ApiResponse<List<PiiViolationItem>>> onPiiBlocked(PiiBlockedException e) {
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY).body(ApiResponse.<List<PiiViolationItem>>builder()
                .code(ErrorCode.CHAT_PII_BLOCKED.getCode()).message(ErrorCode.CHAT_PII_BLOCKED.getMessage())
                .result(e.getViolations()).build());
    }
}
