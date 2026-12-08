import assert from "node:assert/strict";
import test from "node:test";
import { buildWeeks, matchesTuitionFilter, shortMoney } from "./tuitionModel.js";

test("shortMoney rút gọn số tiền", () => {
  assert.equal(shortMoney(200000), "200k");
  assert.equal(shortMoney(1500000), "1,5tr");
});

test("buildWeeks dùng lịch cố định khi khớp số buổi mỗi tuần", () => {
  const slots = [
    { dayOfWeek: 2, startTime: "19:00:00", endTime: "20:00:00" },
    { dayOfWeek: 5, startTime: "19:00:00", endTime: "20:00:00" },
  ];
  const weeks = buildWeeks(slots, 2);
  assert.equal(weeks.length, 4);
  assert.deepEqual(weeks[0].lessons, ["T3 · 19:00", "T6 · 19:00"]);
});

test("buildWeeks ghi Buổi n khi thiếu lịch", () => {
  assert.deepEqual(buildWeeks([], 2)[3].lessons, ["Buổi 1", "Buổi 2"]);
});

test("matchesTuitionFilter", () => {
  assert.equal(matchesTuitionFilter({ status: "UNPAID" }, "due"), true);
  assert.equal(matchesTuitionFilter({ status: "PAID" }, "due"), false);
  assert.equal(matchesTuitionFilter({ status: "PAID" }, "paid"), true);
});
