/**
 * Mô hình dữ liệu & tiện ích thuần cho màn hình Phí nhận lớp (không phụ thuộc React).
 */

export const PAYMENT_STATUS = {
  // Bản nháp khi ghép lớp TRIAL (chưa có số tiền) và bản nháp bị huỷ: chỉ hiện ở tab "Tất cả" của Lễ tân/Admin
  NEW: "NEW",
  CANCELLED: "CANCELLED",
  NOT_SUBMITTED: "NOT_SUBMITTED",
  SUBMITTED: "SUBMITTED",
  APPROVED: "APPROVED",
  RESUBMIT_REQUIRED: "RESUBMIT_REQUIRED",
};

export const PAYMENT_METHOD = {
  BANK_TRANSFER: "BANK_TRANSFER",
  CASH: "CASH",
};

/** Khớp cấu hình backend app.payment (proof-max-bytes, proof-allowed-types). */
export const PROOF_MAX_BYTES = 5 * 1024 * 1024;
export const PROOF_ALLOWED_TYPES = ["image/jpeg", "image/png", "application/pdf"];

export const MIN_FEE_PERCENTAGE = 0;
export const MAX_FEE_PERCENTAGE = 50;

/** 4 trạng thái của luồng nộp - xác nhận, dùng cho tab và thẻ thống kê. */
export const TRACKED_STATUSES = [
  PAYMENT_STATUS.NOT_SUBMITTED,
  PAYMENT_STATUS.RESUBMIT_REQUIRED,
  PAYMENT_STATUS.SUBMITTED,
  PAYMENT_STATUS.APPROVED,
];

/** Thứ tự tab dùng chung cho Gia sư, Kế toán và Admin. */
export const PAYMENT_TABS = [
  { key: PAYMENT_STATUS.NOT_SUBMITTED, label: "Chưa nộp minh chứng" },
  { key: PAYMENT_STATUS.RESUBMIT_REQUIRED, label: "Yêu cầu gửi lại" },
  { key: PAYMENT_STATUS.SUBMITTED, label: "Chờ xác nhận" },
  { key: PAYMENT_STATUS.APPROVED, label: "Đã xác nhận" },
];

export const STATUS_META = {
  [PAYMENT_STATUS.NEW]: { label: "Bản nháp", tone: "slate" },
  [PAYMENT_STATUS.CANCELLED]: { label: "Đã huỷ", tone: "rose" },
  [PAYMENT_STATUS.NOT_SUBMITTED]: { label: "Chưa nộp minh chứng", tone: "slate" },
  [PAYMENT_STATUS.SUBMITTED]: { label: "Chờ xác nhận", tone: "amber" },
  [PAYMENT_STATUS.APPROVED]: { label: "Đã xác nhận", tone: "emerald" },
  [PAYMENT_STATUS.RESUBMIT_REQUIRED]: { label: "Yêu cầu gửi lại", tone: "rose" },
};

export const METHOD_LABEL = {
  [PAYMENT_METHOD.BANK_TRANSFER]: "Chuyển khoản",
  [PAYMENT_METHOD.CASH]: "Tiền mặt",
};

/** 640000 -> "640.000 ₫". Giá trị rỗng hoặc không phải số -> "—". */
export function formatVnd(value) {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return `${Math.round(n).toLocaleString("vi-VN")} ₫`;
}

/** Cho phép nhập "640.000", "640,000" hoặc "640000"; trả về số hoặc null nếu không hợp lệ. */
export function parseMoneyInput(text) {
  const digits = String(text ?? "").replace(/[\s.,₫đ]/gi, "");
  if (digits === "" || !/^\d+$/.test(digits)) return null;
  return Number(digits);
}

/** Trả về thông báo lỗi tiếng Việt nếu tệp biên lai không hợp lệ, ngược lại null. */
export function validateProofFile(file) {
  if (!file) return "Vui lòng chọn tệp biên lai.";
  if (!PROOF_ALLOWED_TYPES.includes(file.type)) {
    return "Chỉ chấp nhận ảnh JPG, PNG hoặc tệp PDF.";
  }
  if (file.size > PROOF_MAX_BYTES) {
    return `Tệp quá lớn (${(file.size / 1024 / 1024).toFixed(1)} MB). Dung lượng tối đa là 5 MB.`;
  }
  return null;
}

