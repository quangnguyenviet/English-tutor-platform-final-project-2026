package com.mycompany.englishtutor.module.classroom.service;

import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.mycompany.englishtutor.module.classroom.api.response.StaffClassListItemResponse;
import com.mycompany.englishtutor.module.classroom.repository.StaffClassRepository;
import com.mycompany.englishtutor.shared.api.PageResponse;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

import lombok.RequiredArgsConstructor;

/** Danh sách lớp cho admin/lễ tân: lớp đang dạy thử và lớp học chính thức. */
@Service
@RequiredArgsConstructor
public class StaffClassService {

    private static final Set<String> LISTABLE_STATUSES = Set.of("TRIAL", "ACTIVE");

    private final StaffClassRepository staffClassRepository;

    @Transactional(readOnly = true)
    public PageResponse<StaffClassListItemResponse> list(String status, String keyword, Integer page, Integer size) {
        String normalized = status == null ? "" : status.trim().toUpperCase();
        if (!LISTABLE_STATUSES.contains(normalized)) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }
        int p = page == null || page < 0 ? 0 : page;
        int s = size == null || size < 1 || size > 100 ? 20 : size;
        return PageResponse.of(staffClassRepository.findByStatus(normalized, keyword, p, s), p, s,
                staffClassRepository.countByStatus(normalized, keyword));
    }

    @Transactional(readOnly = true)
    public Map<String, Long> counts() {
        return staffClassRepository.countAllStatuses();
    }
}
