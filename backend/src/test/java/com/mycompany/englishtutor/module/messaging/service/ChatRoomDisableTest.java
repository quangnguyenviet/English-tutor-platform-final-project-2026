package com.mycompany.englishtutor.module.messaging.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.doReturn;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import com.mycompany.englishtutor.module.audit.service.AuditLogService;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Room;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Viewer;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

class ChatRoomDisableTest {

    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final MessagingActor actor = mock(MessagingActor.class);
    private final ChatRoomService rooms = spy(new ChatRoomService(jdbc, actor, null, null, null, null, null));
    private final StaffMessagingService staff = new StaffMessagingService(
            jdbc, actor, mock(AuditLogService.class), null, null, mock(ChatOutboxService.class), rooms,
            mock(StaffAssignmentService.class), mock(PostingOwnerService.class));

    // Phụ huynh user 6, gia sư user 4, nhân viên hỗ trợ phụ trách user 9.
    private static Room room(String disabledAt) {
        return new Room(5L, "DIRECT", 2L, 6L, 4L, null, "rc5", "ACTIVE", null, "ACTIVE", null, null, null, 9L, disabledAt);
    }

    private void asUser(Long userId, Room room) {
        when(actor.currentUserId()).thenReturn(userId);
        doReturn(Optional.of(room)).when(rooms).find(5L);
    }

    private ErrorCode errorOf(org.junit.jupiter.api.function.Executable action) {
        return assertThrows(AppException.class, action).getErrorCode();
    }

    @Test
    void disabledRoom_isClosedToBothSidesButReadableByStaff() {
        Room disabled = room("2026-12-02T08:00:00Z");
        assertFalse(disabled.writable());

        for (Long userId : new Long[] {6L, 4L}) {
            asUser(userId, disabled);
            assertEquals(ErrorCode.CHAT_ROOM_DISABLED, errorOf(() -> rooms.requireAccess(5L, true)));
        }

        asUser(9L, disabled);
        when(actor.isStaff()).thenReturn(true);
        assertEquals(Viewer.STAFF, rooms.requireAccess(5L, true).viewer());
    }

    @Test
    void unassignedSupportStaff_cannotOpenRoomButAdminCan() {
        Room room = room(null);
        asUser(10L, room);
        when(actor.isStaff()).thenReturn(true);

        assertEquals(ErrorCode.CHAT_ROOM_NOT_FOUND, errorOf(() -> rooms.requireAccess(5L, true)));

        asUser(1L, room);
        when(actor.hasRole("ADMIN")).thenReturn(true);
        assertEquals(Viewer.STAFF, rooms.requireAccess(5L, true).viewer());

        asUser(9L, room);
        when(actor.hasRole("ADMIN")).thenReturn(false);
        assertEquals(Viewer.STAFF, rooms.requireAccess(5L, true).viewer());
    }

    @Test
    void disable_byUnassignedSupportStaff_isRejected() {
        asUser(10L, room(null));

        assertEquals(ErrorCode.CHAT_STAFF_NOT_ASSIGNED, errorOf(() -> staff.disableRoom(5L, "Vi phạm", null)));
        verify(jdbc, never()).update(anyString(), any(Object[].class));
    }

    @Test
    void enable_adminDisabledRoom_isRejectedForAssignedSupportStaff() {
        asUser(9L, room("2026-12-02T08:00:00Z"));
        when(jdbc.queryForObject(contains("disabled_by"), eq(Boolean.class), eq(5L))).thenReturn(true);

        assertEquals(ErrorCode.CHAT_ENABLE_ADMIN_ONLY, errorOf(() -> staff.enableRoom(5L, null)));
    }

    @Test
    void enable_adminDisabledRoom_isAllowedForAdmin() {
        asUser(1L, room("2026-12-02T08:00:00Z"));
        when(actor.hasRole("ADMIN")).thenReturn(true);
        when(jdbc.queryForObject(contains("disabled_by"), eq(Boolean.class), eq(5L))).thenReturn(true);

        staff.enableRoom(5L, null);

        verify(jdbc).update(contains("disabled_at = NULL"), eq(5L));
    }
}
