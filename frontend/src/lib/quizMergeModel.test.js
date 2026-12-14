import assert from "node:assert/strict";
import test from "node:test";
import {
  applyDrafts,
  applyProposals,
  buildPendingQuestions,
  buildProposals,
  draftToFormQuestion,
  eligiblePositions,
  isBlankDraft,
  resolveDeleteTargets,
  resolveDraftTarget,
  resolveInsertPosition,
} from "./quizMergeModel.js";

/** Câu form mẫu. Câu rỗng thật sự (chưa nhập gì) có options toàn rỗng. */
function q(text, opts = ["a", "b", "c", "d"], extra = {}) {
  const options = text === "" && opts === undefined ? ["", "", "", ""] : [...opts];
  return {
    questionText: text,
    options,
    correctAnswer: "A",
    explanation: "",
    cefrLevel: "",
    classSkillId: null,
    ...extra,
  };
}

/** Câu hoàn toàn trống (chưa gõ gì). */
function blank() {
  return {
    questionText: "",
    options: ["", "", "", ""],
    correctAnswer: "A",
    explanation: "",
    cefrLevel: "",
    classSkillId: null,
  };
}

/** Câu AI mẫu (shape AiDraftQuestionResponse). */
function d(text, extra = {}) {
  return {
    questionText: text,
    optionA: "w",
    optionB: "x",
    optionC: "y",
    optionD: "z",
    correctAnswer: "B",
    explanation: "giải thích",
    cefrLevel: "B1",
    classSkillId: 12,
    index: null,
    ...extra,
  };
}

// ── draftToFormQuestion ─────────────────────────────────────────────────────

test("draftToFormQuestion: map đủ 4 lựa chọn và metadata", () => {
  const r = draftToFormQuestion(d("She ___ to school.", { correctAnswer: "C" }));
  assert.equal(r.questionText, "She ___ to school.");
  assert.deepEqual(r.options, ["w", "x", "y", "z"]);
  assert.equal(r.correctAnswer, "C");
  assert.equal(r.cefrLevel, "B1");
  assert.equal(r.classSkillId, 12);
});

test("draftToFormQuestion: thiếu trường → dùng giá trị mặc định an toàn", () => {
  const r = draftToFormQuestion({ questionText: "X" });
  assert.deepEqual(r.options, ["", "", "", ""]);
  assert.equal(r.correctAnswer, "A");
  assert.equal(r.explanation, "");
});

// ── isBlankDraft ────────────────────────────────────────────────────────────

test("isBlankDraft: câu rỗng hoặc thiếu nội dung → true", () => {
  assert.equal(isBlankDraft(null), true);
  assert.equal(isBlankDraft({}), true);
  assert.equal(isBlankDraft({ questionText: "   " }), true);
});

test("isBlankDraft: câu có nội dung → false", () => {
  assert.equal(isBlankDraft({ questionText: "Hello" }), false);
});

// ── eligiblePositions ───────────────────────────────────────────────────────

test("eligiblePositions: chỉ trả về index của câu KHÔNG rỗng", () => {
  assert.deepEqual(eligiblePositions([q(""), q("A"), q(""), q("B")]), [1, 3]);
});

test("eligiblePositions: mảng rỗng → mảng rỗng", () => {
  assert.deepEqual(eligiblePositions([]), []);
  assert.deepEqual(eligiblePositions(null), []);
});

// ── resolveDraftTarget ──────────────────────────────────────────────────────

test("resolveDraftTarget: index hợp lệ → replace in-place", () => {
  const r = resolveDraftTarget({ index: 3 }, 5);
  assert.equal(r.mode, "replace");
  assert.equal(r.index, 2); // 0-based
  assert.equal(r.warning, null);
});

test("resolveDraftTarget: index null → append, không cảnh báo", () => {
  const r = resolveDraftTarget({ index: null }, 5);
  assert.equal(r.mode, "append");
  assert.equal(r.index, null);
  assert.equal(r.warning, null);
});

test("resolveDraftTarget: index vượt số câu → invalid + cảnh báo rõ số câu hiện có", () => {
  const r = resolveDraftTarget({ index: 9 }, 5);
  assert.equal(r.mode, "invalid");
  assert.match(r.warning, /chỉ có 5 câu/);
});

