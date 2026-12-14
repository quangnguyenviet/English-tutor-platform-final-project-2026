/**
 * API danh sách lớp học cho Nhân viên hỗ trợ & Admin (menu "Quản lý lớp học").
 */
import { bearerHeader } from "./authApi";

const BASE = import.meta.env.VITE_API_BASE_URL;

async function request(path, token, fallbackMessage) {
  const res = await fetch(`${BASE}${path}`, { headers: bearerHeader(token) });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new Error(data?.message || `${fallbackMessage} (${res.status})`);
  }
  return data.result ?? data;
}

/**
 * GET /api/v1/staff/classes?status=TRIAL|ACTIVE|CANCELLED&state=...
 * state: với TRIAL là NOT_REPORTED | LATE | AWAITING | TUITION; với CANCELLED là giai đoạn TRIAL | ACTIVE.
 */
export function apiGetStaffClasses({ status, state, q, page = 0, size = 20, token }) {
  const query = new URLSearchParams({ status, page: String(page), size: String(size) });
  if (state) query.append("state", state);
  if (q) query.append("q", q);
  return request(`/api/v1/staff/classes?${query.toString()}`, token, "Không thể tải danh sách lớp học");
}

/** GET /api/v1/staff/classes/counts */
export function apiGetStaffClassCounts(token) {
  return request("/api/v1/staff/classes/counts", token, "Không thể lấy số lượng lớp học");
}

/** Không đồng ý báo cáo dạy thử thành công của gia sư, kèm lý do. */
export async function apiRejectTrialReport(classId, reason, token) {
  const res = await fetch(`${BASE}/api/v1/staff/classes/${classId}/trial-report/reject`, {
    method: "POST",
    headers: { ...bearerHeader(token), "Content-Type": "application/json" },
    body: JSON.stringify({ reason }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.message || `Không thể gửi phản hồi (${res.status})`);
  }
}
