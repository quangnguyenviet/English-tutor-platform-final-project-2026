package com.mycompany.englishtutor.module.complaint.api.response;

import java.math.BigDecimal;
import java.util.List;

import lombok.AccessLevel;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.FieldDefaults;

/**
 * Số buổi thực tế và các khoản tiền ước tính của một lớp theo vai trò người khiếu nại, hiện ngay khi tạo đơn
 * để Nhân viên hỗ trợ trao đổi với người yêu cầu. Tính như tình huống thông thường, không phải gia sư bỏ dạy.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
public class ComplaintEstimateResponse {
    /** Các tình huống hợp lệ với lớp và vai trò; rỗng khi lớp không còn hủy được (quá hạn tháng đầu...). */
    List<String> allowedCases;
    /** Tình huống đã dùng để tính (mặc định tình huống đầu tiên được phép). */
    String caseType;
    /** Số buổi đã học thực tế tính theo lịch học. */
    int sessionsTaught;
    boolean online;
    /** Tỷ lệ phí nhận lớp áp dụng cho lớp (%); null khi lớp chưa có. */
    BigDecimal feePercentage;
    /** Khoản thu đã phát hành: học phí phụ huynh (Online) hoặc phí nhận lớp gia sư (Offline); null khi chưa có. */
    BigDecimal paymentAmount;
    boolean paymentPaid;
    /** Tiền trung tâm hoàn cho phụ huynh (Online, đã đóng). */
    BigDecimal parentRefund;
    /** Công gia sư sau khi trừ phí (Online). */
    BigDecimal tutorPayout;
    /** Tiền trung tâm hoàn cho gia sư vì đã nộp dư phí nhận lớp (Offline, đã nộp). */
    BigDecimal tutorFeeRefund;
    /** Lý do chưa tính được tiền (thiếu học phí, tỷ lệ phí của lớp); null khi tính được. */
    String warning;
    /** Số khoản thu phải đóng sau khi tính lại, khi chưa đóng; null khi đã đóng. */
    BigDecimal amountDue;
}
