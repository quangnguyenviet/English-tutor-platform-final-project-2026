/**
 * API nhắn tin phụ huynh - gia sư (MSG). Trình duyệt chỉ gọi backend Spring Boot,
 * không bao giờ nói chuyện trực tiếp với Rocket.Chat.
 */
import { bearerHeader } from "./authApi";

const BASE = import.meta.env.VITE_API_BASE_URL;

/** Người nhận tin trong phòng chat: cả phòng, riêng phụ huynh hoặc riêng gia sư (nhân viên hỗ trợ luôn thấy). */
export const AUDIENCE = { ALL: 0, PARENT: 1, TUTOR: 2 };

export class ApiError extends Error {
  constructor(message, { status, code, result } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.result = result;
  }
}

// Hàm gọi API chung của file: gửi JSON, chỉ gắn Bearer khi có token (API công khai gọi khi chưa đăng nhập), lỗi mạng và lỗi BE đều ném ApiError mang thông điệp tiếng Việt.
async function request(path, { method = "GET", body, token } = {}, fallbackMessage = "Thao tác thất bại") {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      method,
      // API công khai gọi khi chưa đăng nhập: không gửi "Bearer null" (backend sẽ trả 401).
      headers: { "Content-Type": "application/json", Accept: "application/json", ...(token ? bearerHeader(token) : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
  }
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok) {
    const details = Array.isArray(data?.details) ? data.details.join("; ") : "";
    throw new ApiError(data?.message || details || `${fallbackMessage} (${res.status})`, {
      status: res.status,
      code: data?.code,
      result: data?.result,
    });
  }
  return data.result ?? data;
}

// ---------------------------------------------------------------- phụ huynh

export const apiGetParentProfile = (token) => request("/api/v1/parents/me", { token }, "Không thể tải hồ sơ phụ huynh");
export const apiGetChildAccount = (studentId, token) =>
  request(`/api/v1/parents/me/children/${studentId}/account`, { token }, "Không thể tải tài khoản của con");
export const apiSaveParentProfile = (payload, token) =>
  request("/api/v1/parents/me/profile", { method: "PUT", body: payload, token }, "Không thể lưu thông tin");

// A2 - Khách gửi yêu cầu tư vấn (họ tên + số điện thoại) - POST /api/v1/public/consultations; phụ huynh đã đăng nhập thì gửi kèm token để BE gắn parent_id vào đơn.
export const apiSubmitConsultation = (payload, token) =>
  request("/api/v1/public/consultations", { method: "POST", body: payload, token }, "Không thể gửi yêu cầu tư vấn");
export const apiGetChildrenProgress = (token) => request("/api/v1/parent/progress", { token }, "Không thể tải tiến độ học tập");
export const apiGetMyPostings = (token) => request("/api/v1/parent/postings", { token }, "Không thể tải tin đăng");
export const apiCreatePosting = (payload, token) =>
  request("/api/v1/parent/postings", { method: "POST", body: payload, token }, "Không thể đăng tin");
export const apiDeletePosting = (postingId, token) =>
  request(`/api/v1/parent/postings/${postingId}`, { method: "DELETE", token }, "Không thể xóa tin");
export const apiGetPostingApplicants = (postingId, token) =>
  request(`/api/v1/parent/postings/${postingId}/applicants`, { token }, "Không thể tải danh sách ứng viên");
export const apiCancelPosting = (postingId, reason, token) =>
  request(`/api/v1/parent/postings/${postingId}/cancel`, { method: "POST", body: { reason }, token }, "Không thể đóng tin");

// ---------------------------------------------------------------- phòng chat

export const apiGetRooms = (token) => request("/api/v1/chat/rooms", { token }, "Không thể tải danh sách trò chuyện");
export const apiHideRoom = (roomId, token) =>
  request(`/api/v1/chat/rooms/${roomId}`, { method: "DELETE", token }, "Không thể xóa đoạn chat");
export const apiOpenDirectRoom = (tutorId, token) =>
  request("/api/v1/chat/rooms/direct", { method: "POST", body: { tutorId: Number(tutorId) }, token }, "Không thể mở phòng chat");
export const apiOpenApplicationRoom = (applicationId, token) =>
  request("/api/v1/chat/rooms/application", { method: "POST", body: { applicationId }, token }, "Không thể mở phòng chat");