/** Gia sư chỉ được nộp khi chưa nộp hoặc bị yêu cầu gửi lại. */
export function canSubmitProof(payment) {
  return (
    payment?.status === PAYMENT_STATUS.NOT_SUBMITTED ||
    payment?.status === PAYMENT_STATUS.RESUBMIT_REQUIRED
  );
}

/**
 * Gia sư sở hữu lớp được thay lại minh chứng ngay khi đang "Chờ xác nhận" (SUBMITTED)
 * — chưa cần qua kế toán yêu cầu gửi lại. Trang chi tiết của gia sư là ngữ cảnh duy nhất dùng helper này;
 * Lễ tân/Admin không được thay ở SUBMITTED (backend chặn theo actor).
 */
export function canReplaceProof(payment) {
  return payment?.status === PAYMENT_STATUS.SUBMITTED;
}

/** Lễ tân chỉ chỉnh được tỷ lệ phí khi khoản phí chưa có minh chứng. */
export function canEditFeeRate(payment) {
  return payment?.status === PAYMENT_STATUS.NOT_SUBMITTED;
}

/**
 * Kế toán xác nhận được khi khoản phí đang chờ, đã nhập số tiền hợp lệ
 * và người xác nhận không phải người đã nộp/thu hộ biên lai.
 */
export function canConfirmPayment(payment, receivedAmount, currentUserId) {
  if (payment?.status !== PAYMENT_STATUS.SUBMITTED) return false;
  if (receivedAmount === null || receivedAmount === undefined || Number.isNaN(receivedAmount)) return false;
  if (receivedAmount < 0) return false;
  return !isSameActor(payment, currentUserId);
}

/** Người đang đăng nhập chính là người đã nộp/thu hộ biên lai. */
export function isSameActor(payment, currentUserId) {
  if (currentUserId === null || currentUserId === undefined) return false;
  if (payment?.uploadedBy === null || payment?.uploadedBy === undefined) return false;
  return Number(payment.uploadedBy) === Number(currentUserId);
}

/** Đếm số khoản theo trạng thái để hiển thị trên StatCard. */
export function countByStatus(items = []) {
  const counts = {
    [PAYMENT_STATUS.NOT_SUBMITTED]: 0,
    [PAYMENT_STATUS.SUBMITTED]: 0,
    [PAYMENT_STATUS.APPROVED]: 0,
    [PAYMENT_STATUS.RESUBMIT_REQUIRED]: 0,
  };
  items.forEach((p) => {
    if (counts[p.status] !== undefined) counts[p.status] += 1;
  });
  return counts;
}

export function formatDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return (
    d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) +
    " " +
    d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
  );
}

/*
 * ============================================================
 * Model PayOS (bước 6–7) — tách riêng khỏi model minh chứng cũ
 * để trang lễ tân vẫn dùng block phía trên đến bước 8.
 * ============================================================
 */

/** Trạng thái khoản phí theo máy PayOS (backend PaymentStatus). */
export const PAYOS_PAYMENT_STATUS = {
  UNPAID: "UNPAID",
  PENDING: "PENDING",
  PAID: "PAID",
  FAILED: "FAILED",
  CANCELLED: "CANCELLED",
  EXPIRED: "EXPIRED",
};

/** Badge + nhãn tiếng Việt cho từng trạng thái khoản phí (tone theo AGENTS.md). */
export const PAYOS_PAYMENT_STATUS_META = {
  [PAYOS_PAYMENT_STATUS.UNPAID]: { label: "Chưa thanh toán", tone: "blue" },
  [PAYOS_PAYMENT_STATUS.PENDING]: { label: "Chưa thanh toán", tone: "blue" },
  [PAYOS_PAYMENT_STATUS.PAID]: { label: "Đã đóng", tone: "emerald" },
  [PAYOS_PAYMENT_STATUS.FAILED]: { label: "Thất bại", tone: "rose" },
  [PAYOS_PAYMENT_STATUS.CANCELLED]: { label: "Đã huỷ", tone: "rose" },
  [PAYOS_PAYMENT_STATUS.EXPIRED]: { label: "Đã hết hạn", tone: "rose" },
};

