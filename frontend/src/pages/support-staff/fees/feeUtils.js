/** Tiện ích cho trang "Phí nhận lớp" của nhân viên hỗ trợ (trạng thái PayOS: UNPAID / PAID / CANCELLED). */

export const PAGE_SIZE = 10;

export const PAYER_OPTIONS = [
  { value: "", label: "Tất cả người thanh toán" },
  { value: "PARENT", label: "Phụ huynh" },
  { value: "TUTOR", label: "Gia sư" },
];

/** Giá trị dropdown → tham số GET /payments. "Quá hạn" là UNPAID đã qua hạn nộp (backend lọc). */
export const STATUS_OPTIONS = [
  { value: "", label: "Tất cả trạng thái", query: {} },
  { value: "UNPAID", label: "Chưa thanh toán", query: { status: "UNPAID" } },
  { value: "OVERDUE", label: "Quá hạn", query: { overdue: true } },
  { value: "PAID", label: "Đã thanh toán", query: { status: "PAID" } },
  { value: "CANCELLED", label: "Đã hủy", query: { status: "CANCELLED" } },
];

/** Ngày hôm nay theo giờ Việt Nam dạng YYYY-MM-DD, khớp kiểu LocalDate của dueDate. */
function todayVn() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}

export function isOverdue(p) {
  return p?.status === "UNPAID" && !!p.dueDate && p.dueDate < todayVn();
}

export function daysLate(p) {
  if (!p?.dueDate) return 0;
  const ms = new Date(todayVn()) - new Date(p.dueDate);
  return Math.max(0, Math.round(ms / 86_400_000));
}

/** Chỉ quá hạn (đỏ) và đã thanh toán (xanh lá) có màu; còn lại xám cho đỡ rối mắt. */
export function feeStatusMeta(p) {
  if (isOverdue(p)) return { label: `Quá hạn ${daysLate(p)} ngày`, tone: "rose" };
  if (p?.status === "PAID") return { label: "Đã thanh toán", tone: "emerald" };
  if (p?.status === "CANCELLED") return { label: "Đã hủy", tone: "slate" };
  return { label: "Chưa thanh toán", tone: "slate" };
}

export const isParentPayer = (p) => p?.payerType === "PARENT";
export const payerName = (p) => (isParentPayer(p) ? p.parentName : p.tutorName) || "—";
export const payerPhone = (p) => (isParentPayer(p) ? p.parentPhone : p.tutorPhone) || "";
export const payerRole = (p) => (isParentPayer(p) ? "Phụ huynh" : "Gia sư");

/** "2026-12-05" hoặc ISO datetime → "05/12/2026". */
export function formatDay(value) {
  if (!value) return "—";
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Chữ cái đầu của họ và tên: "Lê Văn Thành" → "LT". */
export function initials(name) {
  const words = (name || "?").trim().split(/\s+/);
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase();
}
