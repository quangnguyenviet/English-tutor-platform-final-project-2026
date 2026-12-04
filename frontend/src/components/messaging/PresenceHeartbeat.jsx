import { useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { apiPingPresence } from "../../lib/messagingApi";

const PING_MS = 30_000;

/**
 * Báo "đang online" khi người dùng đã đăng nhập đang mở web (bất kỳ trang nào). Không hiển thị gì.
 * Tab chạy nền vẫn ping (trình duyệt có thể giãn nhịp nhưng vẫn dưới ngưỡng offline của backend).
 */
export default function PresenceHeartbeat() {
  const { token } = useAuth();

  useEffect(() => {
    if (!token) return undefined;
    const ping = () => apiPingPresence(token).catch(() => {});
    ping();
    const timer = setInterval(ping, PING_MS);
    // Quay lại tab thì ping ngay để hiện online mà không chờ hết nhịp.
    const onVisible = () => document.visibilityState === "visible" && ping();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [token]);

  return null;
}
