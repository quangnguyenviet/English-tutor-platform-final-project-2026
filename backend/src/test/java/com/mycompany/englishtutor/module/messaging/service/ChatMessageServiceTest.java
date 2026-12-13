package com.mycompany.englishtutor.module.messaging.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.function.Function;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mycompany.englishtutor.module.messaging.config.MessagingProperties;
import com.mycompany.englishtutor.module.messaging.pii.PiiDetector;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient.Auth;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient.RcMessage;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Access;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Room;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Viewer;
import com.mycompany.englishtutor.shared.exception.AppException;
import com.mycompany.englishtutor.shared.exception.ErrorCode;

class ChatMessageServiceTest {

    private final ChatRoomService rooms = mock(ChatRoomService.class);
    private final RocketChatAccountService accounts = mock(RocketChatAccountService.class);
    private final RocketChatClient client = mock(RocketChatClient.class);
    private final ProposalReader proposalReader = mock(ProposalReader.class);
    private final ChatEventHub hub = mock(ChatEventHub.class);
    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final MessagingProperties properties = new MessagingProperties();
    private final StaffAssignmentService assignment = mock(StaffAssignmentService.class);
    private ChatMessageService service;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void setUp() {
        service = new ChatMessageService(rooms, accounts, client, new PiiDetector(), proposalReader, hub, jdbc,
                properties, new ObjectMapper(), assignment);
        Room room = new Room(5L, "DIRECT", 2L, 6L, 4L, null, "rc5", "ACTIVE", null, "ACTIVE", null, null, null);
        when(rooms.requireAccess(5L, true)).thenReturn(new Access(room, Viewer.PARENT, 6L));
        when(accounts.withUserAuth(anyLong(), any())).thenAnswer(inv -> {
            Function<Auth, Object> action = inv.getArgument(1);
            return action.apply(new Auth("u", "t"));
        });
        when(client.sendMessage(any(), eq("rc5"), any(), any())).thenReturn("msg-1");
    }

    @Test
    void send_validText_postsToRocketChatAndPublishes() {
        var item = service.send(5L, "  Chào cô ạ  ", null);

        assertEquals("msg-1", item.id());
        assertEquals("Chào cô ạ", item.text());
        verify(client).sendMessage(any(), eq("rc5"), eq("Chào cô ạ"), isNull());
        verify(hub).publish(eq(List.of(6L, 4L)), eq("message"), any());
    }

    @Test
    void send_privateReply_marksAudienceAndNeverReachesOtherSide() {
        when(assignment.supervisorsOf(5L)).thenReturn(List.of(9L));

        var item = service.send(5L, "Nhờ trung tâm hỗ trợ", MessageAudience.PARENT);

        assertEquals(MessageAudience.PARENT, item.audience());
        verify(client).sendMessage(any(), eq("rc5"), eq("Nhờ trung tâm hỗ trợ"),
                eq(Map.of("fromStaff", false, "audience", MessageAudience.PARENT)));
        verify(hub).publish(eq(List.of(6L, 9L)), eq("message"), any());
        verify(jdbc, never()).update(contains("last_message_at"), any(Object[].class));
    }

    @Test
    void send_parentTargetingTutorOnly_isRejected() {
        AppException ex = assertThrows(AppException.class, () -> service.send(5L, "xin chào", MessageAudience.TUTOR));

        assertEquals(ErrorCode.CHAT_AUDIENCE_INVALID, ex.getErrorCode());
        verify(client, never()).sendMessage(any(), any(), any(), any());
    }

    @Test
    void history_hidesOtherSidePrivateMessagesAndMembershipEvents() {
        when(client.history(any(), eq("rc5"), anyInt(), isNull())).thenReturn(List.of(
                rc("m3", "ep_u9", false, true, MessageAudience.TUTOR),
                rc("m2", "ep_u9", true, null, null),
                rc("m1", "ep_u4", false, null, null)));

        var page = service.history(5L, null, 30);

        assertEquals(List.of("m1"), page.items().stream().map(i -> i.id()).toList());
    }

