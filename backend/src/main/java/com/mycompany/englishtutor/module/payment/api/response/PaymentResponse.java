package com.mycompany.englishtutor.module.payment.api.response;

import com.fasterxml.jackson.annotation.JsonIgnore;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.mycompany.englishtutor.module.payment.domain.enums.PayerType;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentMethod;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentStatus;

import lombok.*;
import lombok.experimental.FieldDefaults;

/** Khoản phí nhận lớp, dùng cho cả danh sách và chi tiết ({@code proofUrl} chỉ có ở chi tiết). */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@JsonInclude(JsonInclude.Include.NON_NULL)
public class PaymentResponse {
    Long id;
    Long classId;
    String className;
    String teachingMode;
    LocalDate activeFrom;
    Long tutorId;
    String tutorName;
    String tutorPhone;
    String studentName;
    String parentName;

    /** SĐT phụ huynh — gia sư xem được ngay khi lớp ghép thành công (QT-4), không phụ thuộc trạng thái phí. */
    String parentPhone;

    /** Dạy thử thất bại đã được xác nhận: không trả SĐT phụ huynh cho gia sư. */
    @JsonIgnore
    boolean contactLocked;

    PayerType payerType;
    BigDecimal feePercentage;
    BigDecimal pricePerSession;
    Long slotsPerWeek;
    BigDecimal amount;
    PaymentMethod paymentMethod;
    PaymentStatus status;
    /** Hạn nộp phí nhận lớp (37 ngày kể từ ngày chính thức), null khi chưa áp dụng. */
    java.time.LocalDate dueDate;
    OffsetDateTime paidAt;
    Long paidTransactionId;
    OffsetDateTime createdAt;
}
