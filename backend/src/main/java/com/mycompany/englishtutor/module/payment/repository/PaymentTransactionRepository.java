package com.mycompany.englishtutor.module.payment.repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.mycompany.englishtutor.module.payment.domain.PaymentTransaction;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentProvider;
import com.mycompany.englishtutor.module.payment.domain.enums.PaymentTransactionStatus;

import jakarta.persistence.LockModeType;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {
    Optional<PaymentTransaction> findByProviderAndProviderOrderCode(
            PaymentProvider provider, String providerOrderCode);

    boolean existsByProviderAndProviderOrderCode(PaymentProvider provider, String providerOrderCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM PaymentTransaction t WHERE t.id = :id")
    Optional<PaymentTransaction> findByIdForUpdate(@Param("id") Long id);

    long countByStatus(PaymentTransactionStatus status);

    @Query("SELECT t FROM PaymentTransaction t WHERE t.payment.id = :paymentId "
            + "ORDER BY t.createdAt DESC, t.id DESC")
    Page<PaymentTransaction> findByPaymentId(@Param("paymentId") Long paymentId, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT t FROM PaymentTransaction t WHERE t.payment.id = :paymentId "
            + "AND t.status = com.mycompany.englishtutor.module.payment.domain.enums.PaymentTransactionStatus.PENDING "
            + "ORDER BY t.createdAt DESC, t.id DESC")
    List<PaymentTransaction> findPendingByPaymentIdForUpdate(@Param("paymentId") Long paymentId,
            Pageable pageable);

    Page<PaymentTransaction> findByStatusIn(List<PaymentTransactionStatus> statuses, Pageable pageable);
}

