import assert from "node:assert/strict";
import test from "node:test";
import {
  buildGenerationMessage,
  normalizeGenerationConfig,
  validateGenerationConfig,
} from "./quizGenerationConfig.js";

test("normalizeGenerationConfig: giới hạn số câu và loại kỹ năng trùng", () => {
  const result = normalizeGenerationConfig({ count: 99, cefr: "Z9", skills: ["grammar", "grammar", ""] });
  assert.equal(result.count, 20);
  assert.equal(result.cefr, "B1");
  assert.equal(result.difficulty, "medium");
  assert.deepEqual(result.skills, ["grammar"]);
});

test("validateGenerationConfig: bắt buộc chủ điểm và kỹ năng", () => {
  assert.match(validateGenerationConfig({ topic: "", skills: ["grammar"] }), /chủ điểm/);
  assert.match(validateGenerationConfig({ topic: "Past Simple", skills: [] }), /kỹ năng/);
  assert.equal(validateGenerationConfig({ topic: "Past Simple", skills: ["grammar"] }), "");
});

test("buildGenerationMessage: chứa đầy đủ cấu hình sinh", () => {
  const message = buildGenerationMessage(
    { count: 5, cefr: "B1", difficulty: "medium", topic: "Past Simple", skills: ["grammar"], learningGoal: "Ôn tập" },
    [{ skillCode: "grammar", skillName: "Ngữ pháp" }]
  );
  assert.match(message, /đúng 5 câu/);
  assert.match(message, /Past Simple/);
  assert.match(message, /B1/);
  assert.match(message, /grammar \(Ngữ pháp\)/);
  assert.match(message, /Ôn tập/);
});
