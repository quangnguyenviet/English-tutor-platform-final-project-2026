import { bearerHeader } from "./authApi";

const BASE = import.meta.env.VITE_API_BASE_URL;

async function request(path, token, method = "GET") {
  const res = await fetch(`${BASE}/api/v1/notifications${path}`, {
    method,
    headers: { Accept: "application/json", ...bearerHeader(token) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.message || "Không thể tải thông báo.");
  return data.result;
}

export const apiGetNotifications = (token) => request("", token);
export const apiGetUnreadCount = (token) => request("/unread-count", token);
export const apiMarkNotificationRead = (id, token) => request(`/${id}/read`, token, "POST");
export const apiMarkAllNotificationsRead = (token) => request("/read-all", token, "POST");
