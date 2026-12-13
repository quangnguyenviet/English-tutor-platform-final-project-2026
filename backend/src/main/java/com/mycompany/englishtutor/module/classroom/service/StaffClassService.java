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

/** Danh sách lớp cho admin/nhân viên hỗ trợ: lớp đang dạy thử, lớp học chính thức và lớp đã hủy. */
@Service
@RequiredArgsConstructor
public class StaffClassService {

    /** Trạng thái con hợp lệ của từng nhóm (nhóm ACTIVE không có). */
    private static final Map<String, Set<String>> SUB_STATES = Map.of(
            StaffClassRepository.GROUP_TRIAL, Set.of("NOT_REPORTED", "LATE", "AWAITING", "TUITION"),
            StaffClassRepository.GROUP_ACTIVE, Set.of(),
            StaffClassRepository.GROUP_CANCELLED, Set.of("TRIAL", "ACTIVE"));

    private final StaffClassRepository staffClassRepository;

    @Transactional(readOnly = true)
    public PageResponse<StaffClassListItemResponse> list(
            String status, String state, String keyword, Integer page, Integer size) {
        String group = normalize(status);
        if (group == null || !SUB_STATES.containsKey(group)) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }
        String subState = normalize(state);
        if (subState != null && !SUB_STATES.get(group).contains(subState)) {
            throw new AppException(ErrorCode.INVALID_KEY);
        }
        int p = page == null || page < 0 ? 0 : page;
        int s = size == null || size < 1 || size > 100 ? 20 : size;
        return PageResponse.of(staffClassRepository.find(group, subState, keyword, p, s), p, s,
                staffClassRepository.count(group, subState, keyword));
    }

    @Transactional(readOnly = true)
    public Map<String, Long> counts() {
        return staffClassRepository.counts();
    }

    private static String normalize(String value) {
        return value == null || value.isBlank() ? null : value.trim().toUpperCase();
    }
}
