/** Các kỳ lọc doanh thu (tuần/tháng/quý/năm) cho dropdown; kỳ mới nhất đứng đầu. */

export const PERIOD_TYPES = [
  { key: "all", label: "Toàn thời gian" },
  { key: "week", label: "Theo tuần" },
  { key: "month", label: "Theo tháng" },
  { key: "quarter", label: "Theo quý" },
  { key: "year", label: "Theo năm" },
  { key: "day", label: "Chọn ngày" },
  { key: "range", label: "Khoảng ngày" },
];

const iso = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const viFull = (value) => value.split("-").reverse().join("/");
const short = (d) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
const option = (from, to, label) => ({ value: iso(from), label, paidFrom: iso(from), paidTo: iso(to) });

export const todayIso = () => iso(new Date());

/** Kỳ do người dùng tự nhập cho "day" và "range"; chưa nhập ngày nào thì trả undefined. */
export function customPeriod(type, day, from, to) {
  if (type === "day" && day) return { paidFrom: day, paidTo: day, label: `Ngày ${viFull(day)}` };
  if (type === "range" && (from || to)) {
    const label = [from && `từ ${viFull(from)}`, to && `đến ${viFull(to)}`].filter(Boolean).join(" ");
    return { paidFrom: from || undefined, paidTo: to || undefined, label: label[0].toUpperCase() + label.slice(1) };
  }
  return undefined;
}

/** Danh sách kỳ chọn được theo loại; "all" trả mảng rỗng. */
export function periodOptions(type, now = new Date()) {
  const y = now.getFullYear();
  const m = now.getMonth();
  if (type === "week") {
    const monday = now.getDate() - ((now.getDay() + 6) % 7);
    return Array.from({ length: 12 }, (_, i) => {
      const from = new Date(y, m, monday - 7 * i);
      const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
      return option(from, to, `${short(from)} - ${short(to)}/${to.getFullYear()}`);
    });
  }
  if (type === "month") {
    return Array.from({ length: 12 }, (_, i) => {
      const from = new Date(y, m - i, 1);
      const to = new Date(y, m - i + 1, 0);
      return option(from, to, `Tháng ${from.getMonth() + 1}/${from.getFullYear()}`);
    });
  }
  if (type === "quarter") {
    const start = m - (m % 3);
    return Array.from({ length: 8 }, (_, i) => {
      const from = new Date(y, start - 3 * i, 1);
      const to = new Date(y, start - 3 * i + 3, 0);
      return option(from, to, `Quý ${from.getMonth() / 3 + 1}/${from.getFullYear()}`);
    });
  }
  if (type === "year") {
    return Array.from({ length: 5 }, (_, i) =>
      option(new Date(y - i, 0, 1), new Date(y - i, 11, 31), `Năm ${y - i}`));
  }
  return [];
}
