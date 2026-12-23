/**
 * Mô hình dữ liệu & tiện ích thuần cho đơn yêu cầu hủy lớp / ghép lại và khoản chuyển của Kế toán
 * (không phụ thuộc React). Quy tắc bám theo Quy định website I.7, II.7 và API_DESIGN mục 3.9.
 */
import { PROOF_ALLOWED_TYPES, PROOF_MAX_BYTES, formatVnd } from "./paymentModel.js";

export { formatVnd, formatDateTime, parseMoneyInput } from "./paymentModel.js";

// Trạng thái đơn khiếu nại - phải khớp enum ComplaintStatus của BE: PENDING (chờ xử lý) -> PROCESSING (chờ Kế toán chuyển) -> RESOLVED; NEEDS_INFO khi Kế toán trả lại; REJECTED/CANCELLED là kết thúc.
export const COMPLAINT_STATUS = {
  PENDING: "PENDING",
  PROCESSING: "PROCESSING",
  NEEDS_INFO: "NEEDS_INFO",
  RESOLVED: "RESOLVED",
  REJECTED: "REJECTED",
  CANCELLED: "CANCELLED",
};

// Tình huống khiếu nại (case_type) do BE tính theo trạng thái lớp và vai trò người khiếu nại; FE chỉ dùng để hiển thị nhãn.
export const COMPLAINT_CASE = {
  TRIAL: "TRIAL",
  FIRST_MONTH_CANCEL: "FIRST_MONTH_CANCEL",
  PARENT_REQUEST: "PARENT_REQUEST",
  TUTOR_PARENT_FAULT: "TUTOR_PARENT_FAULT",
  TUTOR_FORCE_MAJEURE: "TUTOR_FORCE_MAJEURE",
  TUTOR_ABANDONED: "TUTOR_ABANDONED",
};

// Hướng xử lý mong muốn đối với lớp: CANCELLED (hủy hẳn lớp) hoặc REMATCH (đổi sang gia sư khác).
export const REQUEST_OUTCOME = {
  CANCELLED: "CANCELLED",
  REMATCH: "REMATCH",
};

// Trạng thái một khoản chuyển tiền của Kế toán (bảng refunds/disbursements): PENDING -> PAID, hoặc REJECTED khi bị trả lại.
export const REFUND_STATUS = {
  PENDING: "PENDING",
  PAID: "PAID",
  REJECTED: "REJECTED",
};

// Số tệp minh chứng tối đa khi giải quyết đơn - phải bằng giới hạn kiểm ở BE (ComplaintService.validateEvidence).
export const MAX_EVIDENCE_FILES = 5;

/** Bộ lọc trạng thái của trang xử lý đơn: `statuses` gửi lên API, đếm bằng tổng counts. */
export const COMPLAINT_FILTERS = [
  { key: "TODO", label: "Cần xử lý", statuses: ["PENDING", "NEEDS_INFO"] },
  { key: "PROCESSING", label: "Chờ kế toán", statuses: ["PROCESSING"] },
  { key: "DONE", label: "Đã xong", statuses: ["RESOLVED", "REJECTED", "CANCELLED"] },
  { key: "ALL", label: "Tất cả", statuses: [] },
];

/** Số đơn của một bộ lọc từ kết quả /complaints/counts. */
export function filterCount(filter, counts) {
  if (!counts) return null;
  const keys = filter.statuses.length ? filter.statuses : Object.keys(counts);
  return keys.reduce((sum, k) => sum + (Number(counts[k]) || 0), 0);
}

/** "Hôm nay 08:20", "Hôm qua 16:05" hoặc "3 ngày trước". */
export function formatReceived(value, now = new Date()) {
  if (!value) return "—";
  const d = new Date(value);
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((startOf(now) - startOf(d)) / 864e5);
  const time = d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  if (days <= 0) return `Hôm nay ${time}`;
  if (days === 1) return `Hôm qua ${time}`;
  return `${days} ngày trước`;
}

