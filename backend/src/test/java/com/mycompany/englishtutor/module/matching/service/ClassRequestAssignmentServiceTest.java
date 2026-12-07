package com.mycompany.englishtutor.module.matching.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.messaging.service.MessagingActor;
import com.mycompany.englishtutor.module.messaging.service.PresenceService;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

/** Tự gán, nhận, trả và bắt đầu xử lý đơn lớp cần gia sư. */
class ClassRequestAssignmentServiceTest {

    private static final int MAX = 10;

    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final PresenceService presence = mock(PresenceService.class);
    private final MessagingActor actor = mock(MessagingActor.class);
    private final ClassRequestAssignmentService service =
            new ClassRequestAssignmentService(jdbc, presence, actor, mock(AuditLogService.class), MAX);

    private void receptionists(Map<String, Object>... rows) {
        when(jdbc.queryForList(contains("FROM users u"))).thenReturn(List.of(rows));
    }

    private static Map<String, Object> staff(long id, int load) {
        return Map.of("id", id, "load", (long) load);
    }

    private void requestIs(Long ownerId, String status) {
        Map<String, Object> row = new java.util.HashMap<>();
        row.put("status", status);
        row.put("assigned_staff_id", ownerId);
        when(jdbc.queryForList(contains("FROM class_requests WHERE id = ? FOR UPDATE"), any(Object[].class)))
                .thenReturn(List.of(row));
    }

    private void loadOf(int load) {
        when(jdbc.queryForObject(contains("COUNT(*) FROM class_requests WHERE assigned_staff_id"),
                eq(Integer.class), any(Object[].class))).thenReturn(load);
    }

    @SuppressWarnings("unchecked")
    @Test
    void autoAssign_picksOnlineReceptionistWithFewestRequests_skippingFullAndOffline() {
        // Đã sắp theo số đơn tăng dần như câu SQL: 1 (offline), 3 (online), 10 (online nhưng đủ giới hạn).
        receptionists(staff(1, 1), staff(2, 3), staff(3, MAX));
        when(presence.isOnline(2L)).thenReturn(true);
        when(presence.isOnline(3L)).thenReturn(true);

        Optional<Long> picked = service.autoAssign(55L);

        assertEquals(Optional.of(2L), picked);
        verify(jdbc).update(contains("SET assigned_staff_id = ?"), eq(2L), eq(55L));
    }

    @SuppressWarnings("unchecked")
    @Test
    void autoAssign_leavesRequestUnassigned_whenNobodyOnlineUnderTheLimit() {
        receptionists(staff(1, 2), staff(2, MAX));
        when(presence.isOnline(2L)).thenReturn(true);

        assertEquals(Optional.empty(), service.autoAssign(55L));
        verify(jdbc, never()).update(contains("SET assigned_staff_id = ?"), any(Object[].class));
    }

    @Test
    void claim_rejectsRequestAlreadyOwnedByTheCaller() {
        when(actor.currentUserId()).thenReturn(7L);
        requestIs(7L, "NEW");

        AppException error = assertThrows(AppException.class, () -> service.claim(1L, null));

        assertEquals(ErrorCode.CLASS_REQUEST_ALREADY_ASSIGNED, error.getErrorCode());
    }

    @Test
    void claim_letsAnotherReceptionistTakeOverAssignedRequest() {
        when(actor.currentUserId()).thenReturn(7L);
        requestIs(9L, "WORKING");
        loadOf(MAX - 1);

        service.claim(1L, null);

        verify(jdbc).update(contains("SET assigned_staff_id = ?"), eq(7L), eq(1L));
    }

    @Test
    void claim_isNotLimitedByTheMaximum() {
        when(actor.currentUserId()).thenReturn(7L);
        requestIs(null, "NEW");
        loadOf(MAX);

        service.claim(1L, null);

        verify(jdbc).update(contains("SET assigned_staff_id = ?"), eq(7L), eq(1L));
    }

    @Test
    void claim_assignsUnassignedRequestToTheCaller() {
        when(actor.currentUserId()).thenReturn(7L);
        requestIs(null, "NEW");
        loadOf(MAX - 1);

        service.claim(1L, null);

        verify(jdbc).update(contains("SET assigned_staff_id = ?"), eq(7L), eq(1L));
    }

    @Test
    void claim_rejectsRequestThatIsNoLongerBeingProcessed() {
        when(actor.currentUserId()).thenReturn(7L);
        requestIs(null, "OPEN");

        AppException error = assertThrows(AppException.class, () -> service.claim(1L, null));

        assertEquals(ErrorCode.CLASS_REQUEST_INVALID_STATE, error.getErrorCode());
    }

    @Test
    void start_onlyForTheOwner_andOnlyFromNew() {
        when(actor.currentUserId()).thenReturn(7L);

        requestIs(9L, "NEW");
        assertEquals(ErrorCode.POSTING_NOT_OWNER,
                assertThrows(AppException.class, () -> service.start(1L, null)).getErrorCode());

        requestIs(7L, "WORKING");
        assertEquals(ErrorCode.CLASS_REQUEST_INVALID_STATE,
                assertThrows(AppException.class, () -> service.start(1L, null)).getErrorCode());

        requestIs(7L, "NEW");
        service.start(1L, null);
        verify(jdbc).update(contains("status = 'WORKING'"), eq(1L));
    }

    @Test
    void release_returnsRequestToUnassigned_butNotOncePublished() {
        when(actor.currentUserId()).thenReturn(7L);

        requestIs(7L, "OPEN");
        assertEquals(ErrorCode.CLASS_REQUEST_INVALID_STATE,
                assertThrows(AppException.class, () -> service.release(1L, null)).getErrorCode());

        requestIs(7L, "WORKING");
        service.release(1L, null);
        verify(jdbc).update(contains("assigned_staff_id = NULL"), eq(1L));
    }
}
