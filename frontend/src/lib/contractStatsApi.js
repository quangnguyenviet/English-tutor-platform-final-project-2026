/** Thống kê hợp đồng (chỉ ADMIN). */
import { bearerHeader } from "./authApi";

const BASE = import.meta.env.VITE_API_BASE_URL;

/** GET /api/v1/admin/contracts/stats — from/to dạng yyyy-MM-dd, bỏ trống là không giới hạn; groupBy là DAY hoặc MONTH. */
export async function apiGetContractStats({ from, to, groupBy } = {}, token) {
  const query = new URLSearchParams();
  if (from) query.set("from", from);
  if (to) query.set("to", to);
  if (groupBy) query.set("groupBy", groupBy);

  const res = await fetch(`${BASE}/api/v1/admin/contracts/stats?${query}`, { headers: bearerHeader(token) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Không thể tải thống kê hợp đồng (${res.status})`);
  return data.result;
}
