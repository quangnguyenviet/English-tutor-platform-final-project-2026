import assert from "node:assert/strict";
import test from "node:test";
import {
  SESSION_STATUS_META,
  addDays,
  dashboardArea,
  buildWeekDays,
  countQuizzesByWorkState,
  eloChangeTone,
  formatEloChange,
  isStudentSessionLearned,
  studentSessionState,
  materialAction,
  normalizeQuestion,
  quizProgressPercent,
  quizWorkState,
  sessionLogState,
  sortSessionsDesc,
  validateNewPassword,
  weekRangeLabel,
  weekStartOf,
} from "./studentModel.js";

test("validateNewPassword: các trường hợp lỗi và hợp lệ", () => {
  assert.match(validateNewPassword({ oldPassword: "", newPassword: "Abcdef12", confirm: "Abcdef12" }), /hiện tại/);
  assert.match(validateNewPassword({ oldPassword: "x", newPassword: "Ab1", confirm: "Ab1" }), /8 ký tự/);
  assert.match(validateNewPassword({ oldPassword: "x", newPassword: "abcdefgh1", confirm: "abcdefgh1" }), /chữ hoa/);
  assert.match(validateNewPassword({ oldPassword: "Abcdef12", newPassword: "Abcdef12", confirm: "Abcdef12" }), /trùng/);
  assert.match(validateNewPassword({ oldPassword: "x", newPassword: "Abcdef12", confirm: "Abcdef13" }), /không khớp/);
  assert.equal(validateNewPassword({ oldPassword: "x", newPassword: "Abcdef12", confirm: "Abcdef12" }), "");
});

test("weekStartOf: luôn về thứ 2, Chủ nhật thuộc tuần trước", () => {
  assert.equal(weekStartOf("2026-10-28"), "2026-10-26"); // thứ 4
  assert.equal(weekStartOf("2026-10-26"), "2026-10-26"); // thứ 2
  assert.equal(weekStartOf("2026-11-01"), "2026-10-26"); // chủ nhật
  assert.equal(addDays("2026-10-26", 7), "2026-11-02");
});

test("buildWeekDays: đủ 7 cột và xếp buổi theo giờ", () => {
  const days = buildWeekDays("2026-10-26", [
    { date: "2026-10-28", startTime: "19:00", id: 2 },
    { date: "2026-10-28", startTime: "08:00", id: 1 },
  ]);
  assert.equal(days.length, 7);
  assert.equal(days[0].label, "Thứ 2");
  assert.equal(days[6].date, "2026-11-01");
  assert.deepEqual(days[2].sessions.map((s) => s.id), [1, 2]);
  assert.equal(days[3].sessions.length, 0);
  assert.equal(weekRangeLabel("2026-10-26"), "26/10 – 01/11/2026");
});

test("sessionLogState: Chưa có / Gia sư chưa gửi nhật ký / đã có", () => {
  assert.equal(sessionLogState({ status: "SCHEDULED" }).label, "Chưa có");
  assert.equal(sessionLogState({ status: "ABSENT" }).label, "Chưa có");
  assert.equal(sessionLogState({ status: "COMPLETED" }).label, "Gia sư chưa gửi nhật ký");
  assert.equal(sessionLogState({ status: "COMPLETED", logKnowledge: "Thì hiện tại đơn" }).kind, "ready");
});

test("trạng thái buổi học: chỉ có nhật ký mới là đã học xong", () => {
  const now = new Date(2026, 10, 8, 10, 0);
  const label = (session) => studentSessionState(session, now).label;
  assert.equal(label({ date: "2026-11-09", hasLog: true }), "Đã học xong");
  assert.equal(label({ date: "2026-11-07", endTime: "20:30" }), "Chờ gia sư ghi nhận");
  assert.equal(label({ date: "2026-11-08", startTime: "09:00", endTime: "11:00" }), "Đang diễn ra");
  assert.equal(label({ date: "2026-11-08", startTime: "19:00", endTime: "20:30" }), "Chưa học");
  assert.equal(label({ date: "2026-11-07", status: "CANCELLED" }), "Đã hủy");
  assert.equal(isStudentSessionLearned({ date: "2026-11-07", endTime: "20:30" }), false);
});

test("sortSessionsDesc: mới nhất trước", () => {
  const sorted = sortSessionsDesc([
    { id: 1, sessionDate: "2026-10-20", startTime: "19:00" },
    { id: 2, sessionDate: "2026-10-27", startTime: "08:00" },
    { id: 3, sessionDate: "2026-10-27", startTime: "19:00" },
  ]);
  assert.deepEqual(sorted.map((s) => s.id), [3, 2, 1]);
});

test("materialAction: xem được / chỉ tải / không còn khả dụng", () => {
  assert.equal(materialAction({}, { previewable: true }), "preview");
  assert.equal(materialAction({}, { previewable: false }), "download");
  assert.equal(materialAction({}, null), "download");
  assert.equal(materialAction({ removed: true }, null), "unavailable");
  assert.equal(materialAction({}, { unavailable: true }), "unavailable");
});

