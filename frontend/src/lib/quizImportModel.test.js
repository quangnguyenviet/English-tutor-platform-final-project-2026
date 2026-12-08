import assert from "node:assert/strict";
import test from "node:test";
import { buildQuizPrompt, IMPORT_SAMPLE, mergeImported, parseQuizImport } from "./quizImportModel.js";

const SKILLS = [{ skillCode: "past_simple", skillName: "Thì quá khứ đơn" }];

const item = (extra = {}) => ({
  questionText: "She ___ home.",
  options: ["go", "goes", "went", "gone"],
  correctAnswer: "C",
  cefrLevel: "A2",
  ...extra,
});

const parse = (data) => parseQuizImport(JSON.stringify(data), SKILLS);

test("parseQuizImport: object có tiêu đề và câu hỏi đầy đủ", () => {
  const result = parse({ title: "Ôn tập", questions: [item({ cefrLevel: "a2", skillCode: "past_simple" })] });
  assert.equal(result.title, "Ôn tập");
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.questions[0], {
    questionText: "She ___ home.",
    options: ["go", "goes", "went", "gone"],
    correctAnswer: "C",
    explanation: "",
    cefrLevel: "A2",
    skillCode: "past_simple",
  });
});

test("parseQuizImport: mảng câu hỏi, dạng optionA–D và options object", () => {
  const result = parse([
    { question: "Q1", optionA: "a", optionB: "b", optionC: "c", optionD: "d", answer: "b", cefrLevel: "A2" },
    item({ options: { A: "a", B: "b", C: "c", D: "d" } }),
  ]);
  assert.equal(result.questions.length, 2);
  assert.equal(result.questions[0].correctAnswer, "B");
  assert.deepEqual(result.questions[1].options, ["a", "b", "c", "d"]);
});

test("parseQuizImport: bỏ rào markdown và lời dẫn quanh JSON", () => {
  const json = JSON.stringify({ title: "T", questions: [item()] });
  for (const text of ["```json\n" + json + "\n```", `Đây là kết quả:\n${json}\nChúc bạn dạy tốt!`]) {
    const result = parseQuizImport(text, SKILLS);
    assert.equal(result.title, "T");
    assert.equal(result.questions.length, 1);
  }
});

test("parseQuizImport: đáp án ghi nguyên văn và tiền tố A./B. được xử lý", () => {
  const result = parse([item({ options: ["A. go", "B. goes", "C. went", "D. gone"], correctAnswer: "went" })]);
  assert.deepEqual(result.questions[0].options, ["go", "goes", "went", "gone"]);
  assert.equal(result.questions[0].correctAnswer, "C");
});

test("parseQuizImport: câu lỗi bị loại và báo đúng số câu", () => {
  const result = parse([
    item(),
    item({ options: ["a", "b", "c"] }),
    item({ correctAnswer: "E" }),
    item({ questionText: " " }),
    item({ options: ["a", "", "c", "d"] }),
    item({ options: ["a".repeat(501), "b", "c", "d"] }),
  ]);
  assert.equal(result.questions.length, 1);
  assert.equal(result.errors.length, 5);
  assert.match(result.errors[0], /^Câu 2: cần đúng 4 lựa chọn/);
  assert.match(result.errors[3], /^Câu 5: lựa chọn B/);
});

test("parseQuizImport: mã kỹ năng lạ chỉ cảnh báo", () => {
  const result = parse([item({ skillCode: "unknown" })]);
  assert.equal(result.questions[0].skillCode, "");
  assert.equal(result.warnings.length, 1);
});

test("parseQuizImport: thiếu hoặc sai mức CEFR bị loại câu", () => {
  const missing = parse([item({ cefrLevel: undefined })]);
  assert.equal(missing.questions.length, 0);
  assert.match(missing.errors[0], /thiếu mức CEFR/);

  const invalid = parse([item({ cefrLevel: "Z9" })]);
  assert.equal(invalid.questions.length, 0);
  assert.match(invalid.errors[0], /mức CEFR không hợp lệ/);
});

test("parseQuizImport: JSON hỏng, rỗng hoặc không có câu hỏi", () => {
  assert.match(parseQuizImport("{ sai", SKILLS).errors[0], /JSON không hợp lệ/);
  assert.match(parseQuizImport("  ", SKILLS).errors[0], /Chưa có nội dung/);
  assert.match(parse({ title: "T" }).errors[0], /Không tìm thấy danh sách/);
});

test("mergeImported: thêm vào cuối bỏ ô trống, thay thế bỏ câu cũ", () => {
  const blank = { questionText: "", options: ["", "", "", ""] };
  const old = { questionText: "cũ", options: ["a", "b", "c", "d"] };
  const next = { questionText: "mới", options: ["a", "b", "c", "d"] };
  assert.deepEqual(mergeImported([blank, old], [next], "append"), [old, next]);
  assert.deepEqual(mergeImported([old], [next], "replace"), [next]);
});

test("buildQuizPrompt: chứa tham số, mã kỹ năng; ví dụ trong prompt nhập lại được", () => {
  const prompt = buildQuizPrompt({ topic: "Passive voice", count: 15, level: "B1", skills: SKILLS });
  assert.match(prompt, /15 câu/);
  assert.match(prompt, /Passive voice/);
  assert.match(prompt, /B1/);
  assert.match(prompt, /past_simple — Thì quá khứ đơn/);
  const sample = parseQuizImport(prompt.slice(prompt.indexOf("{\n")), SKILLS);
  assert.deepEqual(sample.errors, []);
  assert.equal(sample.questions.length, IMPORT_SAMPLE.questions.length);
});
