import { TEACHING_MODE_LABELS } from "../../../lib/classroomApi";

/** Quá số giờ này sau khi kết thúc buổi dạy thử mà gia sư chưa báo cáo thì là báo cáo muộn (khớp backend). */
export const LATE_HOURS = 24;
export const PAGE_SIZE = 20;

/** Trạng thái con của lớp đang dạy thử (trialState từ API). */
export const TRIAL_STATE = {
  NOT_REPORTED: { label: "Chưa báo cáo", tone: "slate" },
  LATE: { label: "Báo cáo muộn", tone: "rose" },
  AWAITING: { label: "Chờ xác nhận", tone: "amber" },
  TUITION: { label: "Chờ đóng học phí", tone: "blue" },
};

/** Badge trạng thái của một lớp, theo nhóm của nó. */
export function statusMeta(c) {
  if (c.status === "ACTIVE") return { label: "Đang học", tone: "emerald" };
  if (c.status === "LOCKED") return { label: "Bị khóa, chờ đóng học phí", tone: "rose" };
  if (c.status === "CANCELLED") return { label: "Đã hủy", tone: "slate" };
  return TRIAL_STATE[c.trialState] || TRIAL_STATE.NOT_REPORTED;
}

/** Ba submenu của "Quản lý lớp học": tiêu đề, bộ lọc và cột bảng của từng trang. */
export const SECTIONS = {
  trial: {
    status: "TRIAL",
    title: "Lớp đang dạy thử",
    filterLabel: "Tất cả trạng thái",
    filters: Object.entries(TRIAL_STATE).map(([value, m]) => ({ value, label: m.label, countKey: `TRIAL_${value}` })),
    totalKey: "TRIAL",
    columns: ["Lớp / học viên", "Gia sư", "Trạng thái", ""],
    empty: "Chưa có lớp nào đang dạy thử.",
  },
  active: {
    status: "ACTIVE",
    title: "Lớp học chính thức",
    filters: null,
    totalKey: "ACTIVE",
    columns: ["Lớp / học viên", "Gia sư", "Lịch học", ""],
    empty: "Chưa có lớp học chính thức nào.",
  },
  cancelled: {
    status: "CANCELLED",
    title: "Lớp đã hủy",
    filterLabel: "Tất cả giai đoạn",
    filters: [
      { value: "TRIAL", label: "Hủy khi dạy thử", countKey: "CANCELLED_TRIAL" },
      { value: "ACTIVE", label: "Hủy khi đang học", countKey: "CANCELLED_ACTIVE" },
    ],
    totalKey: "CANCELLED",
    columns: ["Lớp / học viên", "Gia sư", "Giai đoạn", "Ngày hủy", ""],
    empty: "Chưa có lớp nào bị hủy.",
  },
};

export const fmtDate = (value) => (value ? new Date(value).toLocaleDateString("vi-VN") : "");
export const fmtDateTime = (value) =>
  value ? new Date(value).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "";
export const fmtTime = (value) => (value ? String(value).slice(0, 5) : "");
export const fmtMoney = (value) => (value == null ? "" : `${Number(value).toLocaleString("vi-VN")} đ/buổi`);
export const modeLabel = (mode) => TEACHING_MODE_LABELS[mode] || mode || "";

export const trialSlot = (c) =>
  c.trialDate ? `${fmtDate(c.trialDate)} · ${fmtTime(c.trialStartTime)}–${fmtTime(c.trialEndTime)}` : "";

/** "T2 18:00-19:30, T5 18:00-19:30" → ["T2 18:00-19:30", "T5 18:00-19:30"]. */
export const scheduleLines = (c) => (c.scheduleSummary ? c.scheduleSummary.split(", ") : []);

/** Số giờ đã trôi qua kể từ khi kết thúc buổi dạy thử (âm nếu chưa tới). */
function hoursSinceTrialEnd(c) {
  if (!c.trialDate || !c.trialEndTime) return null;
  const end = new Date(`${c.trialDate}T${fmtTime(c.trialEndTime)}:00`);
  return (Date.now() - end.getTime()) / 36e5;
}