/** Tab lọc trạng thái cho trang khoản phí của gia sư. */
export const PAYOS_PAYMENT_TABS = [
  { key: PAYOS_PAYMENT_STATUS.UNPAID, label: "Chưa thanh toán" },
  { key: PAYOS_PAYMENT_STATUS.PENDING, label: "Đang chờ" },
  { key: PAYOS_PAYMENT_STATUS.PAID, label: "Đã đóng" },
  { key: PAYOS_PAYMENT_STATUS.FAILED, label: "Thất bại" },
  { key: PAYOS_PAYMENT_STATUS.CANCELLED, label: "Đã huỷ" },
  { key: PAYOS_PAYMENT_STATUS.EXPIRED, label: "Hết hạn" },
];

/** 3 trạng thái hiển thị trên hàng stat card của gia sư. */
export const PAYOS_TRACKED_STATUSES = [
  PAYOS_PAYMENT_STATUS.UNPAID,
  PAYOS_PAYMENT_STATUS.PENDING,
  PAYOS_PAYMENT_STATUS.PAID,
];

/** Trạng thái giao dịch PayOS (backend PaymentTransactionStatus). */
export const TRANSACTION_STATUS = {
  PENDING: "PENDING",
  PAID: "PAID",
  FAILED: "FAILED",
  CANCELLED: "CANCELLED",
  EXPIRED: "EXPIRED",
  ORPHAN: "ORPHAN",
  ANOMALY: "ANOMALY",
  REFUNDED: "REFUNDED",
};

/** Badge + nhãn tiếng Việt cho trạng thái giao dịch. */
export const TRANSACTION_STATUS_META = {
  [TRANSACTION_STATUS.PENDING]: { label: "Chờ thanh toán", tone: "amber" },
  [TRANSACTION_STATUS.PAID]: { label: "Đã thanh toán", tone: "emerald" },
  [TRANSACTION_STATUS.FAILED]: { label: "Thất bại", tone: "rose" },
  [TRANSACTION_STATUS.CANCELLED]: { label: "Đã huỷ", tone: "rose" },
  [TRANSACTION_STATUS.EXPIRED]: { label: "Đã hết hạn", tone: "slate" },
  [TRANSACTION_STATUS.ORPHAN]: { label: "Mồ côi", tone: "violet" },
  [TRANSACTION_STATUS.ANOMALY]: { label: "Bất thường", tone: "rose" },
  [TRANSACTION_STATUS.REFUNDED]: { label: "Đã hoàn tiền", tone: "slate" },
};

/** Nhãn sự kiện trong timeline giao dịch (backend event_type). */
export const TRANSACTION_EVENT_LABEL = {
  QR_CREATED: "Tạo mã QR",
  WEBHOOK_RECEIVED: "Nhận thông báo PayOS",
  STATUS_CHANGED: "Đổi trạng thái",
  ANOMALY_DETECTED: "Phát hiện bất thường",
  MANUAL_LINKED: "Gắn thủ công",
};

/**
 * Cho phép mở lại/tạo lại QR khi đang PENDING; backend sẽ khóa khoản phí,
 * kết thúc mã cũ rồi tạo mã mới trong cùng giao dịch nghiệp vụ.
 */
export function canPay(payment) {
  const s = payment?.status;
  return (
    s === PAYOS_PAYMENT_STATUS.UNPAID ||
    s === PAYOS_PAYMENT_STATUS.PENDING ||
    s === PAYOS_PAYMENT_STATUS.FAILED ||
    s === PAYOS_PAYMENT_STATUS.CANCELLED ||
    s === PAYOS_PAYMENT_STATUS.EXPIRED
  );
}

/**
 * Thông báo tiếng Việt tập trung cho mã lỗi PayOS (ErrorCode backend).
 * Backend đã trả `message` tiếng Việt theo ErrorCode; map này là lưới an toàn
 * khi response chỉ mang mã mà không kèm message.
 */
export const PAYMENT_ERROR_MESSAGES = {
  1200: "Khoản phí hoặc giao dịch không tồn tại.",
  1204: "Bạn không có quyền với khoản phí này.",
  1211: "Khoản phí đang có giao dịch chờ thanh toán, vui lòng thử lại sau.",
  1212: "Khoản phí đã được thanh toán, không thể tạo QR mới.",
  1213: "Thanh toán PayOS hiện chưa được cấu hình.",
  1214: "Không thể tạo mã QR PayOS, vui lòng thử lại.",
  1217: "Giao dịch đã được xử lý trước đó.",
  1218: "Giao dịch không đủ điều kiện gắn vào khoản phí.",
  1219: "Bạn không có quyền thực hiện thao tác này.",
  1216: "Số tiền giao dịch không khớp khoản phí.",
};
