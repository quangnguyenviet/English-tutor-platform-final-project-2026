/** Cấu hình sinh quiz từ form — pure functions, không gọi API. */
export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"];
export const DIFFICULTIES = [
  { value: "easy", label: "Dễ" },
  { value: "medium", label: "Trung bình" },
  { value: "hard", label: "Khó" },
];

export function createDefaultGenerationConfig(detail, skills = []) {
  return {
    title: "",
    learningGoal: "",
    topic: detail?.title || "",
    count: 5,
    cefr: "B1",
    difficulty: "medium",
    skills: skills.slice(0, 2).map((skill) => String(skill.classSkillId)),
  };
}

export function normalizeGenerationConfig(config) {
  const count = Number(config?.count);
  const skillCodes = Array.isArray(config?.skills)
    ? [...new Set(config.skills.filter(Boolean))]
    : [];
  return {
    title: String(config?.title || "").trim(),
    learningGoal: String(config?.learningGoal || "").trim(),
    topic: String(config?.topic || "").trim(),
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
  if (!value.topic) return "Vui lòng nhập chủ điểm cần sinh câu hỏi.";
  if (value.skills.length === 0) return "Vui lòng chọn ít nhất một kỹ năng cần kiểm tra.";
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
    `Chủ điểm: ${value.topic}.`,
    `Trình độ CEFR: ${value.cefr}.`,
    `Độ khó: ${difficulty}.`,
    `Kỹ năng cần kiểm tra: ${names.join(", ")}.`,
  ];
  if (value.learningGoal) lines.push(`Mục tiêu kiểm tra: ${value.learningGoal}.`);
  lines.push("Mỗi câu phải có đủ 4 lựa chọn A, B, C, D và lời giải thích tiếng Việt.");
  return lines.join(" ");
}
