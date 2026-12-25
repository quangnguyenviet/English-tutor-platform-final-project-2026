/**
 * Staff Class Requests API service — Quản lý Lớp cần gia sư dành cho Nhân viên hỗ trợ & Admin.
 * Base URL lấy từ biến môi trường VITE_API_BASE_URL.
 */
import { bearerHeader } from "./authApi";

const BASE = import.meta.env.VITE_API_BASE_URL;

async function readJson(res) {
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    return {};
  }
  try {
    return await res.json();
  } catch {
    return {};
  }
}

function extractErrorMessage(data, fallback) {
  if (data?.message) return data.message;
  if (Array.isArray(data?.details)) return data.details.join("; ");
  if (typeof data?.details === "string") return data.details;
  return fallback;
}

async function request(path, { method = "GET", body, token } = {}, fallbackMessage) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...bearerHeader(token) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await readJson(res);
  if (!res.ok) {
    throw new Error(extractErrorMessage(data, `${fallbackMessage} (${res.status})`));
  }
  return data.result ?? data;
}

/** Danh sách lớp cần gia sư — GET /api/v1/class-requests */
export async function apiGetClassRequests({ tab, status, view, keyword, sort, page = 0, size = 20, token }) {
  const query = new URLSearchParams();
  if (tab) query.append("tab", tab);
  if (status) query.append("status", status);
  if (view) query.append("view", view);
  if (keyword && keyword.trim()) query.append("keyword", keyword.trim());
  if (sort) query.append("sort", sort);
  if (page !== undefined && page !== null) query.append("page", String(page));
  if (size !== undefined && size !== null) query.append("size", String(size));
  return request(`/api/v1/class-requests?${query.toString()}`, { token }, "Không thể tải danh sách lớp cần gia sư");
}

/** Số đếm hộp thư theo tab Của tôi / Chưa gán / Tất cả và trạng thái — GET /api/v1/class-requests/inbox-summary */
export async function apiGetInboxSummary(token) {
  return request(`/api/v1/class-requests/inbox-summary`, { token }, "Không thể lấy số lượng đơn");
}

/** Nhân viên hỗ trợ tự nhận đơn chưa gán — POST /api/v1/class-requests/{id}/claim */
export async function apiClaimClassRequest(id, token) {
  return request(`/api/v1/class-requests/${id}/claim`, { method: "POST", token }, "Không thể nhận xử lý đơn");
}

/** Chủ đơn trả đơn về Chưa gán — POST /api/v1/class-requests/{id}/release */
export async function apiReleaseClassRequest(id, token) {
  return request(`/api/v1/class-requests/${id}/release`, { method: "POST", token }, "Không thể trả đơn");
}

/** Chủ đơn bắt đầu xử lý (Chờ xử lý -> Đang xử lý) — POST /api/v1/class-requests/{id}/start */
export async function apiStartClassRequest(id, token) {
  return request(`/api/v1/class-requests/${id}/start`, { method: "POST", token }, "Không thể chuyển đơn sang Đang xử lý");
}

/** Số lượng lớp theo tab — GET /api/v1/class-requests/counts */
export async function apiGetClassRequestCounts(token) {
  return request(`/api/v1/class-requests/counts`, { token }, "Không thể lấy số lượng lớp");
}

/** Chi tiết lớp kèm danh sách ứng tuyển — GET /api/v1/class-requests/{id} */
export async function apiGetClassRequestDetail(id, token) {
  return request(`/api/v1/class-requests/${id}`, { token }, "Không thể lấy chi tiết lớp cần gia sư");
}

/** Danh sách gia sư ứng tuyển — GET /api/v1/class-requests/{id}/applications */
export async function apiGetClassApplications(id, token) {
  return request(`/api/v1/class-requests/${id}/applications`, { token }, "Không thể tải danh sách gia sư ứng tuyển");
}