test("Elo và tiến độ quiz", () => {
  assert.equal(formatEloChange(12.4), "+12");
  assert.equal(formatEloChange(-7.6), "−8");
  assert.equal(formatEloChange(0), "0");
  assert.equal(eloChangeTone(5), "emerald");
  assert.equal(eloChangeTone(-5), "rose");
  assert.equal(quizProgressPercent(3, 10), 30);
  assert.equal(quizProgressPercent(0, 0), 0);
  assert.equal(quizProgressPercent(12, 10), 100);
});

test("quizWorkState: tách bài chưa làm, đang làm và đã làm", () => {
  // Tiến độ suy ra từ lượt làm mới nhất (latestAttemptStatus), không phụ thuộc quiz.status.
  assert.equal(quizWorkState({ status: "ASSIGNED" }), "NOT_STARTED");
  assert.equal(quizWorkState({ status: "ASSIGNED", latestAttemptStatus: "ACTIVE" }), "IN_PROGRESS");
  assert.equal(quizWorkState({ status: "ASSIGNED", latestAttemptStatus: "COMPLETED" }), "COMPLETED");
  assert.equal(quizWorkState(null), "NOT_STARTED");
  assert.deepEqual(
    countQuizzesByWorkState([
      { status: "ASSIGNED" },
      { status: "ASSIGNED", latestAttemptStatus: "ACTIVE" },
      { status: "ASSIGNED", latestAttemptStatus: "COMPLETED" },
      { status: "ASSIGNED", latestAttemptStatus: "COMPLETED" },
    ]),
    { NOT_STARTED: 1, IN_PROGRESS: 1, COMPLETED: 2 },
  );
});

test("normalizeQuestion: nhận cả options object và optionA..D", () => {
  const a = normalizeQuestion({ id: 1, content: "Q", options: { A: "x", B: "y", C: "z", D: "w" } });
  assert.deepEqual(a.options.map((o) => o.key), ["A", "B", "C", "D"]);
  const b = normalizeQuestion({ questionId: 2, questionText: "Q2", optionA: "1", optionB: "2" });
  assert.equal(b.id, 2);
  assert.equal(b.content, "Q2");
  assert.equal(b.options.length, 2);
  assert.equal(normalizeQuestion(null), null);
});

test("normalizeQuestion: thẻ ôn tập snapshot (review_cards) đọc cardId + nội dung đóng băng", () => {
  const card = normalizeQuestion({
    cardId: 9,
    questionText: "Which one is correct?",
    optionA: "a",
    optionB: "b",
    optionC: "c",
    optionD: "d",
    skillName: "Vocabulary",
    cefrLevel: "A2",
  });
  assert.equal(card.id, 9);
  assert.equal(card.cardId, 9);
  assert.equal(card.content, "Which one is correct?");
  assert.deepEqual(card.options.map((o) => o.key), ["A", "B", "C", "D"]);
  assert.equal(card.skillName, "Vocabulary");
  assert.equal(card.cefrLevel, "A2");
});

test("dashboardArea: lỗi một khu vực không ảnh hưởng khu khác", () => {
  const dashboard = {
    elo: { current: 1032 },
    pendingQuizzes: null,
    errors: { pendingQuizzes: "Không tải được bài cần làm" },
    nextSession: null,
  };
  assert.equal(dashboardArea(dashboard, "elo").value.current, 1032);
  assert.equal(dashboardArea(dashboard, "pendingQuizzes").error, "Không tải được bài cần làm");
  const next = dashboardArea(dashboard, "nextSession");
  assert.equal(next.error, "");
  assert.equal(next.empty, true);
  assert.equal(dashboardArea(null, "elo").empty, true);
});

test("SESSION_STATUS_META: đủ nhãn tiếng Việt cho các trạng thái buổi học backend và frontend", () => {
  const expected = [
    "SCHEDULED",
    "PLANNED",
    "IN_PROGRESS",
    "STARTED",
    "COMPLETED",
    "ABSENT",
    "STUDENT_ABSENT",
    "TUTOR_ABSENT",
    "RESCHEDULED",
    "ADJUSTED",
    "CANCELLED",
  ];

  for (const status of expected) {
    const meta = SESSION_STATUS_META[status];
    assert.ok(meta, `Thiếu trạng thái: ${status}`);
    assert.ok(meta.label && typeof meta.label === "string" && meta.label.length > 0);
    assert.ok(["blue", "amber", "emerald", "rose", "slate"].includes(meta.tone));
  }

  assert.equal(SESSION_STATUS_META.SCHEDULED.label, "Đã lên lịch");
  assert.equal(SESSION_STATUS_META.IN_PROGRESS.label, "Đang diễn ra");
  assert.equal(SESSION_STATUS_META.COMPLETED.label, "Đã hoàn thành");
  assert.equal(SESSION_STATUS_META.RESCHEDULED.label, "Đã dời lịch");
  assert.equal(SESSION_STATUS_META.ADJUSTED.label, "Đã điều chỉnh");
  assert.equal(SESSION_STATUS_META.CANCELLED.label, "Đã hủy");
});
