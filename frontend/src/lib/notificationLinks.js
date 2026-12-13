/** Đường dẫn mở khi bấm thông báo, theo vai trò người nhận; null thì chỉ đánh dấu đã đọc. */
export function notificationPath(role, item) {
  const { linkEntityType: type, linkEntityId: id, linkUrl, title } = item;
  if (id) {
    if (type === "QUIZ" && role === "student") return `/student/exercises/${id}`;
    // Thông báo quiz cũ chỉ lưu mã lớp: mở tab bài tập của lớp.
    if (type === "CLASS" && role === "student" && title === "Quiz mới được giao") return `/student/classes/${id}/exercises`;
    if (type === "CLASS" && role === "student") return `/student/classes/${id}`;
    if (type === "CLASS_CHAT") return role === "student" ? `/student/classes/${id}/messages` : `/${role}/classes/${id}/messages`;
    if (type === "CLASS_MATERIAL" && role === "student") return `/student/classes/${id}/materials`;
    if (type === "CLASS_SCHEDULE" && role === "student") return `/student/classes/${id}/schedule`;
    if (type === "CLASS_REQUEST") {
      if (role === "support-staff" || role === "admin") return `/${role}/class-requests?requestId=${id}`;
      if (role === "parent") return `/parent/postings?postingId=${id}`;
      if (role === "tutor") return `/tutor/available-classes/${id}`;
    }
    if (type === "CHAT_ROOM" && (role === "parent" || role === "tutor")) return `/${role}/messages/${id}`;
    if (type === "CLASS" && role === "tutor") return `/tutor/classes/${id}`;
    if (type === "CLASS" && role === "support-staff") return "/support-staff/class-management/trial";
    if (type === "PAYMENT" && role === "tutor") return `/tutor/payments/${id}`;
    if (type === "PAYMENT" && role === "parent") return "/parent/payments";
    if (type === "PAYMENT" && role === "support-staff") return "/support-staff/class-management/trial";
  }
  if (type === "TUTOR_PAYOUT" && role === "tutor") return "/tutor/payments";
  if (type === "TRIAL_REPORT" && (role === "support-staff" || role === "admin")) return `/${role}/class-management/failed`;
  if (type === "COMPLAINT" && role === "support-staff") return "/support-staff/complaints";
  if (type === "ABNORMAL_TRANSACTION") {
    if (role === "accountant") return "/accountant/payment-transactions";
    if (role === "support-staff" || role === "admin") return `/${role}/complaints?tab=abnormal`;
  }
  return linkUrl?.startsWith("/") ? linkUrl : null;
}
