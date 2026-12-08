/**
 * quizImportModel.js
 * Nhập câu hỏi quiz từ JSON (dán hoặc tệp) và tạo prompt mẫu để gia sư nhờ
 * công cụ AI bên ngoài soạn câu hỏi đúng định dạng.
 *
 * Toàn bộ là pure functions — không phụ thuộc DOM, không gọi API.
 * Giới hạn khớp backend `QuizQuestionRequest` / `CreateQuizRequest`.
 */

export const IMPORT_MAX_FILE_BYTES = 1024 * 1024;
const TITLE_MAX = 200;
const OPTION_MAX = 500;
const LETTERS = ["A", "B", "C", "D"];
const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];

/** Ví dụ một bộ câu hỏi đúng định dạng (dùng trong prompt và ô gợi ý). */
export const IMPORT_SAMPLE = {
  title: "Quiz ôn tập Past Simple",
  questions: [
    {
      questionText: "She ___ to Da Nang last summer.",
      options: ["go", "goes", "went", "gone"],
      correctAnswer: "C",
      explanation: "“Last summer” là dấu hiệu của thì quá khứ đơn.",
      cefrLevel: "A2",
      skillCode: null,
    },
  ],
};

const asText = (value) =>
  typeof value === "string" || typeof value === "number" ? String(value).trim() : "";

/**
 * Lấy đoạn JSON trong văn bản người dùng dán: bỏ rào ```json … ``` và lời dẫn
 * trước/sau mà công cụ AI hay chèn thêm.
 */
function parseJsonText(text) {
  const raw = String(text ?? "").replace(/^﻿/, "").trim();
  if (!raw) throw new Error("Chưa có nội dung JSON.");

  const candidates = [raw];
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) candidates.push(fence[1].trim());
  for (const [open, close] of [["{", "}"], ["[", "]"]]) {
    const start = raw.indexOf(open);
    const end = raw.lastIndexOf(close);
    if (start >= 0 && end > start) candidates.push(raw.slice(start, end + 1));
  }
  // Ưu tiên đoạn bắt đầu sớm nhất (tránh lấy nhầm mảng con bên trong object).
  candidates.sort((a, b) => raw.indexOf(a) - raw.indexOf(b) || b.length - a.length);

  let firstError = null;
  for (const candidate of candidates) {
    try {
      return JSON.parse(candidate);
    } catch (err) {
      firstError ??= err;
    }
  }
  throw new Error(`JSON không hợp lệ: ${firstError.message}`);
}

/** 4 lựa chọn từ `options` (mảng hoặc object A–D) hoặc `optionA`…`optionD`. */
function readOptions(item) {
  const source = item.options;
  let options;
  if (Array.isArray(source)) {
    options = source.map(asText);
  } else if (source && typeof source === "object") {
    options = LETTERS.map((l) => asText(source[l] ?? source[l.toLowerCase()]));
  } else {
    options = LETTERS.map((l) => asText(item[`option${l}`]));
  }
  // Bỏ tiền tố "A." / "B)" nếu cả 4 lựa chọn đều được đánh chữ theo thứ tự.
  const prefixed =
    options.length === 4 && options.every((o, i) => new RegExp(`^${LETTERS[i]}[.)]\\s+`).test(o));
  return prefixed ? options.map((o) => o.slice(2).trim()) : options;
}

/** Đáp án đúng: chữ A–D, hoặc đúng nguyên văn một lựa chọn. Không rõ → "". */
function readCorrectAnswer(value, options) {
  const text = asText(value);
  const letter = text.match(/^([A-Da-d])[.)]?$/);
  if (letter) return letter[1].toUpperCase();
  const matches = options
    .map((o, i) => (text && o.toLowerCase() === text.toLowerCase() ? LETTERS[i] : null))
    .filter(Boolean);
  return matches.length === 1 ? matches[0] : "";
}

function readQuestion(item, number, skillCodes, errors, warnings) {
  const fail = (message) => {
    errors.push(`Câu ${number}: ${message}`);
    return null;
  };
  if (!item || typeof item !== "object" || Array.isArray(item)) {
    return fail("không phải một đối tượng câu hỏi.");
  }

  const questionText = asText(item.questionText ?? item.question);
  if (!questionText) return fail("thiếu nội dung câu hỏi (questionText).");

  const options = readOptions(item);
  if (options.length !== 4) return fail(`cần đúng 4 lựa chọn, đang có ${options.length}.`);
  const emptyAt = options.findIndex((o) => !o);
  if (emptyAt >= 0) return fail(`lựa chọn ${LETTERS[emptyAt]} đang trống.`);
  const longAt = options.findIndex((o) => o.length > OPTION_MAX);
  if (longAt >= 0) return fail(`lựa chọn ${LETTERS[longAt]} dài quá ${OPTION_MAX} ký tự.`);

  const correctAnswer = readCorrectAnswer(item.correctAnswer ?? item.answer, options);
  if (!correctAnswer) return fail("đáp án đúng (correctAnswer) phải là A, B, C hoặc D.");

  const cefrLevel = asText(item.cefrLevel).toUpperCase();
  if (!cefrLevel) return fail("thiếu mức CEFR (cefrLevel).");
  if (!CEFR_LEVELS.includes(cefrLevel)) {
    return fail(`mức CEFR không hợp lệ “${cefrLevel}”.`);
  }

  let skillCode = asText(item.skillCode);
  if (skillCode && !skillCodes.has(skillCode)) {
    warnings.push(`Câu ${number}: bỏ qua mã kỹ năng không có trong hệ thống “${skillCode}”.`);
    skillCode = "";
  }

  return {
    questionText,
    options,
    correctAnswer,
    explanation: asText(item.explanation),
    cefrLevel,
    skillCode,
  };
}

