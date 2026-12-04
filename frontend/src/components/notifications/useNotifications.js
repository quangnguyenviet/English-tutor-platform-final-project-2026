import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { apiGetNotifications, apiMarkAllNotificationsRead, apiMarkNotificationRead } from "../../lib/notificationApi";
import { notificationPath } from "../../lib/notificationLinks";

const CHANGED = "notifications-changed";
const POLL_MS = 20000;

/** Danh sách thông báo thật, tự tải lại; chuông, menu và trang thông báo đồng bộ qua sự kiện CHANGED. */
export function useNotifications() {
  const { token, session } = useAuth();
  const authToken = token || session?.token;
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    if (!authToken) return;
    apiGetNotifications(authToken)
      .then((list) => { setItems(list || []); setError(""); })
      .catch((e) => setError(e.message));
  }, [authToken]);

  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_MS);
    window.addEventListener(CHANGED, load);
    return () => {
      clearInterval(timer);
      window.removeEventListener(CHANGED, load);
    };
  }, [load]);

  const notifyChanged = () => window.dispatchEvent(new Event(CHANGED));

  async function openItem(item) {
    if (!item.read) {
      setItems((current) => current.map((x) => (x.id === item.id ? { ...x, read: true } : x)));
      await apiMarkNotificationRead(item.id, authToken).catch(() => {});
      notifyChanged();
    }
    const path = notificationPath(session?.role, item);
    if (path) navigate(path);
  }

  async function markAll() {
    await apiMarkAllNotificationsRead(authToken).catch((e) => setError(e.message));
    notifyChanged();
  }

  return { items, error, unread: items.filter((x) => !x.read).length, openItem, markAll };
}
