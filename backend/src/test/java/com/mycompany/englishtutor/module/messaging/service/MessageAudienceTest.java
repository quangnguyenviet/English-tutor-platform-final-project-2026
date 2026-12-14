package com.mycompany.englishtutor.module.messaging.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Map;
import java.util.function.Function;

import org.junit.jupiter.api.Test;

import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient.Auth;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient.RcMessage;
import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient.Subscription;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Room;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Viewer;

class MessageAudienceTest {

    // Phụ huynh là user 6, gia sư là user 4, nhân viên hỗ trợ là user 9.
    private final Room room = new Room(5L, "DIRECT", 2L, 6L, 4L, null, "rc5", "ACTIVE", null, "ACTIVE", null, null, null, 9L);

    private static RcMessage message(String sender, Boolean fromStaff, Integer audience) {
        return new RcMessage("m", "rc5", "x", sender, "2026-12-02T08:00:00Z", false, fromStaff, audience, false);
    }

    private boolean parentSees(RcMessage m) {
        return MessageAudience.visibleTo(Viewer.PARENT, room, m);
    }

    private boolean tutorSees(RcMessage m) {
        return MessageAudience.visibleTo(Viewer.TUTOR, room, m);
    }

    @Test
    void plainMessagesAndSystemAccountArePublic() {
        for (RcMessage m : List.of(message("ep_u6", null, null), message("ep_u4", null, null), message("ep_admin", null, null))) {
            assertTrue(parentSees(m) && tutorSees(m));
        }
    }

    @Test
    void staffPrivateMessageIsVisibleToChosenSideOnly() {
        RcMessage toParent = message("ep_u9", true, MessageAudience.PARENT);
        assertTrue(parentSees(toParent));
        assertFalse(tutorSees(toParent));
        assertTrue(MessageAudience.visibleTo(Viewer.STAFF, room, toParent));

        RcMessage toTutor = message("ep_u9", true, MessageAudience.TUTOR);
        assertFalse(parentSees(toTutor));
        assertTrue(tutorSees(toTutor));
    }

    @Test
    void privateReplyFromTutorIsHiddenFromParent() {
        RcMessage reply = message("ep_u4", false, MessageAudience.TUTOR);

        assertFalse(parentSees(reply));
        assertFalse(MessageAudience.isPublic(room, reply));
    }

    @Test
    void staffMessageWithoutOrWithUnknownAudienceIsHidden() {
        for (RcMessage m : List.of(message("ep_u9", null, null), message("ep_u9", true, null), message("ep_u9", true, 7))) {
            assertFalse(parentSees(m));
            assertFalse(tutorSees(m));
        }
    }

    @Test
    void unread_ignoresMessagesTheViewerCannotSee() {
        RocketChatClient client = mock(RocketChatClient.class);
        RocketChatAccountService accounts = mock(RocketChatAccountService.class);
        when(accounts.withUserAuth(anyLong(), any())).thenAnswer(inv -> {
            Function<Auth, Object> action = inv.getArgument(1);
            return action.apply(new Auth("u", "t"));
        });
        when(client.history(any(), eq("rc5"), anyInt(), isNull())).thenReturn(List.of(message("ep_u9", true, MessageAudience.PARENT)));
        ChatRoomService service = new ChatRoomService(null, null, accounts, client, null, null, null);
        Map<String, Subscription> subscriptions = Map.of("rc5", new Subscription(1, "2026-12-02T07:00:00Z"));

        assertEquals(0, service.unreadOf(room, Viewer.TUTOR, 4L, subscriptions));
        assertEquals(1, service.unreadOf(room, Viewer.PARENT, 6L, subscriptions));
    }
}