export const apiGetRoom = (roomId, token) => request(`/api/v1/chat/rooms/${roomId}`, { token }, "Không thể tải phòng chat");
/** `around` (chỉ nhân viên): id tin cần xem, trả trang tin kết thúc ngay sau tin đó. */
export const apiGetMessages = (roomId, { before, limit = 30, around, token }) => {
  const query = new URLSearchParams({ limit: String(limit) });
  if (before) query.set("before", before);
  if (around) query.set("around", around);
  return request(`/api/v1/chat/rooms/${roomId}/messages?${query}`, { token }, "Không thể tải tin nhắn");
};
export const apiSendMessage = (roomId, text, token, audience = AUDIENCE.ALL) =>
  request(`/api/v1/chat/rooms/${roomId}/messages`, { method: "POST", body: { text, audience }, token }, "Không thể gửi tin nhắn");
export const apiGetParticipants = (roomId, token) =>
  request(`/api/v1/chat/rooms/${roomId}/participants`, { token }, "Không thể tải thành viên phòng chat");
export const apiPingPresence = (token) =>
  request("/api/v1/presence/ping", { method: "POST", token }, "Không thể cập nhật trạng thái online");
export const apiCheckMessage = (roomId, text, token) =>
  request(`/api/v1/chat/rooms/${roomId}/messages/check`, { method: "POST", body: { text }, token }, "Không thể kiểm tra tin nhắn");
export const apiMarkRoomRead = (roomId, token) =>
  request(`/api/v1/chat/rooms/${roomId}/read`, { method: "POST", token }, "Không thể đánh dấu đã đọc");

// ---------------------------------------------------------------- hợp đồng

export const apiGetContracts = (roomId, token) =>
  request(`/api/v1/chat/rooms/${roomId}/contracts`, { token }, "Không thể tải hợp đồng");
export const apiGetMyContracts = (token) =>
  request(`/api/v1/chat/contracts`, { token }, "Không thể tải hợp đồng");
export const apiCreateContract = (roomId, payload, token) =>
  request(`/api/v1/chat/rooms/${roomId}/contracts`, { method: "POST", body: payload, token }, "Không thể gửi hợp đồng");
export const apiGetStudentAccount = (contractId, token) =>
  request(`/api/v1/chat/contracts/${contractId}/student-account`, { token }, "Không thể tải tài khoản học sinh");
export const apiAcceptContract = (contractId, token) =>
  request(`/api/v1/chat/contracts/${contractId}/accept`, { method: "POST", token }, "Không thể ký hợp đồng");
export const apiRejectContract = (contractId, reason, token) =>
  request(`/api/v1/chat/contracts/${contractId}/reject`, { method: "POST", body: { reason }, token }, "Không thể từ chối hợp đồng");
export const apiWithdrawContract = (contractId, reason, token) =>
  request(`/api/v1/chat/contracts/${contractId}/withdraw`, { method: "POST", body: { reason }, token }, "Không thể rút hợp đồng");
export const apiTutorConfirmContract = (contractId, token) =>
  request(`/api/v1/chat/contracts/${contractId}/tutor-confirm`, { method: "POST", token }, "Không thể xác nhận hợp đồng");
export const apiTutorDeclineContract = (contractId, reason, token) =>
  request(`/api/v1/chat/contracts/${contractId}/tutor-decline`, { method: "POST", body: { reason }, token }, "Không thể từ chối hợp đồng");

// ---------------------------------------------------------------- Nhân viên hỗ trợ / Admin

export const apiStaffGetPostings = (token, status) =>
  request(`/api/v1/staff/chat/postings${status ? `?status=${status}` : ""}`, { token }, "Không thể tải tin đăng");
export const apiStaffApprovePosting = (id, token) =>
  request(`/api/v1/staff/chat/postings/${id}/approve`, { method: "POST", token }, "Không thể duyệt tin");
export const apiStaffRejectPosting = (id, reason, token) =>
  request(`/api/v1/staff/chat/postings/${id}/reject`, { method: "POST", body: { reason }, token }, "Không thể hủy tin");
