package com.mycompany.englishtutor.module.complaint.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.mycompany.englishtutor.module.complaint.domain.AbnormalTransaction;

import jakarta.persistence.LockModeType;

public interface AbnormalTransactionRepository extends JpaRepository<AbnormalTransaction, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT a FROM AbnormalTransaction a WHERE a.id = :id")
    Optional<AbnormalTransaction> findByIdForUpdate(@Param("id") Long id);
}
