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

test("validateGenerationConfig: chỉ bắt buộc mô tả nội dung", () => {
  assert.match(validateGenerationConfig({ description: "", skills: [] }), /mô tả/);
  assert.equal(validateGenerationConfig({ description: "Past Simple", skills: [] }), "");
});

test("buildGenerationMessage: chứa đầy đủ cấu hình sinh", () => {
  const message = buildGenerationMessage(
    { count: 5, cefr: "B1", difficulty: "medium", description: "Ôn thì quá khứ đơn trong ngữ cảnh đời sống", skills: ["grammar"] },
    [{ classSkillId: "grammar", name: "Ngữ pháp" }]
  );
  assert.match(message, /đúng 5 câu/);
  assert.match(message, /Ôn thì quá khứ đơn/);
  assert.match(message, /B1/);
  assert.match(message, /Ngữ pháp/);
});
