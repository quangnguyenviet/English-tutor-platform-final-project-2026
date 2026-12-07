const DAY_LABEL = { 1: "T2", 2: "T3", 3: "T4", 4: "T5", 5: "T6", 6: "T7", 7: "CN" };
const formatTime = (value) => (value ? String(value).slice(0, 5) : "");

export const TUITION_WEEKS = 4;

/** Nhãn + tông màu theo trạng thái khoản học phí. */
export const TUITION_STATUS = {
  PAID: { label: "Đã đóng", tone: "emerald" },
  CANCELLED: { label: "Đã hủy", tone: "rose" },
  DEFAULT: { label: "Chờ đóng", tone: "amber" },
};

export const tuitionStatus = (status) => TUITION_STATUS[status] || TUITION_STATUS.DEFAULT;

/** Lọc theo ô chọn trạng thái: "all" | "due" | "paid". */
export function matchesTuitionFilter(item, filter) {
  if (filter === "all") return true;
  if (filter === "paid") return item.status === "PAID";
  return item.status !== "PAID" && item.status !== "CANCELLED";
}

/** 200000 -> "200k"; 1500000 -> "1,5tr". */
export function shortMoney(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "";
  if (n >= 1_000_000) return `${String(n / 1_000_000).replace(".", ",")}tr`;
  return `${Math.round(n / 1000)}k`;
}

/**
 * Chia 4 tuần, mỗi tuần một danh sách buổi học.
 * Có lịch cố định khớp số buổi/tuần thì ghi rõ thứ và giờ, ngược lại ghi "Buổi n".
 */
export function buildWeeks(slots, sessionsPerWeek) {
  const perWeek = Number(sessionsPerWeek) || 0;
  const usable = Array.isArray(slots) && slots.length === perWeek;
  const lessons = Array.from({ length: perWeek }, (_, i) =>
    usable
      ? `${DAY_LABEL[slots[i].dayOfWeek] ?? ""} · ${formatTime(slots[i].startTime)}`
      : `Buổi ${i + 1}`,
  );
  return Array.from({ length: TUITION_WEEKS }, (_, w) => ({ week: w + 1, lessons }));
}
