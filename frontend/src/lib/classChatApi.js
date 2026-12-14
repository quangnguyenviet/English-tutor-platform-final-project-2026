import { bearerHeader } from "./authApi";

const BASE = import.meta.env.VITE_API_BASE_URL;

async function request(token, path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...bearerHeader(token),
      },
    });
  } catch {
    throw new Error("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
  }
  let data = {};
  try {
    data = await res.json();
  } catch {
    // không có thân JSON
  }
  if (!res.ok) throw new Error(data?.message || `Yêu cầu thất bại (${res.status})`);
  return data.result ?? data;
}

export const apiGetClassChats = (token) => request(token, "/api/v1/class-chats");

export const apiListClassMessages = (token, classId) =>
  request(token, `/api/v1/classes/${encodeURIComponent(classId)}/chat/messages`);

export const apiSendClassMessage = (token, classId, content) =>
  request(token, `/api/v1/classes/${encodeURIComponent(classId)}/chat/messages`, {
    method: "POST",
    body: JSON.stringify({ content }),
  });
