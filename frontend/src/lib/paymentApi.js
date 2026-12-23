/**
 * Payment API service — phí nhận lớp (API_DESIGN mục 3.8).
 * Base URL lấy từ VITE_API_BASE_URL; token đọc từ localStorage (cùng khoá với AuthContext).
 */
import { bearerHeader } from "./authApi";
import { PAYMENT_ERROR_MESSAGES } from "./paymentModel";

const BASE = import.meta.env.VITE_API_BASE_URL;
const TOKEN_KEY = "gsa_token";

// Header gọi API: xin JSON và gắn Bearer từ localStorage nếu đã đăng nhập.
function authHeaders(extra = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  return { Accept: "application/json", ...(token ? bearerHeader(token) : {}), ...extra };
}

// Đọc phản hồi an toàn: không phải JSON hoặc JSON hỏng thì trả {} để không ném lỗi parse che mất lỗi thật.
async function readJson(res) {
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) return {};
  try {
    return await res.json();
  } catch {
    return {};
  }
}

/**
 * Lấy thông báo tiếng Việt: ưu tiên message động của backend,
 * sau đó tra mã lỗi tập trung (PAYMENT_ERROR_MESSAGES), cuối cùng là fallback.
 */
function errorMessage(data, fallback) {
  if (data?.message) return data.message;
  if (Array.isArray(data?.details)) return data.details.join("; ");
  if (data?.code && PAYMENT_ERROR_MESSAGES[data.code]) return PAYMENT_ERROR_MESSAGES[data.code];
  return fallback;
}