/** Kiểm tra SĐT phụ huynh — POST /api/v1/class-requests/parent-check */
export async function apiCheckParent(phone, parentName, token) {
  return request(
    `/api/v1/class-requests/parent-check`,
    { method: "POST", body: { phone, parentName }, token },
    "Không thể kiểm tra số điện thoại"
  );
}

/** Tìm nhanh phụ huynh theo đầu SĐT — GET /api/v1/class-requests/parents/search */
export async function apiSearchParents(phone, token) {
  return request(
    `/api/v1/class-requests/parents/search?phone=${encodeURIComponent(phone)}`,
    { token },
    "Không thể tìm phụ huynh"
  );
}

/** Gắn đơn vào hồ sơ phụ huynh khác (đã có hoặc tạo mới) — PATCH /api/v1/class-requests/{id}/parent */
export async function apiLinkClassRequestParent(id, payload, token) {
  return request(
    `/api/v1/class-requests/${id}/parent`,
    { method: "PATCH", body: payload, token },
    "Không thể đổi phụ huynh liên hệ cho đơn"
  );
}

/** Tạo mới lớp cần gia sư — POST /api/v1/class-requests */
export async function apiCreateClassRequest(payload, token) {
  return request(`/api/v1/class-requests`, { method: "POST", body: payload, token }, "Không thể tạo lớp cần gia sư");
}

/** Bổ sung/sửa thông tin lớp — PUT /api/v1/class-requests/{id} */
export async function apiUpdateClassRequest(id, payload, token) {
  return request(`/api/v1/class-requests/${id}`, { method: "PUT", body: payload, token }, "Không thể cập nhật lớp cần gia sư");
}

/** Tỷ lệ phí mặc định theo loại lớp — GET /api/v1/class-requests/fee-rates */
export async function apiGetFeeRates(token) {
  return request("/api/v1/class-requests/fee-rates", { token }, "Không thể tải tỷ lệ phí");
}

/** Đăng lớp (WORKING → OPEN) — POST /api/v1/class-requests/{id}/publish */
export async function apiPublishClassRequest(id, token) {
  return request(`/api/v1/class-requests/${id}/publish`, { method: "POST", token }, "Không thể đăng tuyển lớp");
}

/** Gỡ đăng tuyển để sửa lại thông tin (OPEN → WORKING hoặc NEW) — POST /api/v1/class-requests/{id}/unpublish */
export async function apiUnpublishClassRequest(id, token, targetStatus = "WORKING") {
  return request(
    `/api/v1/class-requests/${id}/unpublish?status=${targetStatus}`,
    { method: "POST", token },
    "Không thể gỡ đăng tuyển lớp"
  );
}

/** Xác nhận ghép thành công — POST /api/v1/class-requests/{id}/complete-match */
export async function apiCompleteClassRequest(id, token) {
  return request(
    `/api/v1/class-requests/${id}/complete-match`,
    { method: "POST", token },
    "Không thể xác nhận ghép thành công"
  );
}

/** Ghép lại khi dạy thử không thành công — POST /api/v1/class-requests/{id}/rematch */
export async function apiRematchClassRequest(id, reason, token) {
  return request(
    `/api/v1/class-requests/${id}/rematch`,
    { method: "POST", body: { reason }, token },
    "Không thể ghép lại"
  );
}

/** Tạo hợp đồng cho 1 lượt ứng tuyển — POST /api/v1/class-requests/{id}/applications/{applicationId}/contracts */
export async function apiCreateStaffContract(id, applicationId, payload, token) {
  return request(
    `/api/v1/class-requests/${id}/applications/${applicationId}/contracts`,
    { method: "POST", body: payload, token },
    "Không thể tạo hợp đồng"
  );
}

/** Hủy lớp cần gia sư — POST /api/v1/class-requests/{id}/cancel */
export async function apiCancelClassRequest(id, reason, token) {
  return request(
    `/api/v1/class-requests/${id}/cancel`,
    { method: "POST", body: { reason }, token },
    "Không thể hủy lớp cần gia sư"
  );
}