export const apiStaffGetRooms = (token, { roomType, hasPending, flagged, search = "", page = 0, size = 20 } = {}) => {
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  if (roomType) query.set("roomType", roomType);
  if (hasPending) query.set("hasPending", "true");
  if (flagged) query.set("flagged", "true");
  if (search.trim()) query.set("search", search.trim());
  return request(`/api/v1/staff/chat/rooms?${query}`, { token }, "Không thể tải phòng chat");
};
export const apiStaffGetContracts = (token, { status, search = "", page = 0, size = 20 } = {}) => {
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  if (status) query.set("status", status);
  if (search.trim()) query.set("search", search.trim());
  return request(`/api/v1/staff/chat/contracts?${query}`, { token }, "Không thể tải danh sách hợp đồng");
};
export const apiStaffGetContractDetail = (id, token) =>
  request(`/api/v1/staff/chat/contracts/${id}`, { token }, "Không thể tải chi tiết hợp đồng");
export const apiStaffGetSupportStaffs = (token) =>
  request("/api/v1/staff/chat/support-staff", { token }, "Không thể tải danh sách nhân viên hỗ trợ");
export const apiStaffAssignRoom = (roomId, staffId, token) =>
  request(`/api/v1/staff/chat/rooms/${roomId}/assign`, { method: "POST", body: { staffId }, token }, "Không thể gán nhân viên hỗ trợ");
export const apiStaffAssignPosting = (classRequestId, staffId, token) =>
  request(`/api/v1/class-requests/${classRequestId}/assign`, { method: "POST", body: { staffId }, token }, "Không thể đổi nhân viên hỗ trợ phụ trách tin");
export const apiStaffDisableRoom = (roomId, reason, token) =>
  request(`/api/v1/staff/chat/rooms/${roomId}/disable`, { method: "POST", body: { reason }, token }, "Không thể vô hiệu đoạn chat");
export const apiStaffEnableRoom = (roomId, token) =>
  request(`/api/v1/staff/chat/rooms/${roomId}/enable`, { method: "POST", token }, "Không thể mở lại đoạn chat");
export const apiStaffGetTranscript = (roomId, token) =>
  request(`/api/v1/staff/chat/rooms/${roomId}/transcript?limit=50`, { token }, "Không thể tải hội thoại");
export const apiStaffGetPiiEvents = (token, { type, roomId } = {}) => {
  const query = new URLSearchParams();
  if (type) query.set("type", type);
  if (roomId) query.set("roomId", String(roomId));
  return request(`/api/v1/staff/chat/pii-events?${query}`, { token }, "Không thể tải log kiểm duyệt");
};
export const apiStaffReviewPiiEvent = (id, note, token) =>
  request(`/api/v1/staff/chat/pii-events/${id}/review`, { method: "POST", body: { note }, token }, "Không thể ghi nhận xem xét");
export const apiStaffGetTrialClasses = (token) =>
  request("/api/v1/staff/chat/trial-classes", { token }, "Không thể tải lớp dạy thử");
export const apiStaffCompleteClass = (classId, token) =>
  request(`/api/v1/staff/chat/classes/${classId}/complete`, { method: "POST", body: {}, token }, "Không thể xác nhận lớp");
export const apiStaffCancelTrialClass = (classId, reason, token) =>
  request(`/api/v1/staff/chat/classes/${classId}/cancel-trial`, { method: "POST", body: { reason }, token }, "Không thể hủy lớp");
export const apiStaffGetFeePolicies = (token) =>
  request("/api/v1/staff/chat/fee-policies", { token }, "Không thể tải cấu hình phí");
export const apiAdminAddFeePolicy = (classType, feePercentage, token) =>
  request("/api/v1/staff/chat/fee-policies", { method: "POST", body: { classType, feePercentage }, token }, "Không thể cập nhật phí");

// ---------------------------------------------------------------- chính sách hợp đồng
export const apiGetContractPolicyPreview = (classMode, classType, feePercentage, token) => {
  const query = new URLSearchParams({ classMode });
  if (classType != null) query.set("classType", classType);
  if (feePercentage != null) query.set("feePercentage", String(feePercentage));
  return request(`/api/v1/chat/contract-policy/preview?${query}`, { token }, "Không thể tải nội dung điều khoản");
};
export const apiAdminGetContractPolicyHistory = (token) =>
  request("/api/v1/admin/contract-policy/history", { token }, "Không thể tải lịch sử chính sách hợp đồng");
export const apiAdminCreateContractPolicyVersion = (payload, token) =>
  request("/api/v1/admin/contract-policy", { method: "POST", body: payload, token }, "Không thể lưu chính sách hợp đồng");

// ---------------------------------------------------------------- realtime (SSE)

