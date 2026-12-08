package com.mycompany.englishtutor.module.messaging.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.matching.service.ClassRequestAssignmentService;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

/** Quyền thao tác theo người phụ trách tin và việc chuyển đoạn chat khi đổi người phụ trách. */
class PostingOwnerServiceTest {

    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final MessagingActor actor = mock(MessagingActor.class);
    private final StaffAssignmentService assignment = mock(StaffAssignmentService.class);
    private final PostingOwnerService service = new PostingOwnerService(
            jdbc, actor, assignment, mock(ChatOutboxService.class), mock(AuditLogService.class),
            mock(ClassRequestAssignmentService.class));

    private void ownerIs(Long ownerId) {
        when(jdbc.queryForList(contains("assigned_staff_id FROM class_requests"), org.mockito.ArgumentMatchers.eq(Long.class), any(Object[].class)))
                .thenReturn(ownerId == null ? List.of() : List.of(ownerId));
    }

    @Test
    void otherReceptionist_cannotOperate() {
        when(actor.currentUserId()).thenReturn(10L);
        ownerIs(9L);

        AppException error = assertThrows(AppException.class, () -> service.requireCanOperate(1L));

        assertEquals(ErrorCode.POSTING_NOT_OWNER, error.getErrorCode());
    }

    @Test
    void ownerAndAdmin_canOperate_unownedPostingIsOpenToEveryone() {
        when(actor.currentUserId()).thenReturn(9L);
        ownerIs(9L);
        assertDoesNotThrow(() -> service.requireCanOperate(1L));

        ownerIs(null);
        assertDoesNotThrow(() -> service.requireCanOperate(1L));

        ownerIs(8L);
        when(actor.hasRole("ADMIN")).thenReturn(true);
        assertDoesNotThrow(() -> service.requireCanOperate(1L));
    }

    @Test
    void unassignedRequest_needsClaimBeforeReceptionistCanOperate() {
        when(actor.currentUserId()).thenReturn(9L);

        ownerIs(null);
        AppException error = assertThrows(AppException.class, () -> service.requireOwnsRequest(1L));
        assertEquals(ErrorCode.POSTING_NOT_OWNER, error.getErrorCode());

        ownerIs(9L);
        assertDoesNotThrow(() -> service.requireOwnsRequest(1L));

        ownerIs(null);
        when(actor.hasRole("ADMIN")).thenReturn(true);
        assertDoesNotThrow(() -> service.requireOwnsRequest(1L));
    }

    @Test
    void transfer_movesEveryRoomOfThePosting() {
        when(actor.currentUserId()).thenReturn(1L);
        when(assignment.isActiveReceptionist(12L)).thenReturn(true);
        when(jdbc.queryForList(contains("assigned_staff_id FROM class_requests WHERE id = ? FOR UPDATE"), any(Object[].class)))
                .thenReturn(List.of(Map.of("assigned_staff_id", 9L)));
        when(jdbc.queryForList(contains("FROM chat_rooms r"), any(Object[].class)))
                .thenReturn(List.of(room(5L, 9L), room(6L, 11L), room(7L, 12L)));

        service.transfer(1L, 12L, null);

        verify(assignment).record(5L, 12L, 1L, "REASSIGNED");
        // Đoạn chat đã được gán tay cho người khác vẫn đi theo người phụ trách mới của tin.
        verify(assignment).record(6L, 12L, 1L, "REASSIGNED");
        verify(assignment, never()).record(org.mockito.ArgumentMatchers.eq(7L), any(), any(), anyString());
    }

    private static Map<String, Object> room(Long id, Long staffId) {
        return Map.of("id", id, "rocket_room_id", "rc" + id, "assigned_staff_id", staffId,
                "tutor_id", 4L, "parent_user_id", 6L);
    }
}
