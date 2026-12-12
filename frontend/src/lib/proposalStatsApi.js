/** Thống kê đề xuất lớp học (chỉ ADMIN). */
import { bearerHeader } from "./authApi";

const BASE = import.meta.env.VITE_API_BASE_URL;

/** GET /api/v1/admin/proposals/stats — from/to dạng yyyy-MM-dd, bỏ trống là không giới hạn. */
export async function apiGetProposalStats({ from, to } = {}, token) {
  const query = new URLSearchParams();
  if (from) query.set("from", from);
  if (to) query.set("to", to);

  const res = await fetch(`${BASE}/api/v1/admin/proposals/stats?${query}`, { headers: bearerHeader(token) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Không thể tải thống kê đề xuất (${res.status})`);
  return data.result;
}
