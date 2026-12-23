/**
 * Auth API service — wrapper gọi Identity Service backend.
 * Base URL được lấy từ biến môi trường VITE_API_BASE_URL (định nghĩa trong .env.local).
 * Ví dụ: VITE_API_BASE_URL=http://localhost:8080
 */
const BASE = import.meta.env.VITE_API_BASE_URL;

if (!BASE) {
  console.error("[authApi] Thiếu biến môi trường VITE_API_BASE_URL. Kiểm tra file .env.local.");
}


/**
 * Đăng nhập — POST /api/v1/auth/token
 *
 * @param {string} username
 * @param {string} password
 * @returns {Promise<{ token: string, authenticated: boolean }>}
 * @throws {Error} khi credentials sai hoặc network error
 */
export async function apiLogin(username, password) {
  const res = await fetch(`${BASE}/api/v1/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });

  const data = await res.json();

  // Backend trả về: { code, message, result: { token, authenticated } }
  if (!res.ok || !data.result?.authenticated) {
    throw new Error(data.message || "Tên đăng nhập hoặc mật khẩu không đúng");
  }

  return data.result; // { token, authenticated, mustChangePassword? }
}

// Bước 1 đăng nhập Google: gửi state, codeChallenge (PKCE) và nonce lên BE để lấy URL chuyển hướng sang Google (GET /auth/google/authorization-url).
export async function apiGetGoogleAuthorizationUrl({ redirectUri, state, codeChallenge, nonce }) {
  const query = new URLSearchParams({ redirectUri, state, codeChallenge, nonce });
  const res = await fetch(`${BASE}/api/v1/auth/google/authorization-url?${query}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.result?.authorizationUrl) {
    throw new Error(data.message || "Không thể bắt đầu đăng nhập Google");
  }
  return data.result.authorizationUrl;
}

// Bước 2 đăng nhập Google: gửi code Google trả về kèm codeVerifier lên BE (POST /auth/google/callback); BE trả JWT và cờ newUser, không có cờ authenticated thì coi là thất bại.
export async function apiGoogleCallback(body) {
  const res = await fetch(`${BASE}/api/v1/auth/google/callback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.result?.authenticated) {
    throw new Error(data.message || "Đăng nhập Google thất bại");
  }
  return data.result;
}

/**
 * Đổi mật khẩu — POST /api/v1/auth/change-password (API_DESIGN 3.1).
 * Bắt buộc ở lần đăng nhập đầu của học sinh.
 *
 * @param {string} token
 * @param {{ oldPassword: string, newPassword: string }} body
 * @throws {Error} khi mật khẩu cũ sai hoặc mật khẩu mới không đạt yêu cầu
 */
export async function apiChangePassword(token, { oldPassword, newPassword }) {
  let res;
  try {
    res = await fetch(`${BASE}/api/v1/auth/change-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...bearerHeader(token) },
      body: JSON.stringify({ oldPassword, newPassword }),
    });
  } catch {
    throw new Error("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
  }
  let data = {};
  try {
    data = await res.json();
  } catch {
    // body rỗng
  }
  if (!res.ok) {
    throw new Error(data.message || "Đổi mật khẩu thất bại");
  }
}

/**
 * Đăng xuất — POST /api/v1/auth/logout
 * Blacklist token hiện tại trên server.
 *
 * @param {string} token - JWT token đang dùng
 * @returns {Promise<void>}
 */
export async function apiLogout(token) {
  try {
    await fetch(`${BASE}/api/v1/auth/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
  } catch {
    // Ignore network errors khi logout — vẫn xóa local session
  }
}

/**
 * Introspect token — POST /api/v1/auth/introspect
 * Kiểm tra token còn hợp lệ trên server không (chưa bị blacklist, chưa hết hạn).
 *
 * @param {string} token
 * @returns {Promise<boolean>}
 */
export async function apiIntrospect(token) {
  try {
    const res = await fetch(`${BASE}/api/v1/auth/introspect`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const data = await res.json();
    return data.result?.valid === true;
  } catch {
    return false;
  }
}

/**
 * Gia hạn phiên — POST /api/v1/auth/refresh. Token cũ có thể đã hết hạn miễn là còn trong thời hạn gia hạn của backend.
 *
 * @param {string} token
 * @returns {Promise<string|null>} token mới, hoặc null nếu không gia hạn được (phải đăng nhập lại)
 */
export async function apiRefreshToken(token) {
  try {
    const res = await fetch(`${BASE}/api/v1/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    const data = await res.json();
    return res.ok && data.result?.authenticated ? data.result.token : null;
  } catch {
    return null;
  }
}

/**
 * Tạo Authorization header chuẩn Bearer cho các API call sau này.
 *
 * @param {string} token
 * @returns {{ Authorization: string }}
 */
export function bearerHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

/**
 * Đăng ký tài khoản gia sư mới — POST /api/v1/auth/register-tutor
 *
 * @param {string} fullName
 * @param {string} email
 * @param {string} password
 * @returns {Promise<{ token: string, authenticated: boolean, userId: number, username: string, fullName: string, role: string, profileStatus: string }>}
 * @throws {Error} khi email đã tồn tại hoặc validation error
 */
export async function apiRegisterTutor(fullName, email, password) {
  const res = await fetch(`${BASE}/api/v1/auth/register-tutor`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fullName, email, password }),
  });

  const data = await res.json();

  // Backend trả về: { code, message, result: { token, authenticated, userId, username, fullName, role, profileStatus } }
  if (!res.ok || !data.result?.authenticated) {
    throw new Error(data.message || "Đăng ký thất bại");
  }

  return data.result;
}