/** "Trễ 1 ngày 14 giờ" — tính từ mốc hạn báo cáo (kết thúc buổi dạy thử + 24 giờ). */
export function lateLabel(c) {
  const h = Math.max(0, Math.floor((hoursSinceTrialEnd(c) ?? 0) - LATE_HOURS));
  const d = Math.floor(h / 24);
  return `Trễ ${d ? `${d} ngày ` : ""}${h % 24} giờ`;
}

/** Lớp đang chờ lễ tân: chờ xác nhận báo cáo, hoặc đã đóng học phí chờ chuyển chính thức. */
export const needsAction = (c) =>
  c.status !== "ACTIVE" && c.status !== "CANCELLED" &&
  (c.trialState === "AWAITING" || (c.trialState === "TUITION" && c.tuitionStatus === "PAID"));

const TUITION_LABEL = {
  UNPAID: "Đã gửi yêu cầu học phí",
  PENDING: "Phụ huynh đang thanh toán",
  PAID: "Phụ huynh đã đóng, chờ chuyển chính thức",
};

/**
 * Tiến trình xuyên suốt của một lớp. Đường thành công: Đặt lịch → Gia sư báo cáo → Lễ tân xác nhận →
 * (Phụ huynh đóng học phí) → Học chính thức; nhánh thất bại rẽ sang Ghép lại / Hủy lớp.
 * Mỗi bước: { label, state: "" | "cur" | "done" | "bad", sub, late }.
 */
export function buildProgress(c) {
  const step = (label, state = "", sub = "", late = false) => ({ label, state, sub, late });
  const wasActive = c.status === "ACTIVE" || c.cancelStage === "ACTIVE";
  const hasTuition = Boolean(c.tuitionStatus);
  const book = step("Đặt lịch dạy thử", c.trialDate || wasActive ? "done" : "cur",
    trialSlot(c) || (wasActive ? "" : "Gia sư chưa đặt lịch"));
  const failed = c.trialReportOutcome === "FAILED";
  const report = c.trialReportOutcome
    ? step(failed ? "Gia sư báo thất bại" : "Gia sư báo thành công", failed ? "bad" : "done", fmtDateTime(c.trialReportAt))
    : wasActive ? step("Gia sư báo thành công", "done") : step("Gia sư báo cáo");

  if (wasActive) {
    const list = [book, report, step("Lễ tân xác nhận", "done")];
    if (hasTuition) list.push(step("Phụ huynh đóng học phí", "done"));
    list.push(step("Học chính thức", c.status === "ACTIVE" ? "cur" : "done", c.activeFrom ? `Từ ${fmtDate(c.activeFrom)}` : ""));
    if (c.status === "CANCELLED") list.push(step("Đã hủy lớp", "bad", fmtDateTime(c.cancelledAt)));
    return list;
  }
  if (c.status === "CANCELLED") {
    return [book, report, step("Đã hủy lớp", "bad", fmtDateTime(c.cancelledAt))];
  }

  if (c.trialDate && !c.trialReportOutcome) {
    report.state = "cur";
    report.sub = c.trialState === "LATE" ? lateLabel(c) : "Chờ gia sư báo cáo sau buổi dạy thử";
    report.late = c.trialState === "LATE";
  }
  const confirm = step("Lễ tân xác nhận",
    c.trialState === "AWAITING" ? "cur" : c.trialState === "TUITION" ? "done" : "",
    c.trialState === "AWAITING" ? "Đang chờ xác nhận" : "");
  if (failed) return [book, report, confirm, step("Ghép lại gia sư hoặc hủy lớp")];
  const paid = c.tuitionStatus === "PAID";
  return [
    book, report, confirm,
    step("Phụ huynh đóng học phí", c.trialState !== "TUITION" ? "" : paid ? "done" : "cur",
      c.trialState === "TUITION" ? TUITION_LABEL[c.tuitionStatus] || "" : ""),
    step("Học chính thức", paid ? "cur" : "", paid ? "Chờ lễ tân chuyển sang chính thức" : ""),
  ];
}
