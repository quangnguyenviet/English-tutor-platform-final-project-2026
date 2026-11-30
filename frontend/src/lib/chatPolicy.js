/**
 * Tần suất hiện thông báo chính sách trước khi phụ huynh vào phòng chat:
 * lần đầu tiên, sau đó nhắc lại mỗi 30 ngày hoặc khi nội dung chính sách đổi phiên bản.
 * Lưu theo từng tài khoản trên trình duyệt (đổi thiết bị thì hiện lại).
 */
export const CHAT_POLICY_VERSION = 1;
export const CHAT_POLICY_REMIND_DAYS = 30;

const REMIND_MS = CHAT_POLICY_REMIND_DAYS * 24 * 60 * 60 * 1000;
const storageKey = (userId) => `ep_chatPolicyAck:${userId ?? "unknown"}`;

/** `ack` là bản ghi đã đồng ý `{ version, at }`, hoặc null nếu chưa từng đồng ý. */
export function isAckExpired(ack, now = Date.now()) {
  if (!ack || ack.version !== CHAT_POLICY_VERSION || !Number.isFinite(ack.at)) return true;
  return now - ack.at >= REMIND_MS;
}

export function isChatPolicyDue(userId, now = Date.now()) {
  try {
    return isAckExpired(JSON.parse(localStorage.getItem(storageKey(userId))), now);
  } catch {
    return true;
  }
}

export function saveChatPolicyAck(userId, now = Date.now()) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify({ version: CHAT_POLICY_VERSION, at: now }));
  } catch {
    // Trình duyệt chặn lưu trữ: thông báo sẽ hiện lại ở lần vào sau.
  }
}