    @Test
    void historyAround_staffGetsPageContainingMessage_otherRolesAndOtherRoomsRejected() {
        Room room = new Room(5L, "DIRECT", 2L, 6L, 4L, null, "rc5", "ACTIVE", null, "ACTIVE", null, null, null);
        RcMessage target = new RcMessage("m1", "rc5", "0981234567", "ep_u4", "2026-12-02T08:00:00Z", false,
                false, MessageAudience.TUTOR, true);
        when(client.adminGetMessage("m1")).thenReturn(target);
        when(client.adminGetMessage("other")).thenReturn(
                new RcMessage("other", "rc99", "x", "ep_u4", "2026-12-02T08:00:00Z", false, null, null, false));
        when(client.adminHistory(eq("rc5"), anyInt(), any())).thenReturn(List.of(target));

        when(rooms.requireAccess(5L, true)).thenReturn(new Access(room, Viewer.STAFF, 9L));
        assertEquals("m1", service.historyAround(5L, "m1").items().getFirst().id());
        assertEquals(ErrorCode.CHAT_ROOM_NOT_FOUND,
                assertThrows(AppException.class, () -> service.historyAround(5L, "other")).getErrorCode());

        when(rooms.requireAccess(5L, true)).thenReturn(new Access(room, Viewer.TUTOR, 4L));
        assertThrows(AppException.class, () -> service.historyAround(5L, "m1"));
    }

    @Test
    void twoWayConversation_ignoresPrivateReplies() {
        Room room = new Room(5L, "DIRECT", 2L, 6L, 4L, null, "rc5", "ACTIVE", null, "ACTIVE", null, null, null);
        Access access = new Access(room, Viewer.TUTOR, 4L);
        when(client.adminHistory("rc5", 100, null)).thenReturn(List.of(
                rc("m1", "ep_u4", false, null, null),
                rc("m2", "ep_u6", false, false, MessageAudience.PARENT)));

        assertFalse(service.hasTwoWayConversation(access));
    }

    @Test
    void send_normalMessage_notifiesOnlyTheOtherSide() {
        when(jdbc.queryForObject(contains("full_name"), eq(String.class), eq(6L))).thenReturn("Chị Lan");

        service.send(5L, "Chào cô ạ", null);

        String content = "Chị Lan vừa nhắn tin cho bạn.";
        verify(jdbc).update(contains("INSERT INTO notifications"), eq(content), eq(4L), eq(5L),
                eq(ChatMessageService.NEW_MESSAGE_TITLE), eq(4L), eq(ChatMessageService.NEW_MESSAGE_TITLE),
                eq(content), eq(5L));
    }

    @Test
    void send_blockedOrPrivateMessage_doesNotNotify() {
        service.send(5L, "Gọi em số 0981 234 567", null);
        service.send(5L, "Nhờ trung tâm hỗ trợ", MessageAudience.PARENT);

        verify(jdbc, never()).update(contains("INSERT INTO notifications"), any(Object[].class));
    }

    @Test
    void markRead_alsoReadsRoomNotifications() {
        Room room = new Room(5L, "DIRECT", 2L, 6L, 4L, null, "rc5", "ACTIVE", null, "ACTIVE", null, null, null);
        when(rooms.requireAccess(5L, false)).thenReturn(new Access(room, Viewer.TUTOR, 4L));

        service.markRead(5L);

        verify(jdbc).update(contains("is_read = TRUE"), eq(5L), eq(4L));
    }

    private static RcMessage rc(String id, String sender, boolean system, Boolean fromStaff, Integer audience) {
        return new RcMessage(id, "rc5", "x", sender, "2026-12-02T08:00:00Z", system, fromStaff, audience, false);
    }

    @Test
    void send_phoneNumberByParent_isSentHiddenFromTutorAndLogged() {
        when(assignment.supervisorsOf(5L)).thenReturn(List.of(9L));

        var item = service.send(5L, "Gọi em số 0981 234 567", null);

        // Người gửi chỉ thấy chữ thay thế; nguyên văn không trả về.
        assertEquals(ChatMessageService.BLOCKED_TEXT, item.text());
        assertTrue(item.blocked());
        assertEquals(MessageAudience.PARENT, item.audience());
        verify(client).sendMessage(any(), eq("rc5"), eq("Gọi em số 0981 234 567"),
                eq(Map.of("fromStaff", false, "audience", MessageAudience.PARENT, "blocked", true)));
        verify(jdbc).update(contains("chat_pii_events"), any(Object[].class));
        verify(jdbc, never()).update(contains("last_message_at"), any(Object[].class));
        // Gia sư (4) không nhận realtime; người gửi nhận bản thay chữ, nhân viên hỗ trợ nhận nguyên văn.
        verify(hub).publish(eq(List.of(6L)), eq("message"), any());
        verify(hub).publish(eq(List.of(9L)), eq("message"), any());
    }

