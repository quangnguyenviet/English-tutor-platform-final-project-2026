package com.mycompany.englishtutor.module.matching.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;

import com.mycompany.englishtutor.module.matching.api.request.ConsultationRequest;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

@ExtendWith(MockitoExtension.class)
class ConsultationServiceTest {

    @Mock
    JdbcTemplate jdbcTemplate;

    @Mock
    PhoneRateLimiter rateLimiter;

    @Mock
    MatchingLifecycleSupport lifecycle;

    @Mock
    ClassRequestAssignmentService assignment;

    @InjectMocks
    ConsultationService service;

    @Test
    void submit_invalidPhone_isRejectedBeforeAnyWrite() {
        AppException ex = assertThrows(
                AppException.class, () -> service.submit(new ConsultationRequest("Trần Thị Lan", "123")));

        assertEquals(ErrorCode.CHAT_INVALID_PHONE, ex.getErrorCode());
        verifyNoInteractions(jdbcTemplate, lifecycle);
    }

    @Test
    void submit_newPhone_createsRequestAndNotifiesSupportStaffs() {
        when(rateLimiter.tryAcquire("0987654321")).thenReturn(true);
        when(jdbcTemplate.queryForObject(contains("COUNT(*)"), eq(Integer.class), eq("0987654321"))).thenReturn(0);
        when(jdbcTemplate.queryForObject(
                        contains("INSERT INTO class_requests"), eq(Long.class), isNull(), eq("Trần Thị Lan"), eq("0987654321")))
                .thenReturn(9L);

        when(assignment.autoAssign(9L)).thenReturn(java.util.Optional.empty());

        service.submit(new ConsultationRequest(" Trần Thị Lan ", "0987 654 321"));

        // Không nhân viên hỗ trợ nào đủ điều kiện: đơn Chưa gán, báo mọi nhân viên hỗ trợ.
        verify(lifecycle).notifySupportStaffs(anyString(), anyString(), eq("CLASS_REQUEST"), eq(9L));
    }

    @Test
    void submit_assignedSupportStaff_isTheOnlyOneNotified() {
        when(rateLimiter.tryAcquire("0987654321")).thenReturn(true);
        when(jdbcTemplate.queryForObject(contains("COUNT(*)"), eq(Integer.class), eq("0987654321"))).thenReturn(0);
        when(jdbcTemplate.queryForObject(
                        contains("INSERT INTO class_requests"), eq(Long.class), isNull(), eq("Trần Thị Lan"), eq("0987654321")))
                .thenReturn(9L);
        when(assignment.autoAssign(9L)).thenReturn(java.util.Optional.of(4L));

        service.submit(new ConsultationRequest("Trần Thị Lan", "0987654321"));

        verify(lifecycle).notifyUser(eq(4L), anyString(), anyString(), eq("CLASS_REQUEST"), eq(9L));
        verify(lifecycle, org.mockito.Mockito.never()).notifySupportStaffs(anyString(), anyString(), anyString(), any());
    }

    @Test
    void submit_phoneAlreadyWaiting_doesNotDuplicate() {
        when(rateLimiter.tryAcquire("0987654321")).thenReturn(true);
        when(jdbcTemplate.queryForObject(contains("COUNT(*)"), eq(Integer.class), eq("0987654321"))).thenReturn(1);

        service.submit(new ConsultationRequest("Trần Thị Lan", "0987654321"));

        verifyNoInteractions(lifecycle);
    }
}
