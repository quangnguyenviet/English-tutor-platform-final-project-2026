import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { apiGetNotifications, apiMarkAllNotificationsRead, apiMarkNotificationRead } from "../../lib/notificationApi";
import { NotificationsContext, NOTIFICATIONS_CHANGED, refreshNotifications } from "./useNotifications";

const POLL_MS = 20000;
// Học viên có chuông riêng; admin và kế toán chưa dùng thông báo thật.
const ROLES = ["parent", "tutor", "receptionist"];

/** Một vòng polling duy nhất cho chuông, menu và trang thông báo. */
export default function NotificationsProvider({ children }) {
  const { token, session } = useAuth();
  const authToken = ROLES.includes(session?.role) ? token || session?.token : null;
  // Gắn dữ liệu với token đã tải để đổi tài khoản không thấy thông báo của người trước.
  const [data, setData] = useState({ token: null, items: [] });
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (!authToken) return;
    apiGetNotifications(authToken)
      .then((list) => { setData({ token: authToken, items: list || [] }); setError(""); })
      .catch((e) => setError(e.message));
  }, [authToken]);

  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_MS);
    window.addEventListener(NOTIFICATIONS_CHANGED, load);
    return () => {
      clearInterval(timer);
      window.removeEventListener(NOTIFICATIONS_CHANGED, load);
    };
  }, [load]);

  const markOne = useCallback(async (id) => {
    setData((current) => ({ ...current, items: current.items.map((x) => (x.id === id ? { ...x, read: true } : x)) }));
    await apiMarkNotificationRead(id, authToken).catch(() => {});
    refreshNotifications();
  }, [authToken]);

  const markAll = useCallback(async () => {
    await apiMarkAllNotificationsRead(authToken).catch((e) => setError(e.message));
    refreshNotifications();
  }, [authToken]);

  const items = authToken && data.token === authToken ? data.items : [];

  return (
    <NotificationsContext.Provider value={{ items, error, markOne, markAll }}>
      {children}
    </NotificationsContext.Provider>
  );
}