test("resolveDraftTarget: index <= 0 → invalid + cảnh báo", () => {
  const r = resolveDraftTarget({ index: 0 }, 5);
  assert.equal(r.mode, "invalid");
  assert.match(r.warning, /chỉ có 5 câu/);
});

test("resolveDraftTarget: index không phải số nguyên → invalid + cảnh báo", () => {
  const r = resolveDraftTarget({ index: "abc" }, 5);
  assert.equal(r.mode, "invalid");
  assert.match(r.warning, /không hợp lệ/);
});

// ── resolveInsertPosition ───────────────────────────────────────────────────

test("resolveInsertPosition: insertAfter null → không yêu cầu vị trí", () => {
  const r = resolveInsertPosition({ insertAfter: null }, [0, 1]);
  assert.deepEqual(r, { pos: null, warning: null });
});

test("resolveInsertPosition: insertAfter 1 → chèn ngay sau câu 1", () => {
  const r = resolveInsertPosition({ insertAfter: 1 }, [0, 1, 2]);
  assert.equal(r.pos, 1);
  assert.equal(r.warning, null);
});

test("resolveInsertPosition: insertAfter 0 → chèn lên đầu", () => {
  const r = resolveInsertPosition({ insertAfter: 0 }, [0, 1, 2]);
  assert.equal(r.pos, 0);
});

test("resolveInsertPosition: insertAfter vượt số câu → cảnh báo, không có vị trí", () => {
  const r = resolveInsertPosition({ insertAfter: 5 }, [0, 1]);
  assert.equal(r.pos, null);
  assert.match(r.warning, /không hợp lệ/);
});

// ── resolveDeleteTargets ─────────────────────────────────────────────────────

test("resolveDeleteTargets: số thứ tự hợp lệ → map đúng vị trí 0-based", () => {
  const r = resolveDeleteTargets([2], [0, 2, 4]);
  assert.deepEqual(r.positions, [2]);
  assert.deepEqual(r.warnings, []);
});

test("resolveDeleteTargets: nhiều số thứ tự, loại trùng", () => {
  const r = resolveDeleteTargets([1, 1, 3], [0, 2, 4]);
  assert.deepEqual(r.positions, [0, 4]);
});

test("resolveDeleteTargets: số thứ tự vượt phạm vi → bỏ qua kèm cảnh báo, không suy diễn câu khác", () => {
  const r = resolveDeleteTargets([8], [0, 2, 4]);
  assert.deepEqual(r.positions, []);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /chỉ có 3 câu/);
});

// ── applyDrafts ─────────────────────────────────────────────────────────────

test("applyDrafts: insertAfter 1 → chèn giữa câu 1 và 2 (không phải cuối bài)", () => {
  const r = applyDrafts([q("Q1"), q("Q2"), q("Q3")], [d("Chèn giữa", { insertAfter: 1 })]);
  assert.equal(r.questions.length, 4);
  assert.equal(r.questions[0].questionText, "Q1");
  assert.equal(r.questions[1].questionText, "Chèn giữa");
  assert.equal(r.questions[2].questionText, "Q2");
  assert.equal(r.questions[3].questionText, "Q3");
  assert.equal(r.appended, 1);
});

test("applyDrafts: nhiều câu cùng insertAfter → giữ đúng thứ tự xuất hiện", () => {
  const r = applyDrafts([q("Q1"), q("Q2")], [
    d("Chèn A", { insertAfter: 1 }),
    d("Chèn B", { insertAfter: 1 }),
  ]);
  assert.deepEqual(
    r.questions.map((it) => it.questionText),
    ["Q1", "Chèn A", "Chèn B", "Q2"]
  );
});



test("applyDrafts: câu mới (index null) → thêm vào cuối", () => {
  const r = applyDrafts([q("Q1"), q("Q2")], [d("Mới")]);
  assert.equal(r.questions.length, 3);
  assert.equal(r.questions[2].questionText, "Mới");
  assert.equal(r.appended, 1);
  assert.equal(r.replaced, 0);
});

test("applyDrafts: index hợp lệ → thay in-place, KHÔNG đổi thứ tự hay độ dài", () => {
  const r = applyDrafts([q("Q1"), q("Q2"), q("Q3")], [d("Sửa Q2", { index: 2 })]);
  assert.equal(r.questions.length, 3);
  assert.equal(r.questions[0].questionText, "Q1");
  assert.equal(r.questions[1].questionText, "Sửa Q2");
  assert.equal(r.questions[2].questionText, "Q3");
  assert.equal(r.replaced, 1);
  assert.equal(r.appended, 0);
  assert.deepEqual(r.warnings, []);
});