/** Các tab của trang xử lý đơn. */
export const COMPLAINT_TABS = [
  { key: COMPLAINT_STATUS.PENDING, label: "Chờ xử lý" },
  { key: COMPLAINT_STATUS.PROCESSING, label: "Chờ kế toán" },
  { key: COMPLAINT_STATUS.NEEDS_INFO, label: "Cần bổ sung" },
  { key: COMPLAINT_STATUS.RESOLVED, label: "Đã xử lý" },
  { key: COMPLAINT_STATUS.REJECTED, label: "Đã từ chối" },
  { key: COMPLAINT_STATUS.CANCELLED, label: "Đã rút" },
];

/** 3 tab chuyển khoản của Kế toán. */
export const REFUND_TABS = [
  { key: REFUND_STATUS.PENDING, label: "Chờ chuyển" },
  { key: REFUND_STATUS.PAID, label: "Đã chuyển" },
  { key: REFUND_STATUS.REJECTED, label: "Đã trả lại" },
];

// Nhãn tiếng Việt + tông màu Badge cho từng trạng thái đơn (tone khớp bảng màu trong frontend/AGENTS.md).
export const COMPLAINT_STATUS_META = {
  PENDING: { label: "Chờ xử lý", tone: "amber" },
  PROCESSING: { label: "Chờ kế toán", tone: "blue" },
  NEEDS_INFO: { label: "Cần bổ sung", tone: "amber" },
  RESOLVED: { label: "Đã xử lý", tone: "emerald" },
  REJECTED: { label: "Đã từ chối", tone: "slate" },
  CANCELLED: { label: "Đã rút", tone: "slate" },
};

// Nhãn + tông màu cho trạng thái khoản chuyển tiền.
export const REFUND_STATUS_META = {
  PENDING: { label: "Chờ Kế toán chuyển", tone: "amber" },
  PAID: { label: "Đã chuyển", tone: "emerald" },
  REJECTED: { label: "Đã trả lại", tone: "rose" },
};

// Nhãn, tông màu và gợi ý ngắn cho từng tình huống khiếu nại, hiện trong form tạo đơn và trang chi tiết.
export const CASE_META = {
  TRIAL: { label: "Dạy thử", tone: "sky", hint: "Học thử không phát sinh tiền." },
  FIRST_MONTH_CANCEL: { label: "Hủy lớp trong tháng đầu", tone: "amber", hint: "Chỉ trả tiền các buổi đã dạy, phần còn lại được hoàn." },
  PARENT_REQUEST: { label: "Phụ huynh yêu cầu", tone: "amber", hint: "Phụ huynh chủ động dừng lớp hoặc đổi gia sư." },
  TUTOR_PARENT_FAULT: { label: "Gia sư dừng do phụ huynh", tone: "amber", hint: "Phụ huynh vi phạm cam kết (hủy buổi, trễ giờ...)." },
  TUTOR_FORCE_MAJEURE: { label: "Gia sư dừng do bất khả kháng", tone: "violet", hint: "Gia sư có lý do chính đáng, không do lỗi hai bên." },
  TUTOR_ABANDONED: { label: "Gia sư bỏ lớp", tone: "rose", hint: "Gia sư tự ý ngừng dạy, không báo trước." },
};

// Nhãn loại khoản chuyển (cột type của khoản): hoàn phụ huynh, hoàn phí nhận lớp cho gia sư, hoàn tiền giao dịch bất thường.
export const TRANSFER_TYPE_LABEL = {
  PARENT_REFUND: "Hoàn tiền cho phụ huynh",
  TUTOR_FEE_REFUND: "Hoàn phí nhận lớp cho gia sư",
  ABNORMAL_REFUND: "Hoàn tiền giao dịch bất thường",
};

