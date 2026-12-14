import test from "node:test";
import assert from "node:assert/strict";
import { classOptions, filterByClass, progressStats, quizScore, weeklyScores } from "./parentProgressModel.js";

const quiz = (classId, correct, completedAt) => ({
  classId, className: `L${classId}`, correctCount: correct, totalQuestions: 10, completedAt,
});
const child = {
  sessions: [{ classId: 1, className: "L1" }, { classId: 2, className: "L2" }],
  quizzes: [quiz(1, 8, "2026-12-01T10:00:00Z"), quiz(1, 6, "2026-12-02T10:00:00Z"), quiz(2, null, null)],
};

test("quizScore bỏ qua bài chưa nộp", () => {
  assert.equal(quizScore(child.quizzes[0]), 8);
  assert.equal(quizScore(child.quizzes[2]), null);
});

test("progressStats tính tỷ lệ và điểm trung bình", () => {
  assert.deepEqual(progressStats(child), { sessionCount: 2, pendingCount: 1, completionRate: 67, averageScore: 7 });
  assert.equal(progressStats({ sessions: [], quizzes: [] }).averageScore, null);
});

test("lọc theo lớp và gộp điểm theo tuần", () => {
  assert.equal(classOptions(child).length, 2);
  assert.equal(filterByClass(child, "2").quizzes.length, 1);
  assert.deepEqual(weeklyScores(child.quizzes).map((w) => w.score), [7]);
});
