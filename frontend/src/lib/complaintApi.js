/**
 * Complaint API service — Khiếu nại & Hoàn tiền (API_DESIGN mục 3.9).
 * Base URL lấy từ VITE_API_BASE_URL; token đọc từ localStorage (cùng khoá với AuthContext).
 */
import { bearerHeader } from "./authApi";

const BASE = import.meta.env.VITE_API_BASE_URL;
const TOKEN_KEY = "gsa_token";
const NETWORK_ERROR = "Không thể kết nối đến máy chủ. Vui lòng thử lại sau.";

// Tạo header gọi API: luôn xin JSON, gắn 'Authorization: Bearer <token>' nếu đã đăng nhập (token đọc từ localStorage, cùng khóa với AuthContext).
function authHeaders(extra = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  return { Accept: "application/json", ...(token ? bearerHeader(token) : {}), ...extra };
}

// Lấy thông điệp lỗi từ phản hồi của BE: ưu tiên 'message', sau đó nối danh sách 'details' (lỗi validate), không có thì dùng chuỗi mặc định.
function errorMessage(data, fallback) {
  if (data?.message) return data.message;
  if (Array.isArray(data?.details)) return data.details.join("; ");
  return fallback;
}

// Hàm gọi API chung của file này: dựng URL /api/v1 + path + query (bỏ tham số rỗng), gửi JSON, rồi bóc 'result' từ ApiResponse; lỗi mạng và lỗi BE đều ném Error với thông điệp tiếng Việt.
async function request(path, { method = "GET", json, query } = {}) {
  const qs = new URLSearchParams();
  Object.entries(query || {}).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") qs.set(k, v);
  });
  const url = `${BASE}/api/v1${path}${qs.toString() ? `?${qs}` : ""}`;

  let res;
  try {
    res = await fetch(url, {
      method,
      headers: authHeaders(json !== undefined ? { "Content-Type": "application/json" } : {}),
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch {
    throw new Error(NETWORK_ERROR);
  }

  let data = {};
  if ((res.headers.get("content-type") || "").includes("application/json")) {
    try {
      data = await res.json();
    } catch {
      data = {};
    }
  }
  if (!res.ok) throw new Error(errorMessage(data, `Yêu cầu thất bại (${res.status})`));
  return data.result;
}

/**
 * Gửi multipart kèm tiến trình. `fields` là các trường text, `files` là { name, file }.
 *
 * @param {(percent: number) => void} [onProgress]
 */
function upload(path, { fields = {}, files = [] }, onProgress) {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    Object.entries(fields).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") form.append(k, v);
    });
    files.forEach(({ name, file }) => form.append(name, file));

    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${BASE}/api/v1${path}`);
    Object.entries(authHeaders()).forEach(([k, v]) => xhr.setRequestHeader(k, v));
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(new Error(NETWORK_ERROR));
    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText || "{}");
      } catch {
        // body không phải JSON
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data.result);
      else reject(new Error(errorMessage(data, `Gửi thất bại (${xhr.status})`)));
    };
    xhr.send(form);
  });
}

// ------------------------------------------------------------- Khiếu nại

/** Danh sách khiếu nại: status (một mã hoặc mảng mã), keyword, page, size. */
export const apiGetComplaints = ({ status, keyword, page = 0, size = 20 } = {}) =>
  request("/complaints", {
    query: { status: Array.isArray(status) ? status.join(",") : status, keyword: keyword?.trim(), page, size },
  });

/** Số đơn theo trạng thái: { PENDING, PROCESSING, NEEDS_INFO, RESOLVED, REJECTED, CANCELLED, TOTAL }. */
export const apiGetComplaintCounts = () => request("/complaints/counts");

/** Lớp đang dạy thử hoặc còn trong tháng đầu để chọn khi tạo đơn. */
export const apiGetEligibleClasses = (keyword) => request("/complaints/eligible-classes", { query: { keyword: keyword?.trim() } });

/** Ước tính tình huống hợp lệ, số buổi thực tế và tiền theo lớp, vai trò người gọi (PARENT | TUTOR), tình huống và số buổi. */
export const apiEstimateComplaint = (classId, role, { caseType, sessions } = {}) =>
  request("/complaints/estimate", { query: { classId, role, caseType, sessions } });

/** Chi tiết: { complaint, target, attachments, refunds, payouts }. */
export const apiGetComplaint = (id) => request(`/complaints/${id}`);

// Nhân viên lập đơn khiếu nại mới (POST /complaints) - BE kiểm lớp chưa có đơn mở và còn trong hạn.
export const apiCreateComplaint = (payload) => request("/complaints", { method: "POST", json: payload });

// Sửa đơn khi còn PENDING (PUT /complaints/{id}).
export const apiUpdateComplaint = (id, payload) =>
  request(`/complaints/${id}`, { method: "PUT", json: payload });

// Rút đơn PENDING về CANCELLED, lớp giữ nguyên.
export const apiCancelComplaint = (id) => request(`/complaints/${id}/cancel`, { method: "POST" });

// Từ chối đơn, bắt buộc có lý do (người xử lý phải là nhân viên phụ trách lớp hoặc Admin).
export const apiRejectComplaint = (id, reason) =>
  request(`/complaints/${id}/reject`, { method: "POST", json: { reason } });

/** Xem trước số tiền theo tình huống và số buổi đã dạy (không thay đổi dữ liệu). */
export const apiPreviewComplaint = (id, { caseType, sessionsTaught }) =>
  request(`/complaints/${id}/preview`, { method: "POST", json: { caseType, sessionsTaught } });

/** Giải quyết đơn: tình huống, số buổi đã dạy, hướng xử lý, ghi chú, tài khoản nhận tiền (nếu có), minh chứng. */
export const apiResolveComplaint = (
  id,
  {
    caseType, sessionsTaught, outcome, resolution, files = [],
    recipientName, bankName, bankAccountNumber,
    tutorRecipientName, tutorBankName, tutorBankAccountNumber,
  },
  onProgress
) =>
  upload(
    `/complaints/${id}/resolve`,
    {
      fields: {
        caseType, sessionsTaught, outcome, resolution, recipientName, bankName, bankAccountNumber,
        tutorRecipientName, tutorBankName, tutorBankAccountNumber,
      },
      files: files.map((file) => ({ name: "files", file })),
    },
    onProgress
  );

/** Sửa thông tin nhận tiền khi Kế toán trả lại. */
export const apiUpdateTransferInfo = (id, payload) =>
  request(`/complaints/${id}/transfer-info`, { method: "PUT", json: payload });

/** Các lớp khác của gia sư sắp bị khóa. */
export const apiGetTutorClasses = (id) => request(`/complaints/${id}/tutor-classes`);

// Khóa tài khoản gia sư (chỉ còn dùng cho tình huống cũ TUTOR_ABANDONED).
export const apiLockTutor = (id) => request(`/complaints/${id}/lock-tutor`, { method: "POST" });

// ------------------------------------------------------------- Chuyển khoản của Kế toán

export const apiGetRefunds = ({ tab, page = 0, size = 20 } = {}) =>
  request("/refunds", { query: { tab, page, size } });

// Số khoản theo từng tab (PENDING/PAID/REJECTED) cho Kế toán.
export const apiGetRefundCounts = () => request("/refunds/counts");

// Chi tiết một khoản chuyển tiền kèm thông tin người nhận.
export const apiGetRefund = (id) => request(`/refunds/${id}`);

/** Xác nhận đã chuyển đúng số hệ thống đã tính, kèm biên lai. */
export const apiPayRefund = (id, file, onProgress) =>
  upload(`/refunds/${id}/pay`, { files: [{ name: "file", file }] }, onProgress);

/** Trả lại cho Nhân viên hỗ trợ kèm lý do (sai thông tin nhận tiền...). */
export const apiRejectRefund = (id, reason) =>
  request(`/refunds/${id}/reject`, { method: "POST", json: { reason } });

// ------------------------------------------------------------- Giao dịch bất thường

/** Lớp (mọi trạng thái) có phụ huynh hoặc gia sư khớp số điện thoại, kèm tài khoản ngân hàng đã biết. */
export const apiFindAbnormalClasses = (phone) => request("/abnormal-transactions/classes", { query: { phone } });

// Danh sách đơn giao dịch bất thường; status có thể là mảng (nối thành chuỗi phân cách dấu phẩy).
export const apiGetAbnormals = ({ status, page = 0, size = 20 } = {}) =>
  request("/abnormal-transactions", {
    query: { status: Array.isArray(status) ? status.join(",") : status, page, size },
  });

// Số đơn giao dịch bất thường theo trạng thái.
export const apiGetAbnormalCounts = () => request("/abnormal-transactions/counts");

// Chi tiết một đơn giao dịch bất thường.
export const apiGetAbnormal = (id) => request(`/abnormal-transactions/${id}`);

// Nhân viên gửi đơn giao dịch bất thường (POST) cho Kế toán xác minh.
export const apiCreateAbnormal = (payload) => request("/abnormal-transactions", { method: "POST", json: payload });

/** Sửa tài khoản nhận khi khoản hoàn bị trả lại, rồi gửi lại cho Kế toán. */
export const apiUpdateAbnormalTransfer = (id, payload) =>
  request(`/abnormal-transactions/${id}/transfer-info`, { method: "PUT", json: payload });

// Kế toán xác minh giao dịch có thật: gửi kèm ảnh xác minh (multipart), đơn sang AWAITING_REFUND và sinh khoản hoàn.
export const apiConfirmAbnormal = (id, file, onProgress) =>
  upload(`/abnormal-transactions/${id}/confirm`, { files: [{ name: "file", file }] }, onProgress);

// Kế toán từ chối đơn (không phải giao dịch bất thường), bắt buộc có lý do.
export const apiRejectAbnormal = (id, reason) =>
  request(`/abnormal-transactions/${id}/reject`, { method: "POST", json: { reason } });