// Nhãn + tông màu trạng thái đơn giao dịch bất thường: PENDING -> AWAITING_REFUND -> REFUNDED, hoặc REJECTED / NEEDS_INFO.
export const ABNORMAL_STATUS_META = {
  PENDING: { label: "Chờ xác minh", tone: "amber" },
  AWAITING_REFUND: { label: "Chờ hoàn tiền", tone: "blue" },
  NEEDS_INFO: { label: "Cần bổ sung", tone: "amber" },
  REFUNDED: { label: "Đã hoàn tiền", tone: "emerald" },
  REJECTED: { label: "Đã từ chối", tone: "slate" },
};

// Nhãn + gợi ý cho hai hướng xử lý (hủy lớp / ghép lại).
export const OUTCOME_META = {
  CANCELLED: { label: "Hủy lớp", tone: "rose", hint: "Dừng hẳn lớp này" },
  REMATCH: { label: "Ghép lại", tone: "violet", hint: "Đổi sang gia sư khác" },
};

/** Hướng xử lý chọn được khi tạo đơn: lớp tạo từ nhắn tin (không có đơn "Lớp cần gia sư") chỉ hủy được. */
export function outcomesForClass(item) {
  return item?.rematchable === false
    ? [REQUEST_OUTCOME.CANCELLED]
    : [REQUEST_OUTCOME.CANCELLED, REQUEST_OUTCOME.REMATCH];
}

// Nhãn vai trò người khiếu nại.
export const ROLE_LABEL = {
  PARENT: "Phụ huynh",
  TUTOR: "Gia sư",
  STUDENT: "Học sinh",
};

// Nhãn + tông màu trạng thái lớp học hiển thị trong đơn.
export const CLASS_STATUS_META = {
  TRIAL: { label: "Đang dạy thử", tone: "sky" },
  ACTIVE: { label: "Đang học chính thức", tone: "emerald" },
  CANCELLED: { label: "Đã hủy", tone: "slate" },
  COMPLETED: { label: "Đã hoàn thành", tone: "slate" },
};

// Nhãn hình thức dạy của lớp.
export const TEACHING_MODE_LABEL = {
  ONLINE: "Online",
  AT_HOME: "Tại nhà",
};

// Tra nhãn/tông màu trong bảng meta; khóa lạ thì trả chính khóa đó với tông trung tính để giao diện không vỡ.
export function metaOf(table, key) {
  return table[key] || { label: key || "—", tone: "neutral" };
}

/** Mã hiển thị đơn. */
export function complaintCode(id) {
  return id === null || id === undefined ? "—" : `KN-${id}`;
}

/** Đơn theo luồng mới (có hướng xử lý mong muốn); đơn cũ chỉ để xem. */
export function isCurrentFlow(complaint) {
  return Boolean(complaint?.desiredOutcome);
}

/** Chỉ đơn Chờ xử lý mới sửa, rút, từ chối, giải quyết được. */
export function isEditable(complaint) {
  return complaint?.status === COMPLAINT_STATUS.PENDING;
}

// Cho phép bấm 'Giải quyết' khi đơn còn PENDING và thuộc luồng mới.
export function canResolve(complaint) {
  return isEditable(complaint) && isCurrentFlow(complaint);
}

// Cho phép sửa thông tin nhận tiền khi Kế toán đã trả lại (NEEDS_INFO).
export function canFixTransfer(complaint) {
  return complaint?.status === COMPLAINT_STATUS.NEEDS_INFO;
}

/** Nút "Khóa gia sư": đơn Gia sư bỏ lớp đã xử lý, gia sư chưa bị khóa. */
export function canLockTutor(complaint, target) {
  const handled = [COMPLAINT_STATUS.PROCESSING, COMPLAINT_STATUS.NEEDS_INFO, COMPLAINT_STATUS.RESOLVED];
  return (
    complaint?.caseType === COMPLAINT_CASE.TUTOR_ABANDONED &&
    handled.includes(complaint?.status) &&
    Boolean(target?.tutorId) &&
    !target?.tutorLocked
  );
}

/** Lớp có chọn được khi tạo đơn không, kèm lý do nếu không. */
export function classEligibility(item) {
  if (!item) return { ok: false, reason: "Vui lòng chọn lớp bị khiếu nại." };
  if (item.hasOpenComplaint) {
    return { ok: false, reason: "Lớp này đang có một đơn chưa xử lý xong." };
  }
  return { ok: true, reason: "" };
}

