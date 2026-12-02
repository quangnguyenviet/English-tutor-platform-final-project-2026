/**
 * API danh sách lớp học cho Lễ tân & Admin (menu "Quản lý lớp học").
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

/** GET /api/v1/staff/classes?status=TRIAL|ACTIVE */
export function apiGetStaffClasses({ status, q, page = 0, size = 20, token }) {
  const query = new URLSearchParams({ status, page: String(page), size: String(size) });
  if (q) query.append("q", q);
  return request(`/api/v1/staff/classes?${query.toString()}`, token, "Không thể tải danh sách lớp học");
}

/** GET /api/v1/staff/classes/counts */
export function apiGetStaffClassCounts(token) {
  return request("/api/v1/staff/classes/counts", token, "Không thể lấy số lượng lớp học");
}
