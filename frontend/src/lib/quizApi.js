/**
 * API quiz của gia sư (soạn quiz thủ công, FR-13, V16) — quiz gắn BÀI GIẢNG
 * (lessons), không gắn buổi học. Khớp backend module `quiz` (mục 3.7,
 * lát cắt DRAFT→ASSIGNED). Base URL lấy từ VITE_API_BASE_URL (.env.local).
 */
import { bearerHeader } from "./authApi";

const BASE = import.meta.env.VITE_API_BASE_URL;

if (!BASE) {
  console.error("[quizApi] Thiếu biến môi trường VITE_API_BASE_URL. Kiểm tra file .env.local.");
}

async function readJson(res) {
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) return {};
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

async function request(token, path, options = {}) {
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...bearerHeader(token),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error("Không thể kết nối đến máy chủ. Vui lòng thử lại sau.");
  }

  const data = await readJson(res);
  if (!res.ok) {
    const error = new Error(extractErrorMessage(data, `Yêu cầu thất bại (${res.status})`));
    error.status = res.status;
    throw error;
  }
  return data.result ?? data;
}

// ---------------------------------------------------- QUIZ BÀI GIẢNG (FR-13, V16)

/**
 * Tạo quiz bản nháp (DRAFT) cho BÀI GIẢNG.
 * @param {string} token
 * @param {number|string} lessonId
 * @param {Object} payload - { title: string,
 *   questions: [{ questionText, optionA, optionB, optionC, optionD,
 *                 correctAnswer: "A"|"B"|"C"|"D", explanation?, cefrLevel?, skillCode? }] }
 * @returns {Promise<Object>} chi tiết quiz vừa tạo (kèm danh sách câu hỏi)
 */