test("applyDrafts: index lệch (câu không tồn tại) → bỏ qua hẳn, KHÔNG tạo câu mới", () => {
  const r = applyDrafts([q("Q1")], [d("Lệch", { index: 7 })]);
  assert.equal(r.questions.length, 1);
  assert.equal(r.appended, 0);
  assert.equal(r.skipped, 1);
  assert.equal(r.warnings.length, 1);
  assert.match(r.warnings[0], /chỉ có 1 câu/);
});

test("applyDrafts: hai câu cùng index → câu SAU thắng, câu trước bị bỏ qua + cảnh báo", () => {
  const r = applyDrafts([q("Q1"), q("Q2")], [
    d("Trước", { index: 1 }),
    d("Sau", { index: 1 }),
  ]);
  assert.equal(r.questions.length, 2);
  assert.equal(r.questions[0].questionText, "Sau");
  assert.equal(r.replaced, 1);
  assert.match(r.warnings[0], /cùng thay vị trí/);
});

test("applyDrafts: index đánh theo câu KHÔNG rỗng (khớp cách LLM đếm)", () => {
  // Form có 1 ô trống ở đầu → AI nhìn thấy 2 câu: "Q1" là câu 1, "Q2" là câu 2.
  const r = applyDrafts([blank(), q("Q1"), q("Q2")], [d("Sửa câu 2", { index: 2 })]);
  assert.equal(r.questions.length, 3);
  assert.equal(r.questions[0].questionText, "");
  assert.equal(r.questions[1].questionText, "Q1");
  assert.equal(r.questions[2].questionText, "Sửa câu 2");
  assert.equal(r.replaced, 1);
  assert.deepEqual(r.warnings, []);
});

test("applyDrafts: index vượt số câu AI nhìn thấy → bỏ qua, KHÔNG đụng câu nào", () => {
  // AI nhìn thấy 2 câu (form: 1 ô trống + 2 câu) → index 3 là lệch.
  const r = applyDrafts([blank(), q("Q1"), q("Q2")], [d("Lệch", { index: 3 })]);
  assert.equal(r.questions.length, 3);
  assert.equal(r.questions[0].questionText, ""); // ô trống KHÔNG bị lấp bởi câu lệch
  assert.equal(r.appended, 0);
  assert.equal(r.skipped, 1);
  assert.match(r.warnings[0], /chỉ có 2 câu/);
});

test("applyDrafts: ô trống KHÔNG ở cuối bài → câu mới nối vào CUỐI, không lấp giữa/đầu", () => {
  // Ô trống nằm GIỮA/ĐẦU bài (không phải ô trống cuối bài) — vị trí câu mới
  // phải luôn nhất quán là cuối bài, không "nhảy" vào ô trống này (trước đây
  // từng lấp vào ô trống ở đầu, khiến vị trí câu mới không dự đoán được).
  const r = applyDrafts([blank(), q("Q1")], [d("Mới")]);
  assert.equal(r.questions.length, 3);
  assert.equal(r.questions[0].questionText, "");
  assert.equal(r.questions[1].questionText, "Q1");
  assert.equal(r.questions[2].questionText, "Mới");
  assert.equal(r.appended, 1);
});

test("applyDrafts: ô trống Ở CUỐI bài (mặc định khi mới mở form) → câu mới lấp vào đó", () => {
  const r = applyDrafts([q("Q1"), blank()], [d("Mới")]);
  assert.equal(r.questions.length, 2);
  assert.equal(r.questions[0].questionText, "Q1");
  assert.equal(r.questions[1].questionText, "Mới");
  assert.equal(r.appended, 1);
});

test("applyDrafts: câu mới không lấp ô rỗng đã nhập dở (có lựa chọn)", () => {
  const r = applyDrafts([{ ...q(""), options: ["", "x", "", ""] }, q("Q1")], [d("Mới")]);
  assert.equal(r.questions.length, 3);
  assert.equal(r.questions[0].options[1], "x"); // câu đang soạn dở không bị đè
  assert.equal(r.questions[2].questionText, "Mới");
});

test("applyDrafts: câu rỗng bị bỏ qua, không vào bài", () => {
  const r = applyDrafts([q("Q1")], [d(""), { questionText: "  " }]);
  assert.equal(r.questions.length, 1);
  assert.equal(r.skipped, 2);
  assert.equal(r.appended, 0);
});

