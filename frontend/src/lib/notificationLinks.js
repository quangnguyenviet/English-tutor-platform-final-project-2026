/** Đường dẫn mở khi bấm thông báo, theo vai trò người nhận; null thì chỉ đánh dấu đã đọc. */
export function notificationPath(role, item) {
  const { linkEntityType: type, linkEntityId: id, linkUrl } = item;
  if (id) {
    if (type === "CLASS_REQUEST") {
      if (role === "receptionist" || role === "admin") return `/${role}/class-requests?requestId=${id}`;
      if (role === "parent") return `/parent/postings?postingId=${id}`;
      if (role === "tutor") return `/tutor/available-classes/${id}`;
    }
    if (type === "CHAT_ROOM" && (role === "parent" || role === "tutor")) return `/${role}/messages/${id}`;
    if (type === "CLASS" && role === "tutor") return `/tutor/classes/${id}`;
    if (type === "CLASS" && role === "receptionist") return "/receptionist/class-management/trial";
    if (type === "PAYMENT" && role === "tutor") return `/tutor/payments/${id}`;
    if (type === "PAYMENT" && role === "parent") return "/parent/payments";
    if (type === "PAYMENT" && role === "receptionist") return "/receptionist/class-management/trial";
  }
  if (type === "TUTOR_PAYOUT" && role === "tutor") return "/tutor/payments";
  if (type === "TRIAL_REPORT" && (role === "receptionist" || role === "admin")) return `/${role}/class-management/failed`;
  if (type === "COMPLAINT" && role === "receptionist") return "/receptionist/complaints";
  return linkUrl?.startsWith("/") ? linkUrl : null;
}
