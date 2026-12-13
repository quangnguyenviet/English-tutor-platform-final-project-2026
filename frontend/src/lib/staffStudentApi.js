/**
 * API "Quản lý học sinh" cho nhân viên hỗ trợ / admin — /api/v1/staff/students
 */
import { bearerHeader } from "./authApi";

const BASE = import.meta.env.VITE_API_BASE_URL;

async function request(path, token, { method = "GET", body, fallback } = {}) {
  const res = await fetch(`${BASE}/api/v1/staff/students${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...bearerHeader(token) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = {};
  if ((res.headers.get("content-type") || "").includes("application/json")) {
    data = await res.json().catch(() => ({}));
  }
  if (!res.ok) {
    throw new Error(data?.message || `${fallback} (${res.status})`);
  }
  return data.result ?? data;
}

/**
 * @param {{keyword?: string, level?: string, hasTutor?: boolean|null, page?: number, size?: number}} params
 * @returns {Promise<{items: Object[], page: number, size: number, totalItems: number, totalPages: number}>}
 */
export function apiGetStaffStudents({ keyword, level, hasTutor, page = 0, size = 20 } = {}, token) {
  const q = new URLSearchParams({ page, size });
  if (keyword && keyword.trim()) q.set("keyword", keyword.trim());
  if (level) q.set("level", level);
  if (hasTutor === true || hasTutor === false) q.set("hasTutor", hasTutor);
  return request(`?${q.toString()}`, token, { fallback: "Không thể tải danh sách học sinh" });
}

/** @returns {Promise<{student: Object, classes: Object[]}>} */
export function apiGetStaffStudentDetail(studentId, token) {
  return request(`/${studentId}`, token, { fallback: "Không thể tải chi tiết học sinh" });
}

/** @param {"ACTIVE"|"INACTIVE"} status */
export function apiUpdateStaffStudentStatus(studentId, status, token) {
  return request(`/${studentId}/status`, token, {
    method: "PATCH",
    body: { status },
    fallback: "Cập nhật trạng thái thất bại",
  });
}