/**
 * Nhận sự kiện realtime từ backend bằng fetch streaming (EventSource không gửi được header Authorization).
 * Tự kết nối lại sau khi mất kết nối; mỗi lần kết nối lại gọi onReconnect để caller bắt kịp bằng REST.
 * @returns {() => void} hàm hủy
 */
export function subscribeChatEvents(token, { onEvent, onReconnect }) {
  let stopped = false;
  let controller = null;
  let first = true;

  async function connect() {
    while (!stopped) {
      controller = new AbortController();
      try {
        const res = await fetch(`${BASE}/api/v1/chat/stream`, {
          headers: { Accept: "text/event-stream", ...bearerHeader(token) },
          signal: controller.signal,
        });
        // Token hết hạn/không hợp lệ: thử lại với token cũ vô ích. Dừng hẳn; khi AuthContext gia hạn token,
        // caller sẽ hủy và đăng ký lại với token mới.
        if (res.status === 401 || res.status === 403) {
          stopped = true;
          break;
        }
        if (!res.ok || !res.body) throw new Error(`stream ${res.status}`);
        if (!first) onReconnect?.();
        first = false;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        while (!stopped) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let index;
          while ((index = buffer.indexOf("\n\n")) >= 0) {
            const raw = buffer.slice(0, index);
            buffer = buffer.slice(index + 2);
            const event = parseSseBlock(raw);
            if (event && event.name !== "ready") onEvent?.(event);
          }
        }
      } catch {
        // mất kết nối hoặc bị hủy: thử lại phía dưới
      }
      if (!stopped) await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }

  connect();
  return () => {
    stopped = true;
    controller?.abort();
  };
}

function parseSseBlock(block) {
  let name = "message";
  const dataLines = [];
  for (const line of block.split("\n")) {
    if (line.startsWith("event:")) name = line.slice(6).trim();
    else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
  }
  if (dataLines.length === 0) return null;
  const text = dataLines.join("\n");
  try {
    return { name, data: JSON.parse(text) };
  } catch {
    return { name, data: text };
  }
}

// ---------------------------------------------------------------- nhãn hiển thị

/** Mã lỗi backend khi đoạn chat đã bị trung tâm vô hiệu. */
export const CHAT_ROOM_DISABLED = 1715;
/** Phòng không tồn tại hoặc người xem không còn quyền truy cập (ví dụ nhân viên hỗ trợ vừa bị chuyển đoạn chat đi). */
export const CHAT_ROOM_NOT_FOUND = 1704;

export const purposeLabel = (value) => value || "Chưa nhập";

// Cùng nhãn với "Loại lớp học" trong form phụ huynh (lib/postingOptions).
export const CLASS_TYPE_LABEL = { SHORT_TERM: "Lớp ngắn hạn (dưới 3 tháng)", REGULAR: "Lớp thông thường (trên 3 tháng)" };
export const CLASS_MODE_LABEL = { ONLINE: "Online", AT_HOME: "Tại nhà" };
export const DAY_LABEL = { 1: "T2", 2: "T3", 3: "T4", 4: "T5", 5: "T6", 6: "T7", 7: "CN" };

export const CONTRACT_STATUS = {
  PENDING: { label: "Chờ ký", tone: "amber" },
  ACCEPTED: { label: "Đã ký", tone: "emerald" },
  REJECTED: { label: "Từ chối", tone: "rose" },
  CANCELLED: { label: "Đã rút", tone: "rose" },
  EXPIRED: { label: "Hết hiệu lực", tone: "rose" },
};

export const formatVnd = (value) =>
  new Intl.NumberFormat("vi-VN").format(Number(value || 0)) + " đ";

export const formatTime = (value) => (value ? String(value).slice(0, 5) : "");

/** "2026-12-01" → "T3, 01/12/2026". */
export const formatSessionDate = (value) => {
  if (!value) return "";
  const date = new Date(`${value}T00:00:00`);
  const dayLabel = DAY_LABEL[date.getDay() || 7];
  return `${dayLabel}, ${date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })}`;
};

export const initialsOf = (name) =>
  (name || "?").trim().split(/\s+/).slice(-2).map((w) => w[0]).join("").toUpperCase();

/** "2026-12-01T08:00:00Z" → "2 giờ trước". */
export const timeAgo = (iso) => {
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return "";
  const minutes = Math.round((Date.now() - parsed) / 60000);
  if (minutes < 1) return "Vừa xong";
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  return `${Math.round(days / 30)} tháng trước`;
};