/**
 * Đọc văn bản JSON thành câu hỏi theo shape của form soạn quiz.
 * Chấp nhận `{ title, questions: [...] }` hoặc mảng câu hỏi.
 *
 * @param {string} text
 * @param {Array<{skillCode: string}>} [skills] - danh mục kỹ năng của hệ thống
 * @returns {{title: string, questions: Array<Object>, errors: string[], warnings: string[]}}
 *   `questions` chỉ gồm câu hợp lệ; mỗi câu lỗi có một dòng trong `errors`.
 */
export function parseQuizImport(text, skills = []) {
  const result = { title: "", questions: [], errors: [], warnings: [] };
  let data;
  try {
    data = parseJsonText(text);
  } catch (err) {
    result.errors.push(err.message);
    return result;
  }

  const items = Array.isArray(data) ? data : data?.questions;
  if (!Array.isArray(items) || items.length === 0) {
    result.errors.push("Không tìm thấy danh sách câu hỏi (trường “questions” hoặc một mảng câu hỏi).");
    return result;
  }

  result.title = Array.isArray(data) ? "" : asText(data.title);
  if (result.title.length > TITLE_MAX) {
    result.title = result.title.slice(0, TITLE_MAX);
    result.warnings.push(`Tiêu đề dài quá ${TITLE_MAX} ký tự, đã được cắt bớt.`);
  }

  const skillCodes = new Set(skills.map((s) => s.skillCode));
  items.forEach((item, i) => {
    const question = readQuestion(item, i + 1, skillCodes, result.errors, result.warnings);
    if (question) result.questions.push(question);
  });
  return result;
}

const isEmptyQuestion = (q) =>
  !String(q.questionText || "").trim() && (q.options || []).every((o) => !String(o || "").trim());

/**
 * Đưa câu hỏi đã nhập vào danh sách hiện có.
 * @param {"append"|"replace"} mode - append: giữ câu đã soạn (bỏ các ô còn trống).
 */
export function mergeImported(current, imported, mode) {
  if (mode === "replace") return [...imported];
  return [...(current || []).filter((q) => !isEmptyQuestion(q)), ...imported];
}

/**
 * Prompt mẫu để gia sư dán vào công cụ AI bên ngoài.
 *
 * @param {{topic?: string, count?: number|string, level?: string,
 *          skills?: Array<{skillCode: string, skillName: string}>}} options
 */
export function buildQuizPrompt({ topic, count, level, skills = [] } = {}) {
  const subject = String(topic || "").trim() || "[điền chủ đề]";
  const total = Number(count) > 0 ? Math.floor(Number(count)) : 10;
  const cefr = CEFR_LEVELS.includes(level) ? level : "[điền trình độ, ví dụ A2]";
  const skillLines = skills.length
    ? `- skillCode: chọn đúng một mã phù hợp nhất trong danh sách dưới đây, không có mã phù hợp thì để null.\n${skills
        .map((s) => `    ${s.skillCode} — ${s.skillName}`)
        .join("\n")}`
    : "- skillCode: để null.";

  return `Bạn là giáo viên tiếng Anh. Hãy soạn ${total} câu hỏi trắc nghiệm tiếng Anh về chủ đề "${subject}", trình độ CEFR ${cefr}.
Nếu tôi gửi kèm tài liệu bài giảng thì câu hỏi phải bám sát nội dung trong tài liệu đó.

Yêu cầu:
- Mỗi câu có đúng 4 lựa chọn và chỉ 1 đáp án đúng; chia đáp án đúng tương đối đều giữa A, B, C, D.
- "options" là mảng 4 chuỗi, KHÔNG ghi "A.", "B." ở đầu mỗi lựa chọn; mỗi lựa chọn tối đa ${OPTION_MAX} ký tự.
- "correctAnswer" là một chữ cái A, B, C hoặc D, ứng với vị trí trong mảng "options".
- "explanation": giải thích đáp án ngắn gọn bằng tiếng Việt.
- "cefrLevel": một trong ${CEFR_LEVELS.join(", ")}.
${skillLines}

Chỉ trả về JSON hợp lệ đúng cấu trúc dưới đây, không thêm lời dẫn nào khác. Dấu ngoặc kép bên trong nội dung phải được viết thành \\" hoặc thay bằng dấu ngoặc đơn.

${JSON.stringify(IMPORT_SAMPLE, null, 2)}`;
}
