package com.mycompany.englishtutor.module.tutor.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.mycompany.englishtutor.module.tutor.domain.TutorStorageSubscription;

/**
 * Lịch sử thuê bao gói lưu trữ (V30). Đọc theo gia sư (mới nhất trước) + ghi sự kiện
 * mỗi lần nhân viên hỗ trợ cấp/gia hạn gói.
 */
public interface TutorStorageSubscriptionRepository extends JpaRepository<TutorStorageSubscription, Long> {

    List<TutorStorageSubscription> findByTutorIdOrderByGrantedAtDesc(Long tutorId);
}