function viDate(value) {
  if (!value) return "";
  const [y, m, d] = String(value).slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

/** "Hạn khiếu nại đến 15/06/2026", "Đã quá hạn tháng đầu", hoặc null khi lớp chưa chính thức. */
export function windowLabel(target) {
  if (!target) return null;
  if (target.windowExpired) return "Đã quá hạn tháng đầu";
  if (target.windowEnd) return `Hạn khiếu nại đến ${viDate(target.windowEnd)}`;
  return null;
}

/** Số buổi đã dạy gợi ý: hệ thống đếm theo lịch học khi tạo đơn, Nhân viên hỗ trợ sửa lại sau khi xác nhận. */
export function defaultSessions(complaint) {
  return Math.max(0, Number(complaint?.sessionsTaught ?? 0) || 0);
}

/** Tình huống chọn sẵn khi chỉ có một lựa chọn. */
export function defaultCase(target) {
  const cases = target?.allowedCases || [];
  return cases.length === 1 ? cases[0] : "";
}

/** Kiểm tra thông tin tài khoản nhận tiền; trả lỗi hoặc null. */
export function validateBank({ recipientName, bankName, bankAccountNumber }) {
  if (!recipientName?.trim() || !bankName?.trim() || !bankAccountNumber?.trim()) {
    return "Vui lòng nhập đủ tên chủ tài khoản, ngân hàng và số tài khoản.";
  }
  return null;
}

/** Lỗi phía client trước khi gửi Giải quyết. */
export function validateResolve({
  target, caseType, sessionsTaught, outcome, files, preview, bank, tutorBank,
}) {
  if (!target?.allowedCases?.length) {
    return target?.windowExpired
      ? "Lớp đã quá một tháng đầu học chính thức, không thể hủy lớp hoặc ghép lại."
      : "Lớp không còn ở trạng thái có thể xử lý.";
  }
  if (!caseType) return "Vui lòng chọn tình huống.";
  if (!target.allowedCases.includes(caseType)) return "Tình huống không hợp lệ với lớp này.";
  const taught = Number(sessionsTaught);
  if (caseType !== COMPLAINT_CASE.TRIAL) {
    if (sessionsTaught === "" || sessionsTaught === null || sessionsTaught === undefined || Number.isNaN(taught)) {
      return "Vui lòng nhập số buổi đã dạy.";
    }
    if (!Number.isInteger(taught) || taught < 0) {
      return "Số buổi đã dạy phải là số nguyên từ 0 trở lên.";
    }
  }
  if (!outcome) return "Vui lòng chọn Hủy lớp hoặc Ghép lại.";
  if (!target.allowedOutcomes?.includes(outcome)) return "Lựa chọn không hợp lệ với lớp này.";
  if (files && files.length > MAX_EVIDENCE_FILES) return `Chỉ được đính kèm tối đa ${MAX_EVIDENCE_FILES} tệp minh chứng.`;
  if (preview?.needsParentAccount && validateBank(bank || {})) {
    return "Vui lòng nhập đủ tài khoản nhận của phụ huynh (tên chủ tài khoản, ngân hàng, số tài khoản).";
  }
  if (preview?.needsTutorAccount && validateBank(tutorBank || {})) {
    return "Vui lòng nhập đủ tài khoản nhận của gia sư (tên chủ tài khoản, ngân hàng, số tài khoản).";
  }
  return null;
}

/** Nội dung popup xác nhận giải quyết, kèm số tiền hệ thống đã tính. */
export function resolveConfirmMessage(outcome, preview, fmt) {
  const parts = [
    outcome === REQUEST_OUTCOME.REMATCH
      ? "Lớp hiện tại sẽ kết thúc, gia sư hiện tại bị loại và trung tâm tìm gia sư mới."
      : "Lớp sẽ bị hủy và các bên được thông báo.",
  ];
  if (preview) {
    if (Number(preview.parentRefund) > 0) parts.push(`Hoàn cho phụ huynh ${fmt(preview.parentRefund)}.`);
    if (Number(preview.tutorPayout) > 0) parts.push(`Chi cho gia sư ${fmt(preview.tutorPayout)}.`);
    const feeDue = Number(preview.tutorFeeDue) || 0;
    const feeRefund = Number(preview.tutorFeeRefund) || 0;
    const ratio = `${preview.sessionsTaught} buổi`;
    if (feeRefund > 0) {
      parts.push(
        `Gia sư đã nộp phí nhận lớp ${fmt(feeDue + feeRefund)}, theo thực tế dạy (${ratio}) chỉ phải nộp ${fmt(feeDue)}, nên trung tâm hoàn lại ${fmt(feeRefund)}.`,
      );
    } else if (feeDue > 0) {
      parts.push(`Gia sư chưa nộp phí nhận lớp; theo thực tế dạy (${ratio}) phí phải nộp là ${fmt(feeDue)}, không có khoản hoàn.`);
    }
  }
  parts.push("Bạn đã xác nhận với bên còn lại chưa?");
  return parts.join(" ");
}

/** Kiểm tra tệp minh chứng; trả thông báo lỗi hoặc null. */
export function validateEvidenceFile(file) {
  if (!PROOF_ALLOWED_TYPES.includes(file?.type)) return `"${file?.name}": chỉ chấp nhận ảnh JPG, PNG hoặc tệp PDF.`;
  if (file.size > PROOF_MAX_BYTES) return `"${file.name}": tệp quá lớn, dung lượng tối đa là 5 MB.`;
  return null;
}

/** Người đang đăng nhập là người tạo khoản chuyển này (không được tự xử lý). */
export function isRefundRequester(refund, currentUserId) {
  if (currentUserId === null || currentUserId === undefined) return false;
  return Number(refund?.requestedById) === Number(currentUserId);
}

/** Các dòng ước tính hiện khi tạo đơn: phụ huynh thấy tiền học phí, gia sư thấy phí nhận lớp hoặc công. */
export function estimateRows(estimate, role) {
  if (!estimate) return [];
  const rows = [];
  if (estimate.feePercentage != null) rows.push(["Tỷ lệ phí nhận lớp", `${Number(estimate.feePercentage)}%`]);
  const has = estimate.paymentAmount !== null && estimate.paymentAmount !== undefined;
  if (role === "PARENT") {
    if (!estimate.online) {
      rows.push(["Học phí", "Phụ huynh trả trực tiếp cho gia sư, trung tâm không hoàn tiền"]);
    } else if (!has) {
      rows.push(["Phụ huynh đã đóng", "Chưa có khoản học phí"]);
    } else if (!estimate.paymentPaid) {
      rows.push(["Phụ huynh đã đóng", "Chưa đóng"]);
      rows.push(["Học phí phải đóng", formatVnd(estimate.amountDue ?? 0), true]);
    } else {
      rows.push(["Phụ huynh đã đóng", formatVnd(estimate.paymentAmount), true]);
      rows.push(["Hoàn lại cho phụ huynh", formatVnd(estimate.parentRefund), true]);
    }
    return rows;
  }
  if (estimate.online) {
    rows.push(["Công gia sư nhận", formatVnd(estimate.tutorPayout), true]);
  } else if (!has) {
    rows.push(["Phí nhận lớp", "Chưa có khoản phí"]);
  } else if (estimate.paymentPaid) {
    rows.push(["Gia sư đã đóng", formatVnd(estimate.paymentAmount), true]);
    rows.push(["Hoàn lại cho gia sư", formatVnd(estimate.tutorFeeRefund), true]);
  } else {
    rows.push(["Gia sư đã đóng", "Chưa đóng"]);
    rows.push(["Phí phải đóng", formatVnd(estimate.amountDue ?? 0), true]);
  }
  return rows;
}
