package com.mycompany.englishtutor.module.payment.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.mycompany.englishtutor.module.payment.domain.PaymentTransactionEvent;

public interface PaymentTransactionEventRepository extends JpaRepository<PaymentTransactionEvent, Long> {
    Optional<PaymentTransactionEvent> findByIdempotencyKey(String idempotencyKey);

    boolean existsByIdempotencyKey(String idempotencyKey);

    Optional<PaymentTransactionEvent> findByTransactionIdAndProviderEventId(
            Long transactionId, String providerEventId);

    boolean existsByTransactionIdAndProviderEventId(Long transactionId, String providerEventId);

    java.util.List<PaymentTransactionEvent> findByTransactionIdOrderByCreatedAtDesc(Long transactionId);
}