export function apiCreateLessonQuiz(token, lessonId, payload) {
  return request(token, `/api/v1/lessons/${encodeURIComponent(lessonId)}/quizzes`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

/** Danh sách quiz của 1 bài giảng (card "Quiz bài giảng"). */
export function apiGetLessonQuizzes(token, lessonId) {
  return request(token, `/api/v1/lessons/${encodeURIComponent(lessonId)}/quizzes`);
}

/** Chi tiết quiz (mở lại bản nháp để sửa). */
export function apiGetQuiz(token, quizId) {
  return request(token, `/api/v1/quizzes/${encodeURIComponent(quizId)}`);
}

/** Sửa tiêu đề; quiz đã giao chỉ cập nhật các câu hiện có theo questionId. */
export function apiUpdateQuiz(token, quizId, payload) {
  return request(token, `/api/v1/quizzes/${encodeURIComponent(quizId)}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function apiRevokeQuiz(token, quizId) {
  return request(token, `/api/v1/quizzes/${encodeURIComponent(quizId)}/revoke`, {
    method: "POST",
  });
}

/** Lịch sử các lượt làm của học sinh trong quiz thuộc lớp của gia sư. */
export function apiGetTutorQuizAttempts(token, quizId) {
  return request(token, `/api/v1/tutor/quizzes/${encodeURIComponent(quizId)}/attempts`);
}

export function apiGetTutorQuizAttemptDetail(token, quizId, attemptId) {
  return request(token, `/api/v1/tutor/quizzes/${encodeURIComponent(quizId)}/attempts/${encodeURIComponent(attemptId)}`);
}

export function apiAssignQuiz(token, quizId, { deadline, tutorNote } = {}) {
  return request(token, `/api/v1/quizzes/${encodeURIComponent(quizId)}/assign`, {
    method: "POST",
    body: JSON.stringify({ deadline: deadline || null, tutorNote: tutorNote || null }),
  });
}

/** Danh sách skill thuộc lớp. */
export function apiGetClassSkills(token, classId) {
  return request(token, `/api/v1/classes/${encodeURIComponent(classId)}/skills`);
}

export function apiCreateClassSkill(token, classId, payload) {
  return request(token, `/api/v1/classes/${encodeURIComponent(classId)}/skills`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function apiAddSystemSkillToClass(token, classId, skillCode) {
  return request(token, `/api/v1/classes/${encodeURIComponent(classId)}/skills/system`, {
    method: "POST",
    body: JSON.stringify({ skillCode }),
  });
}

/** Catalog kỹ năng chung (chỉ đọc; không dùng trực tiếp để gắn vào quiz). */
export function apiGetSkills(token) {
  return request(token, `/api/v1/skills`);
}

// ---------------------------------------------------- TRỢ LÝ AI SOẠN QUIZ (FR-13, UC-T06)

/**
 * Trò chuyện với trợ lý AI để soạn / sửa bộ câu hỏi quiz. Backend gọi AI
 * Service, ghép ngữ cảnh ẩn danh của học sinh (SKP + catalog kỹ năng) và
 * trả về nhận xét + bộ câu đề xuất (sẵn map vào form).
 *
 * @param {string} token
 * @param {number|string} lessonId - Bài giảng (V16; guard quyền sở hữu)
 * @param {Object} payload
 * @param {string} payload.message - Yêu cầu của gia sư (bắt buộc)
 * @param {number} [payload.quizId] - ID quiz DRAFT đang sửa (nếu có)
 * @param {Array<{role: string, content: string}>} [payload.recentMessages]
 *        - Lịch hội thoại gần nhất (chat stateless, tối đa 10 tin)
 * @param {string} [payload.cefrHint] - CEFR mục tiêu từ form cấu hình
 * @param {Array<{questionText: string, optionA: string, optionB: string,
 *   optionC: string, optionD: string, correctAnswer: string, explanation: string|null,
 *   cefrLevel: string|null, skillCode: string|null}>} [payload.pendingQuestions]
 *        - Trọn bộ câu hỏi đang có trên form gia sư (đã loại câu rỗng) để AI
 *          nhìn thấy bài đang soạn và hiểu "câu số k" khi sửa câu.
 * @returns {Promise<{reply: string, skillAction: string, proposedSkill: Object|null, draftQuestions: Array<{
 *   questionText, optionA, optionB, optionC, optionD, correctAnswer,
 *   explanation, cefrLevel, classSkillId, index, insertAfter }>, deleteIndexes: Array<number>}>}
 *   `index` = số thứ tự (1-based) câu trong bản nháp hiện tại mà câu này THAY
 *   thế (gia sư nói "sửa câu số k"); null = câu mới. `insertAfter` (chỉ có
 *   nghĩa khi `index` null): vị trí 1-based câu có sẵn mà câu mới cần nằm
 *   ngay SAU; null = thêm vào cuối. `deleteIndexes`: số thứ tự (1-based) các
 *   câu gia sư yêu cầu XÓA khỏi bài (gia sư nói "xóa câu k").
 */
export function apiAiChatQuiz(token, lessonId, payload) {
  return request(
    token,
    `/api/v1/lessons/${encodeURIComponent(lessonId)}/quizzes/ai-chat`,
    { method: "POST", body: JSON.stringify(payload) }
  );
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

/**
 * Phiên bản SSE streaming của trợ lý AI soạn/sửa quiz:
 * nhận dần các event `status`, `reply_delta`, `done`, `error`.
 * Trả về Promise resolve với payload `done` (cùng shape với `apiAiChatQuiz`).
 */
export async function apiAiChatQuizStream(
  token,
  lessonId,
  payload,
  { onStatus, onReplyDelta, signal } = {}
) {
  let res;
  try {
    res = await fetch(
      `${BASE}/api/v1/lessons/${encodeURIComponent(lessonId)}/quizzes/ai-chat/stream`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
          ...bearerHeader(token),
        },
        body: JSON.stringify(payload),
        signal,
      }
    );
  } catch (err) {
    if (err?.name === "AbortError") throw err;
    throw new Error("Không kết nối được máy chủ. Vui lòng thử lại.");
  }

  if (!res.ok) {
    const data = await readJson(res);
    const err = new Error(extractErrorMessage(data, `Yêu cầu thất bại (${res.status}).`));
    err.status = res.status;
    err.code = data?.code;
    throw err;
  }
  if (!res.body) {
    throw new Error("Trình duyệt không hỗ trợ đọc stream phản hồi.");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult = null;

  const handleEvent = (evt) => {
    if (!evt) return;
    if (evt.name === "status") {
      onStatus?.(evt.data);
    } else if (evt.name === "reply_delta") {
      if (evt.data?.text) onReplyDelta?.(evt.data.text);
    } else if (evt.name === "done") {
      finalResult = evt.data;
    } else if (evt.name === "error") {
      throw new Error(evt.data?.message || "Dịch vụ AI đang không khả dụng.");
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (value) {
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
      let idx;
      while ((idx = buffer.indexOf("\n\n")) >= 0) {
        const raw = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 2);
        handleEvent(parseSseBlock(raw));
      }
    }
    if (done) break;
  }

  if (buffer.trim()) {
    handleEvent(parseSseBlock(buffer.trim()));
  }

  if (!finalResult) {
    throw new Error("Kết nối stream AI bị ngắt trước khi hoàn tất.");
  }
  return finalResult;
}

/**
 * Bảng thống kê hồ sơ kỹ năng học sinh của lớp (drawer SKP, FR-13).
 * Sắp theo tỷ lệ sai giảm dần + thời gian chưa ôn. Rỗng nếu chưa có dữ
 * liệu trả lời quiz.
 * @param {string} token
 * @param {number|string} classId
 * @returns {Promise<Array<{skillCode, skillName, category, totalCorrect,
 *   totalIncorrect, totalAttempts, errorRate, lastPracticedAt}>>}
 */
export function apiGetSkillProfile(token, classId) {
  return request(token, `/api/v1/classes/${encodeURIComponent(classId)}/skill-profile`);
}

// ---------------------------------------------------- META HIỂN THỊ

/** Trạng thái quiz → nhãn + tone badge (chuẩn tone AGENTS.md). */
export const QUIZ_STATUS_META = {
  DRAFT: { label: "Nháp", tone: "amber" },
  ASSIGNED: { label: "Đã giao", tone: "blue" },
};