test("applyDrafts: mix thay + thêm trong cùng lượt", () => {
  const r = applyDrafts([q("Q1"), q("Q2")], [
    d("Thay Q1", { index: 1 }),
    d("Thêm mới", { index: null }),
  ]);
  assert.equal(r.questions.length, 3);
  assert.equal(r.questions[0].questionText, "Thay Q1");
  assert.equal(r.questions[1].questionText, "Q2");
  assert.equal(r.questions[2].questionText, "Thêm mới");
  assert.equal(r.replaced, 1);
  assert.equal(r.appended, 1);
});

test("applyDrafts: không mutate mảng câu hỏi gốc", () => {
  const original = [q("Q1")];
  const r = applyDrafts(original, [d("Mới")]);
  assert.equal(original.length, 1);
  assert.equal(original[0].questionText, "Q1");
  assert.equal(r.questions.length, 2);
});

test("applyDrafts: mảng options của câu gốc không bị chia sẻ tham chiếu", () => {
  const original = [q("Q1")];
  const r = applyDrafts(original, []);
  r.questions[0].options[0] = "đã sửa";
  assert.equal(original[0].options[0], "a");
});

test("applyDrafts: drafts rỗng → không đổi gì", () => {
  const r = applyDrafts([q("Q1")], []);
  assert.equal(r.questions.length, 1);
  assert.equal(r.replaced, 0);
  assert.equal(r.appended, 0);
});

test("applyDrafts: touched trả về index 0-based của câu vừa bị thay", () => {
  const r = applyDrafts([q("Q1"), q("Q2")], [d("X", { index: 2 })]);
  assert.deepEqual(r.touched, [1]);
});

// ── preview proposals ────────────────────────────────────────────────────────

test("buildProposals: tạo preview thay câu nhưng không mutate form", () => {
  const original = [q("Q1"), q("Q2")];
  const result = buildProposals(original, [d("Sửa Q2", { index: 2 })]);
  assert.equal(result.proposals.length, 1);
  assert.equal(result.proposals[0].targetIndex, 1);
  assert.equal(result.proposals[0].status, "PENDING");
  assert.equal(original[1].questionText, "Q2");
});

test("buildProposals: index vượt số câu → không tạo proposal giả, chỉ cảnh báo", () => {
  const result = buildProposals([q("Q1"), q("Q2")], [d("Lệch", { index: 5 })]);
  assert.equal(result.proposals.length, 0);
  assert.equal(result.warnings.length, 1);
  assert.match(result.warnings[0], /chỉ có 2 câu/);
});

test("buildProposals: index null tạo preview câu mới", () => {
  const result = buildProposals([q("Q1")], [d("Câu mới")]);
  assert.equal(result.proposals[0].targetIndex, null);
  assert.equal(result.proposals[0].original, null);
});

test("buildProposals: insertAfter tạo preview với insertAt đúng vị trí", () => {
  const result = buildProposals([q("Q1"), q("Q2")], [d("Chèn giữa", { insertAfter: 1 })]);
  assert.equal(result.proposals[0].targetIndex, null);
  assert.equal(result.proposals[0].insertAt, 1);
});

test("applyProposals: insertAt → chèn đúng vị trí, không nối cuối bài", () => {
  const result = applyProposals([q("Q1"), q("Q2")], [
    { targetIndex: null, insertAt: 1, draft: draftToFormQuestion(d("Chèn giữa")), status: "ACCEPTED" },
  ]);
  assert.deepEqual(
    result.questions.map((it) => it.questionText),
    ["Q1", "Chèn giữa", "Q2"]
  );
  assert.equal(result.appended, 1);
});

test("buildProposals: deleteIndexes tạo proposal kind=delete, không tạo câu mới", () => {
  const original = [q("Q1"), q("Q2"), q("Q3")];
  const result = buildProposals(original, [], [2]);
  assert.equal(result.proposals.length, 1);
  assert.equal(result.proposals[0].kind, "delete");
  assert.equal(result.proposals[0].targetIndex, 1);
  assert.equal(result.proposals[0].draft, null);
  assert.equal(original.length, 3); // không mutate form gốc
});

