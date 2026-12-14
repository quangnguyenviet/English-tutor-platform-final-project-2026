package com.mycompany.englishtutor.module.messaging.service;

import com.mycompany.englishtutor.module.messaging.rocketchat.RocketChatClient.RcMessage;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Room;
import com.mycompany.englishtutor.module.messaging.service.ChatRoomService.Viewer;

/**
 * Ai được thấy một tin nhắn. Phụ huynh và gia sư cùng là thành viên phòng Rocket.Chat nên backend là nơi duy nhất
 * lọc tin riêng; mọi đường đọc tin phải đi qua lớp này. Tin riêng ngoài người trong cuộc chỉ dành cho nhân viên hỗ trợ phụ
 * trách và Quản trị viên (nhân viên hỗ trợ khác không vào được đoạn chat, xem {@code ChatRoomService.requireAccess}).
 */
public final class MessageAudience {

    /** Cả phụ huynh và gia sư. */
    public static final int ALL = 0;
    /** Riêng phụ huynh (nhân viên hỗ trợ nhắn riêng, hoặc phụ huynh trả lời riêng). */
    public static final int PARENT = 1;
    /** Riêng gia sư (tương tự). */
    public static final int TUTOR = 2;

    private MessageAudience() {}

    /** Tin do nhân viên gửi: có đánh dấu, hoặc người gửi là người dùng không thuộc hai bên của phòng. */
    public static boolean fromStaff(Room room, RcMessage message) {
        Long sender = RocketChatAccountService.userIdOf(message.username());
        return Boolean.TRUE.equals(message.fromStaff())
                || (sender != null && !sender.equals(room.parentUserId()) && !sender.equals(room.tutorId()));
    }

    /** Tin cả phòng cùng xem được. */
    public static boolean isPublic(Room room, RcMessage message) {
        return visibleTo(Viewer.PARENT, room, message) && visibleTo(Viewer.TUTOR, room, message);
    }

    public static boolean visibleTo(Viewer viewer, Room room, RcMessage message) {
        if (viewer == Viewer.STAFF) {
            return true;
        }
        Integer audience = message.audience();
        if (message.blocked() && (audience == null || audience == ALL)) {
            // Tin bị chặn luôn là tin riêng của người gửi; thiếu audience thì ẩn thay vì hiểu nhầm là cả phòng.
            return false;
        }
        if (audience == null) {
            // Tin của nhân viên mà thiếu đánh dấu thì ẩn; tin thường của hai bên là tin cả phòng.
            return !fromStaff(room, message);
        }
        return audience == ALL
                || (audience == PARENT && viewer == Viewer.PARENT)
                || (audience == TUTOR && viewer == Viewer.TUTOR);
    }
}
