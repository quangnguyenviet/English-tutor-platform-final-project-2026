/** Mức cảnh báo theo tổng số lần phụ huynh và gia sư gửi tin vi phạm trong một đoạn chat. */
export function flagLevel(count) {
  if (!count || count < 1) return null;
  if (count >= 5) return { key: "critical", label: "Nghiêm trọng" };
  if (count >= 3) return { key: "warning", label: "Cảnh báo" };
  return { key: "notice", label: "Cần chú ý" };
}

/** Chữ hiển thị thay cho nội dung tin bị chặn khi backend không trả về. */
export function blockedTextOf(event) {
  if (event.blockedText) return event.blockedText;
  try {
    if (JSON.parse(event.detail || "{}").audience > 0) return "Tin riêng: chỉ nhân viên hỗ trợ phụ trách và Quản trị viên xem được";
  } catch {
    // detail hỏng thì coi như không lưu nội dung.
  }
  return "Không lưu nội dung";
}

/** Bỏ các lần chặn tin của nhân viên: chỉ vi phạm của phụ huynh và gia sư mới tính cờ. */
export function isParticipantViolation(event) {
  try {
    return JSON.parse(event.detail || "{}").senderRole !== "STAFF";
  } catch {
    return true;
  }
}
