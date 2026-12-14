import { createContext, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { notificationPath } from "../../lib/notificationLinks";

export const NOTIFICATIONS_CHANGED = "notifications-changed";

/** Tải lại thông báo ngay (chuông, menu và badge cùng cập nhật), không đợi lượt polling kế tiếp. */
export const refreshNotifications = () => window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED));

export const NotificationsContext = createContext({
  items: [], error: "", markOne: async () => {}, markAll: async () => {},
});

/** Thông báo thật của tài khoản đang đăng nhập, lấy chung từ NotificationsProvider. */
export function useNotifications() {
  const { session } = useAuth();
  const { items, error, markOne, markAll } = useContext(NotificationsContext);
  const navigate = useNavigate();

  async function openItem(item) {
    if (!item.read) await markOne(item.id);
    const path = notificationPath(session?.role, item);
    if (path) navigate(path);
  }

  const unreadItems = items.filter((x) => !x.read);
  const idsOf = (type) => new Set(unreadItems.filter((x) => x.linkEntityType === type).map((x) => x.linkEntityId));
  const unreadChatRoomIds = idsOf("CHAT_ROOM");
  const unreadPostingIds = idsOf("CLASS_REQUEST");

  /** Đã xem một tin đăng: đánh dấu đã đọc mọi thông báo của riêng tin đó. */
  function markPostingRead(postingId) {
    unreadItems
      .filter((x) => x.linkEntityType === "CLASS_REQUEST" && x.linkEntityId === postingId)
      .forEach((x) => markOne(x.id));
  }

  /** Số đối tượng (lớp, quiz...) có thông báo chưa đọc của một loại; truyền classId để chỉ tính một lớp. */
  function unreadCountOf(types, entityId) {
    const list = Array.isArray(types) ? types : [types];
    const ids = new Set(
      unreadItems
        .filter((x) => list.includes(x.linkEntityType) && (entityId == null || String(x.linkEntityId) === String(entityId)))
        .map((x) => `${x.linkEntityType}-${x.linkEntityId}`),
    );
    return ids.size;
  }

  /** Đánh dấu đã đọc mọi thông báo chưa đọc thuộc loại (và đối tượng) đã cho — dùng khi người dùng mở đúng trang đó. */
  function markTypeRead(types, entityId) {
    const list = Array.isArray(types) ? types : [types];
    unreadItems
      .filter((x) => list.includes(x.linkEntityType) && (entityId == null || String(x.linkEntityId) === String(entityId)))
      .forEach((x) => markOne(x.id));
  }

  return {
    unreadCountOf,
    markTypeRead,
    items,
    error,
    unread: unreadItems.length,
    // Badge menu đếm số phòng / số tin đăng có mục mới, khớp với dấu đỏ trong từng trang.
    unreadChatRoomIds,
    unreadChatRooms: unreadChatRoomIds.size,
    unreadPostingIds,
    unreadPostings: unreadPostingIds.size,
    markPostingRead,
    openItem,
    markAll,
  };
}
