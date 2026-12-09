package com.mycompany.englishtutor.module.payment.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

import com.mycompany.englishtutor.module.payment.domain.enums.PayerType;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentMethod;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentStatus;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.FieldDefaults;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE)
@Entity
@Table(name = "payments")
public class Payment {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;

    @Column(name = "class_id", nullable = false)
    Long classId;

    @Enumerated(EnumType.STRING)
    @Column(name = "payer_type", nullable = false, length = 20)
    PayerType payerType;

    @Column(name = "fee_percentage", precision = 5, scale = 2)
    BigDecimal feePercentage;

    /** NULL khi status = NEW (bản nháp tạo khi ghép lớp, chưa có số tiền); số tiền tính khi kích hoạt (V11). */
    @Column(precision = 12, scale = 0)
    BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", length = 20)
    PaymentMethod paymentMethod;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    PaymentStatus status;

    /** Mã trong link thanh toán công khai của học phí phụ huynh; NULL khi chưa yêu cầu đóng. */
    @Column(name = "public_token", length = 64)
    String publicToken;

    /** Hạn nộp phí nhận lớp của gia sư; NULL với khoản không có hạn. */
    @Column(name = "due_date")
    LocalDate dueDate;

    @Column(name = "paid_at")
    OffsetDateTime paidAt;

    @Column(name = "paid_transaction_id")
    Long paidTransactionId;

    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    OffsetDateTime updatedAt;
}