// Hàm gọi API chung: dựng URL /api/v1 + path + query, gửi JSON (anonymous = true thì không gửi token), trả data.result; lỗi ném Error với thông điệp tiếng Việt.
async function request(path, { method = "GET", json, query, anonymous = false } = {}) {
  const qs = new URLSearchParams();
  Object.entries(query || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") qs.set(k, v);
  });
  const url = `${BASE}/api/v1${path}${qs.toString() ? `?${qs}` : ""}`;

  let res;
  try {
    res = await fetch(url, {
      method,
      // Trang công khai không gửi token: token hết hạn trong trình duyệt sẽ làm link bị từ chối.
      headers: anonymous
        ? { Accept: "application/json" }
        : authHeaders(json !== undefined ? { "Content-Type": "application/json" } : {}),
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch {
    throw new Error("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
  }

  const data = await readJson(res);
  if (!res.ok) throw new Error(errorMessage(data, `Yêu cầu thất bại (${res.status})`));
  return data.result;
}

/**
 * Gửi multipart kèm tiến trình tải lên (fetch không hỗ trợ upload progress).
 *
 * @param {(percent: number) => void} [onProgress]
 */
function upload(path, file, paymentMethod, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    form.append("file", file);
    if (paymentMethod) form.append("paymentMethod", paymentMethod);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${BASE}/api/v1${path}`);
    const headers = authHeaders();
    Object.entries(headers).forEach(([k, v]) => xhr.setRequestHeader(k, v));

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(new Error("Không thể kết nối đến máy chủ. Vui lòng thử lại sau."));
    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        // body không phải JSON
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data.result);
      else reject(new Error(errorMessage(data, `Tải lên thất bại (${xhr.status})`)));
    };
    xhr.send(form);
  });
}

/** Gia sư: các khoản phí của mình theo trạng thái PayOS (UNPAID/PENDING/PAID/FAILED/CANCELLED/EXPIRED). */
export const apiGetTutorPayments = ({ status, page = 0, size = 20 } = {}) =>
  request("/tutor/payments", { query: { status, page, size } });

/** Gia sư: tạo mã QR PayOS cho khoản phí; backend lấy tutor từ phiên, không nhận tutorId. */
export const apiCreatePayosQr = (paymentId) =>
  request(`/tutor/payments/${paymentId}/payos-qr`, { method: "POST" });

/** Gia sư: lịch sử giao dịch của một khoản phí (mã đã che phía backend). */
export const apiGetPaymentTransactions = (paymentId, { page = 0, size = 20 } = {}) =>
  request(`/tutor/payments/${paymentId}/transactions`, { query: { page, size } });

/** Gia sư: các khoản phí của mình theo tab trạng thái (API minh chứng cũ, giữ cho màn hình nhân viên hỗ trợ). */
export const apiGetMyPayments = ({ tab, page = 0, size = 20 } = {}) =>
  request("/tutors/me/payments", { query: { tab, page, size } });

/**
 * Nhân viên hỗ trợ / Kế toán / Admin: tìm khoản phí. keyword = mã lớp, tên gia sư hoặc SĐT phụ huynh.
 * payerType = TUTOR | PARENT; overdue = true chỉ lấy khoản chưa thanh toán đã qua hạn.
 */
export const apiSearchPayments = ({ keyword, status, month, tutorId, payerType, overdue, paidFrom, paidTo, byPayer, page = 0, size = 20 } = {}) =>
  request("/payments", {
    query: { keyword: keyword?.trim(), status, month, tutorId, payerType, overdue: overdue || undefined, paidFrom, paidTo, byPayer, page, size },
  });

/** Kế toán / Admin: các lần tiền về của những khoản phí (tối đa 100 id mỗi lần gọi). */
export const apiGetPaymentTransfers = (paymentIds) =>
  request("/payments/transfers", { query: { paymentIds: paymentIds.join(",") } });

/** Kế toán / Admin: tổng tiền các khoản theo trạng thái, lọc theo ngày thu. */
export const apiGetPaymentTotal = ({ keyword, status, paidFrom, paidTo } = {}) =>
  request("/payments/total", { query: { keyword: keyword?.trim(), status, paidFrom, paidTo } });

/** Nhân viên hỗ trợ / Admin: gửi thông báo nhắc người thanh toán đóng khoản phí còn nợ. */
export const apiRemindPayment = (id) => request(`/payments/${id}/remind`, { method: "POST" });

/** Admin / Kế toán: giao dịch thanh toán bất thường (ORPHAN + ANOMALY). */
export const apiGetTransactionAnomalies = ({ page = 0, size = 20 } = {}) =>
  request(`/admin/payment-transactions/anomalies`, { query: { page, size } });

/** Admin / Kế toán: số giao dịch theo trạng thái để hiển thị stat card. */
export const apiGetTransactionCounts = () =>
  request(`/admin/payment-transactions/counts`);

/** Admin / Kế toán: lịch sử sự kiện bất biến của một giao dịch (payload đã che). */
export const apiGetTransactionTimeline = (transactionId) =>
  request(`/admin/payment-transactions/${transactionId}/timeline`);

/** Admin / Kế toán: gắn thủ công giao dịch bất thường vào khoản phí. */
export const apiLinkTransaction = (transactionId, paymentId) =>
  request(`/admin/payment-transactions/${transactionId}/link`, { method: "POST", json: { paymentId } });

/** Chi tiết khoản phí, có proofUrl (link xem biên lai có thời hạn). */
export const apiGetPayment = (id) => request(`/payments/${id}`);

/** Gia sư tự nộp biên lai (chỉ chuyển khoản). */
export const apiSubmitProof = (id, file, onProgress, paymentMethod) =>
  upload(`/payments/${id}/proof`, file, paymentMethod, onProgress);

/** Nhân viên hỗ trợ / Admin thu hộ tại quầy. */
export const apiCollectProof = (id, file, paymentMethod, onProgress) =>
  upload(`/payments/${id}/collect-proof`, file, paymentMethod, onProgress);

/** Nhân viên hỗ trợ / Admin chỉnh tỷ lệ phí (0-50%) khi chưa có minh chứng. */
export const apiUpdateFeePercentage = (id, feePercentage) =>
  request(`/payments/${id}/fee-percentage`, { method: "PATCH", json: { feePercentage } });

/** Kế toán / Admin đối chiếu: đủ tiền thì APPROVED, thiếu thì RESUBMIT_REQUIRED. */
export const apiApprovePayment = (id, receivedAmount) =>
  request(`/payments/${id}/approve`, { method: "POST", json: { receivedAmount } });

/** Kế toán / Admin yêu cầu nộp lại biên lai kèm lý do. */
export const apiRequestResubmit = (id, reason) =>
  request(`/payments/${id}/request-resubmit`, { method: "POST", json: { reason } });

/** Học phí tháng đầu (lớp Online). Nhân viên hỗ trợ / Admin: null khi lớp không thu. */
export const apiGetClassTuition = (classId) =>
  request(`/staff/classes/${classId}/tuition`).then((result) => result ?? null);

export const apiRequestTuition = (classId, { pricePerSession } = {}) =>
  request(`/staff/classes/${classId}/tuition-request`, { method: "POST", query: { pricePerSession } });

export const apiCreateClassTuitionQr = (classId) =>
  request(`/staff/classes/${classId}/tuition/payos-qr`, { method: "POST" });

/** Phụ huynh đăng nhập. */
export const apiGetMyTuition = () => request("/parent/tuition");
export const apiCreateTuitionQr = (paymentId) => request(`/parent/tuition/${paymentId}/payos-qr`, { method: "POST" });

/** Link công khai nhân viên hỗ trợ gửi qua Zalo. */
export const apiGetPublicTuition = (token) =>
  request(`/public/payments/${encodeURIComponent(token)}`, { anonymous: true });
export const apiCreatePublicTuitionQr = (token) =>
  request(`/public/payments/${encodeURIComponent(token)}/payos-qr`, { method: "POST", anonymous: true });

/** Khoản chi cho gia sư (học phí tháng đầu trừ phí nhận lớp). */
export const apiGetPayouts = (status) => request("/payouts", { query: { status } });
// Gia sư xem các khoản công của chính mình (GET /tutor/payouts).
export const apiGetMyPayouts = () => request("/tutor/payouts");

// D1 - Kế toán chi công cho gia sư: gửi thông tin tài khoản nhận + biên lai (multipart form) tới POST /payouts/{id}/pay; khoản PENDING chuyển sang PAID.
export function apiPayPayout(id, { recipientName, bankName, bankAccountNumber, file }) {
  const form = new FormData();
  form.append("recipientName", recipientName);
  form.append("bankName", bankName);
  form.append("bankAccountNumber", bankAccountNumber);
  form.append("file", file);
  return fetch(`${BASE}/api/v1/payouts/${id}/pay`, { method: "POST", headers: authHeaders(), body: form })
    .then(async (res) => {
      const data = await readJson(res);
      if (!res.ok) throw new Error(errorMessage(data, `Gửi thất bại (${res.status})`));
      return data.result;
    });
}

/** Hỏi PayOS trạng thái mã đang chờ (khi webhook chưa tới). */
export const apiSyncTuition = (paymentId) => request(`/parent/tuition/${paymentId}/sync`, { method: "POST" });
export const apiSyncPublicTuition = (token) =>
  request(`/public/payments/${encodeURIComponent(token)}/sync`, { method: "POST", anonymous: true });
export const apiSyncClassTuition = (classId) => request(`/staff/classes/${classId}/tuition/sync`, { method: "POST" });

/** Tài khoản nhận tiền của gia sư (công và hoàn phí): { accountName, bankName, accountNumber }. */
export const apiGetMyBankAccount = () => request("/tutors/me/bank-account");
export const apiSaveMyBankAccount = (payload) =>
  request("/tutors/me/bank-account", { method: "PUT", json: payload });
