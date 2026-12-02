package com.mycompany.englishtutor.module.messaging.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient;

class StaffAssignmentServiceTest {

    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final PresenceService presence = mock(PresenceService.class);
    private final RocketChatAccountService accounts = mock(RocketChatAccountService.class);
    private final RocketChatClient client = mock(RocketChatClient.class);
    private final StaffAssignmentService service = new StaffAssignmentService(jdbc, presence, accounts, client);

    /** Danh sách trả về đã sắp theo số phòng đang giữ tăng dần. */
    private void receptionists(Long... ids) {
        when(jdbc.queryForList(anyString(), eq(Long.class))).thenReturn(List.of(ids));
    }

    @Test
    void pick_prefersLeastLoadedAmongOnline() {
        receptionists(10L, 11L, 12L);
        when(presence.isOnline(11L)).thenReturn(true);
        when(presence.isOnline(12L)).thenReturn(true);

        assertEquals(11L, service.pickReceptionist().orElseThrow());
    }

    @Test
    void pick_fallsBackToLeastLoadedWhenNobodyOnline() {
        receptionists(10L, 11L);

        assertEquals(10L, service.pickReceptionist().orElseThrow());
    }

    @Test
    void pick_emptyWhenNoReceptionist() {
        receptionists();

        assertTrue(service.pickReceptionist().isEmpty());
    }

    @Test
    void ensureAssigned_keepsActiveStaff() {
        when(jdbc.queryForMap(anyString(), eq(5L))).thenReturn(Map.of("assigned_staff_id", 10L, "rocket_room_id", "rc5"));
        when(jdbc.queryForObject(anyString(), eq(Boolean.class), eq(10L))).thenReturn(true);

        service.ensureAssigned(5L);

        verify(client, never()).inviteToRoom(any(), any());
    }

    @Test
    void ensureAssigned_replacesLockedStaffAndInvitesNewOne() {
        when(jdbc.queryForMap(anyString(), eq(5L))).thenReturn(Map.of("assigned_staff_id", 10L, "rocket_room_id", "rc5"));
        when(jdbc.queryForObject(anyString(), eq(Boolean.class), eq(10L))).thenReturn(false);
        receptionists(11L);
        when(accounts.ensureAccount(11L)).thenReturn(new RocketChatAccountService.RocketAccount("rc-11", "ep_u11"));

        service.ensureAssigned(5L);

        verify(client).inviteToRoom("rc5", "rc-11");
        verify(jdbc).update(anyString(), eq(5L), eq(11L), eq(11L), eq("REASSIGNED"));
    }
}
