package com.mycompany.englishtutor.module.complaint.api.response;

import java.util.List;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/** Chi tiết đơn: thông tin đơn, lớp bị khiếu nại, minh chứng và các khoản Kế toán phải chuyển. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ComplaintDetailResponse {
    ComplaintResponse complaint;
    ComplaintTargetResponse target;
    List<ComplaintAttachmentResponse> attachments;
    /** Khoản chuyển cho phụ huynh hoặc hoàn phí cho gia sư, mới nhất trước. */
    List<RefundResponse> refunds;
    /** Khoản chi công cho gia sư (lớp Online). */
    List<TutorPayoutLineResponse> payouts;
}
