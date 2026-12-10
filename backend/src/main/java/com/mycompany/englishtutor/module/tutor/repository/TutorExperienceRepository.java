package com.mycompany.englishtutor.module.tutor.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.mycompany.englishtutor.module.tutor.domain.TutorExperience;

import java.util.List;

@Repository
public interface TutorExperienceRepository extends JpaRepository<TutorExperience, Long> {
    List<TutorExperience> findByTutorId(Long tutorId);

    void deleteByTutorId(Long tutorId);
}
