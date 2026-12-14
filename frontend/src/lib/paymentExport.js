/** Xuất danh sách khoản thu đang lọc ra file Excel (.xlsx). */
import { apiSearchPayments } from "./paymentApi";

const PAGE_SIZE = 100; // trần size của backend

/** Lấy hết mọi trang theo bộ lọc, không chỉ trang đang hiển thị. */
export async function fetchAll(query) {
  const items = [];
  for (let page = 0; ; page += 1) {
    const result = await apiSearchPayments({ ...query, page, size: PAGE_SIZE });
    items.push(...(result?.items || []));
    if (page + 1 >= (result?.totalPages ?? 0)) return items;
  }
}

const viDate = (value) => (value ? new Date(value).toLocaleDateString("vi-VN") : "");

const COLUMNS = [
  ["Mã khoản", 10, (p) => p.id],
  ["Lớp", 32, (p) => p.className || `Lớp #${p.classId}`],
  ["Loại khoản", 18, (p) => (p.payerType === "PARENT" ? "Học phí phụ huynh" : "Phí gia sư")],
  ["Phụ huynh", 22, (p) => p.parentName],
  ["SĐT phụ huynh", 15, (p) => p.parentPhone],
  ["Gia sư", 22, (p) => p.tutorName],
  ["SĐT gia sư", 15, (p) => p.tutorPhone],
  ["Học viên", 22, (p) => p.studentName],
  ["Số tiền (VND)", 16, (p) => Number(p.amount || 0)],
  ["Trạng thái", 16, (p) => (p.status === "PAID" ? "Đã thu" : p.status === "CANCELLED" ? "Đã huỷ" : "Chờ thanh toán")],
  ["Hạn nộp", 13, (p) => viDate(p.dueDate && `${p.dueDate}T00:00:00`)],
  ["Ngày thu", 13, (p) => viDate(p.paidAt)],
];

function toCell(value) {
  if (typeof value === "number") return { value, type: Number, format: "#,##0" };
  return { value: value == null ? "" : String(value), type: String };
}

/** Trả về số khoản đã xuất; 0 thì không tạo file. */
export async function exportPayments(query, fileName) {
  const items = await fetchAll(query);
  if (!items.length) return 0;
  const header = COLUMNS.map(([title]) => ({ value: title, fontWeight: "bold" }));
  const rows = items.map((p) => COLUMNS.map(([, , get]) => toCell(get(p))));
  const total = items.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const footer = COLUMNS.map(() => null);
  footer[7] = { value: "Tổng cộng", type: String, fontWeight: "bold" };
  footer[8] = { ...toCell(total), fontWeight: "bold" };

  const { default: writeExcelFile } = await import("write-excel-file/browser");
  await writeExcelFile([header, ...rows, footer], {
    columns: COLUMNS.map(([, width]) => ({ width })),
  }).toFile(fileName);
  return items.length;
}
