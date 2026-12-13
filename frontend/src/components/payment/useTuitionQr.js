import { useCallback, useEffect, useRef, useState } from "react";

const POLL_MS = 10_000;

/**
 * Lấy mã QR học phí ngay khi còn phải thu và hỏi PayOS định kỳ.
 * Nhân viên hỗ trợ và phụ huynh nhận cùng một mã chừng nào mã còn hạn.
 */
export function useTuitionQr({ enabled, amount, createQr, sync, reload }) {
  const [qr, setQr] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const actions = useRef(null);
  actions.current = { createQr, sync, reload };

  // Hỏi PayOS lỗi thì vẫn tải lại: webhook có thể đã ghi nhận rồi.
  const check = useCallback(
    () => actions.current.sync().catch(() => {}).then(() => actions.current.reload()),
    [],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // Hỏi PayOS trước: mã cũ có thể đã được trả tiền, tạo mã mới sẽ làm mất ghi nhận.
      await actions.current.sync().catch(() => {});
      setQr(await actions.current.createQr());
    } catch (e) {
      setError(e.message);
    } finally {
      await actions.current.reload();
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    refresh();
    const timer = window.setInterval(check, POLL_MS);
    return () => window.clearInterval(timer);
  }, [enabled, amount, refresh, check]);

  return { qr, loading, error, refresh };
}