    @Test
    void send_phoneNumberByTutor_isForcedToTutorAudienceEvenIfRequestedForAll() {
        Room room = new Room(5L, "DIRECT", 2L, 6L, 4L, null, "rc5", "ACTIVE", null, "ACTIVE", null, null, null);
        when(rooms.requireAccess(5L, true)).thenReturn(new Access(room, Viewer.TUTOR, 4L));
        when(assignment.supervisorsOf(5L)).thenReturn(List.of(9L));

        var item = service.send(5L, "Zalo: zalo.me/gia-su-a", MessageAudience.ALL);

        assertEquals(MessageAudience.TUTOR, item.audience());
        assertTrue(item.blocked());
        verify(client).sendMessage(any(), eq("rc5"), any(),
                eq(Map.of("fromStaff", false, "audience", MessageAudience.TUTOR, "blocked", true)));
    }

    @Test
    void history_blockedMessage_senderSeesPlaceholderStaffSeesOriginalOtherSideSeesNothing() {
        Room room = new Room(5L, "DIRECT", 2L, 6L, 4L, null, "rc5", "ACTIVE", null, "ACTIVE", null, null, null);
        RcMessage blockedByTutor = new RcMessage("m1", "rc5", "0981234567", "ep_u4", "2026-12-02T08:00:00Z", false,
                false, MessageAudience.TUTOR, true);
        when(client.adminHistory(eq("rc5"), anyInt(), isNull())).thenReturn(List.of(blockedByTutor));
        when(client.history(any(), eq("rc5"), anyInt(), isNull())).thenReturn(List.of(blockedByTutor));

        when(rooms.requireAccess(5L, true)).thenReturn(new Access(room, Viewer.STAFF, 9L));
        var staff = service.history(5L, null, 30).items();
        assertEquals("0981234567", staff.getFirst().text());
        assertTrue(staff.getFirst().blocked());

        when(rooms.requireAccess(5L, true)).thenReturn(new Access(room, Viewer.TUTOR, 4L));
        var tutor = service.history(5L, null, 30).items();
        assertEquals(ChatMessageService.BLOCKED_TEXT, tutor.getFirst().text());

        when(rooms.requireAccess(5L, true)).thenReturn(new Access(room, Viewer.PARENT, 6L));
        assertTrue(service.history(5L, null, 30).items().isEmpty());
    }

    @Test
    void send_phoneNumberByStaff_isBlockedWithoutRaisingFlag() {
        Room room = new Room(5L, "DIRECT", 2L, 6L, 4L, null, "rc5", "ACTIVE", null, "ACTIVE", null, null, null, 9L);
        Access access = new Access(room, Viewer.STAFF, 9L);
        when(rooms.requireAccess(5L, true)).thenReturn(access);
        when(rooms.canManage(room, 9L)).thenReturn(true);

        assertThrows(PiiBlockedException.class, () -> service.send(5L, "Gọi em số 0981 234 567", null));

        verify(hub, never()).publish(any(), eq("room_flagged"), any());
    }

    @Test
    void send_emptyOrTooLong_isRejected() {
        assertEquals(ErrorCode.CHAT_MESSAGE_EMPTY,
                assertThrows(AppException.class, () -> service.send(5L, "   ", null)).getErrorCode());
        assertEquals(ErrorCode.CHAT_MESSAGE_TOO_LONG,
                assertThrows(AppException.class, () -> service.send(5L, "a".repeat(2001), null)).getErrorCode());
    }

    @Test
    void send_overTenPerMinute_isRateLimited() {
        for (int i = 0; i < 10; i++) {
            service.send(5L, "tin " + i, null);
        }

        AppException ex = assertThrows(AppException.class, () -> service.send(5L, "tin 11", null));

        assertEquals(ErrorCode.CHAT_RATE_LIMITED, ex.getErrorCode());
    }

    @Test
    void send_toLockedRoom_isRejected() {
        Room locked = new Room(5L, "DIRECT", 2L, 6L, 4L, null, "rc5", "ACTIVE", null, "INACTIVE", null, null, null);
        when(rooms.requireAccess(5L, true)).thenReturn(new Access(locked, Viewer.PARENT, 6L));

        AppException ex = assertThrows(AppException.class, () -> service.send(5L, "xin chào", null));

        assertEquals(ErrorCode.CHAT_ROOM_CLOSED, ex.getErrorCode());
    }
}
