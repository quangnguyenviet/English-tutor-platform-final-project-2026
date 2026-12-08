/** Cấu hình sinh quiz từ form — pure functions, không gọi API. */
export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const DIFFICULTIES = [
  { value: "easy", label: "Dễ" },
  { value: "medium", label: "Trung bình" },
  { value: "hard", label: "Khó" },
];

export function createDefaultGenerationConfig(detail, skills = []) {
  return {
    description: detail?.title || "",
    count: 5,
    cefr: "B1",
    difficulty: "medium",
    skills: [],
  };
}

export function normalizeGenerationConfig(config) {
  const count = Number(config?.count);
  const skillCodes = Array.isArray(config?.skills)
    ? [...new Set(config.skills.filter(Boolean))]
    : [];
  return {
    description: String(config?.description || "").trim(),
    count: Number.isFinite(count) ? Math.min(20, Math.max(1, Math.round(count))) : 5,
    cefr: CEFR_LEVELS.includes(config?.cefr) ? config.cefr : "B1",
    difficulty: DIFFICULTIES.some((item) => item.value === config?.difficulty)
      ? config.difficulty
      : "medium",
    skills: skillCodes,
  };
}

export function validateGenerationConfig(config) {
  const value = normalizeGenerationConfig(config);
  if (!value.description) return "Vui lòng mô tả nội dung bài quiz.";
  return "";
}

export function buildGenerationMessage(config, skillCatalog = []) {
  const value = normalizeGenerationConfig(config);
  const names = value.skills.map((code) => {
    const skill = skillCatalog.find((item) => String(item.classSkillId) === String(code));
    return skill ? `${skill.name}${skill.description ? ` — ${skill.description}` : ""}` : code;
  });
  const difficulty = DIFFICULTIES.find((item) => item.value === value.difficulty)?.label;
  const lines = [
    `Tạo đúng ${value.count} câu trắc nghiệm tiếng Anh.`,
    `Mô tả nội dung bài quiz: ${value.description}.`,
    `Trình độ CEFR: ${value.cefr}.`,
    `Độ khó: ${difficulty}.`,
    `Kỹ năng cần kiểm tra: ${names.join(", ")}.`,
  ];
  lines.push("Mỗi câu phải có đủ 4 lựa chọn A, B, C, D và lời giải thích tiếng Việt.");
  return lines.join(" ");
}
