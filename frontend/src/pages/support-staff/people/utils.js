import { useEffect, useState } from "react";

export const PAGE_SIZE = 20;

// Nhãn tiếng Việt và tông màu Badge cho từng trạng thái hồ sơ gia sư.
export const TUTOR_STATUS = {
  PENDING: { label: "Chờ duyệt", tone: "amber" },
  ACTIVE: { label: "Đang hoạt động", tone: "emerald" },
  INACTIVE: { label: "Ngưng hoạt động", tone: "slate" },
  REJECTED: { label: "Từ chối", tone: "rose" },
  INCOMPLETE: { label: "Chưa hoàn thiện", tone: "slate" },
};

// Nhãn và tông màu cho trạng thái học sinh.
export const STUDENT_STATUS = {
  ACTIVE: { label: "Đang hoạt động", tone: "emerald" },
  INACTIVE: { label: "Ngưng hoạt động", tone: "slate" },
};

// Nhãn và tông màu cho trạng thái lớp hiển thị trong ngăn chi tiết.
export const CLASS_STATUS = {
  TRIAL: { label: "Đang dạy thử", tone: "amber" },
  ACTIVE: { label: "Đang học", tone: "emerald" },
};

// Nhãn học vấn hiển thị từ mã của BE.
export const EDUCATION_LABEL = { STUDENT: "Sinh viên", GRADUATED: "Đã tốt nghiệp", LECTURER: "Giảng viên" };

// Các lựa chọn của ô lọc cấp học (giá trị rỗng = mọi cấp).
export const LEVEL_OPTIONS = [
  { value: "", label: "Mọi cấp học" },
  { value: "TIEU_HOC", label: "Tiểu học" },
  { value: "THCS", label: "THCS" },
  { value: "THPT", label: "THPT" },
  { value: "KHAC", label: "Khác" },
];

// Lấy chữ cái đầu của hai từ cuối trong họ tên làm ảnh đại diện chữ (ví dụ 'Nguyễn Minh Khôi' -> 'MK').
export function initialsOf(name) {
  return (name || "?")
    .trim()
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

// Định dạng ngày kiểu Việt Nam; rỗng hoặc sai thì hiện '—'.
export function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("vi-VN");
}

// Class Tailwind dùng chung cho các ô chọn (select) ở thanh lọc.
export const selectClass =
  "h-10 min-w-0 flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:flex-none dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:focus:ring-blue-950";

// Hook trì hoãn giá trị: chỉ cập nhật sau khi ngừng đổi 350 ms, tránh gọi API ở mỗi phím gõ trong ô tìm kiếm.
export function useDebounced(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

/** Gọi API cho từng mục, trả về số thành công / thất bại và lỗi đầu tiên. */
export async function runEach(items, fn) {
  const results = await Promise.allSettled(items.map(fn));
  const failed = results.filter((r) => r.status === "rejected");
  return { ok: results.length - failed.length, failed: failed.length, firstError: failed[0]?.reason?.message };
}

/** Báo kết quả gọi nhiều mục bằng toast. */
export function reportResult(toast, { ok, failed, firstError }, doneText) {
  if (ok) toast.success(doneText(ok));
  if (failed) toast.error(`${failed} mục thất bại${firstError ? `: ${firstError}` : ""}`);
}

/** Tải hết các trang (size 100) rồi tải file CSV UTF-8 có BOM để Excel đọc đúng tiếng Việt. */
export async function exportCsv({ fetchPage, columns, filename }) {
  const rows = [];
  for (let page = 0; ; page += 1) {
    const res = await fetchPage(page, 100);
    rows.push(...(res.items || []));
    if (page + 1 >= (res.totalPages || 0)) break;
  }
  const escape = (v) => {
    const s = v == null ? "" : String(v);
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const lines = [columns.map((c) => escape(c.label)).join(","), ...rows.map((r) => columns.map((c) => escape(c.value(r))).join(","))];
  const blob = new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return rows.length;
}