test("buildProposals: deleteIndexes vượt phạm vi → không tạo proposal, chỉ cảnh báo", () => {
  const result = buildProposals([q("Q1")], [], [5]);
  assert.equal(result.proposals.length, 0);
  assert.match(result.warnings[0], /chỉ có 1 câu/);
});

test("applyProposals: kind=delete ACCEPTED → xóa đúng câu khỏi bài", () => {
  const result = applyProposals([q("Q1"), q("Q2"), q("Q3")], [
    { kind: "delete", targetIndex: 1, draft: null, status: "ACCEPTED" },
  ]);
  assert.deepEqual(
    result.questions.map((it) => it.questionText),
    ["Q1", "Q3"]
  );
  assert.equal(result.deleted, 1);
});

test("applyProposals: kind=delete PENDING → KHÔNG xóa gì", () => {
  const result = applyProposals([q("Q1"), q("Q2")], [
    { kind: "delete", targetIndex: 0, draft: null, status: "PENDING" },
  ]);
  assert.equal(result.questions.length, 2);
  assert.equal(result.deleted, 0);
});

test("applyProposals: xóa + thay trong cùng lượt → vị trí thay được dịch lại đúng", () => {
  // Xóa câu ở vị trí 0 (Q1), đồng thời thay câu ở vị trí 2 (Q3, gốc) →
  // sau khi xóa, Q3 trượt về vị trí 1, phải thay đúng Q3 chứ không phải Q2.
  const result = applyProposals([q("Q1"), q("Q2"), q("Q3")], [
    { kind: "delete", targetIndex: 0, draft: null, status: "ACCEPTED" },
    { kind: "replace", targetIndex: 2, draft: draftToFormQuestion(d("Q3 đã sửa")), status: "ACCEPTED" },
  ]);
  assert.deepEqual(
    result.questions.map((it) => it.questionText),
    ["Q2", "Q3 đã sửa"]
  );
});

test("applyProposals: chỉ áp dụng proposal ACCEPTED", () => {
  const result = applyProposals([q("Q1")], [
    { targetIndex: 0, draft: draftToFormQuestion(d("Sửa")), status: "PENDING" },
    { targetIndex: null, draft: draftToFormQuestion(d("Thêm")), status: "ACCEPTED" },
  ]);
  assert.equal(result.questions.length, 2);
  assert.equal(result.questions[0].questionText, "Q1");
  assert.equal(result.questions[1].questionText, "Thêm");
  assert.equal(result.appended, 1);
});

// ── buildPendingQuestions ──────────────────────────────────────────────────

test("buildPendingQuestions: loại câu không có nội dung", () => {
  const r = buildPendingQuestions([
    q("Câu 1"),
    { ...q(""), options: ["", "", "", ""] },
    q("Câu 3"),
  ]);
  assert.equal(r.length, 2);
  assert.equal(r[0].questionText, "Câu 1");
  assert.equal(r[1].questionText, "Câu 3");
});

test("buildPendingQuestions: giữ nguyên thứ tự (quan trọng cho đánh số 1..N của LLM)", () => {
  const r = buildPendingQuestions([q("A"), q("B"), q("C")]);
  assert.deepEqual(
    r.map((it) => it.questionText),
    ["A", "B", "C"]
  );
});

test("buildPendingQuestions: map đúng shape PendingQuestion của backend", () => {
  const r = buildPendingQuestions([
    q("Hỏi?", ["A1", "B2", "C3", "D4"], {
      correctAnswer: "B",
      explanation: "  vì sao  ",
      cefrLevel: "B1",
      classSkillId: 12,
    }),
  ]);
  assert.deepEqual(r[0], {
    questionText: "Hỏi?",
    optionA: "A1",
    optionB: "B2",
    optionC: "C3",
    optionD: "D4",
    correctAnswer: "B",
    explanation: "vì sao",
    cefrLevel: "B1",
    classSkillId: 12,
  });
});

test("buildPendingQuestions: trường rỗng → null (backend có @Pattern/@Size)", () => {
  const r = buildPendingQuestions([q("Hỏi?", ["A1", "B2", "C3", "D4"])]);
  assert.equal(r[0].explanation, null);
  assert.equal(r[0].cefrLevel, null);
  assert.equal(r[0].classSkillId, null);
});

test("buildPendingQuestions: input rỗng → mảng rỗng", () => {
  assert.deepEqual(buildPendingQuestions([]), []);
  assert.deepEqual(buildPendingQuestions(null), []);
});
