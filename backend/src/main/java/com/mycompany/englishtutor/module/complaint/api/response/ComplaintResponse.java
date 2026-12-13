package com.mycompany.englishtutor.module.complaint.api.response;

import java.time.OffsetDateTime;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Một dòng trong danh sách đơn khiếu nại. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ComplaintResponse {
    Long id;
    /** Mã hiển thị {@code KN-{id}}. */
    String complaintCode;
    /** Chỉ có ở đơn theo luồng cũ. */
    String complaintType;
    String status;
    String complainantName;
    String complainantPhone;
    String complainantRole;
    String complaintContent;
    /** Mong muốn lúc tạo đơn; null ở đơn theo luồng cũ (chỉ xem). */
    String desiredOutcome;
    /** Tình huống Nhân viên hỗ trợ xác minh khi giải quyết. */
    String caseType;
    Integer sessionsTaught;
    String resolution;
    String rejectReason;
    /** Hướng xử lý đã thực hiện: CANCELLED hoặc REMATCH. */
    String requestOutcome;
    Long classRequestId;
    String requestCode;
    String studentName;
    String parentName;
    String tutorName;
    Long classId;
    String className;
    String teachingMode;
    Long receivedById;
    String receivedByName;
    String resolvedByName;
    OffsetDateTime resolvedAt;
    OffsetDateTime createdAt;
    OffsetDateTime updatedAt;
    /** Trạng thái khoản chuyển tiền gần nhất của Kế toán (nếu có). */
    String latestRefundStatus;
    String latestRefundRejectReason;
}
