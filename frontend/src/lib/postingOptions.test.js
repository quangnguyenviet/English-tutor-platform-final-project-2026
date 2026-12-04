import test from "node:test";
import assert from "node:assert/strict";
import { availableTimeText, parseAvailableTime } from "./postingOptions.js";

test("đọc lại đúng buổi và ngày đã chọn", () => {
  const text = availableTimeText(["Thứ 2", "Chủ nhật"], "Tối");
  assert.deepEqual(parseAvailableTime(text), { days: ["Thứ 2", "Chủ nhật"], shift: "Tối" });
});

test("chuỗi trống thì không chọn gì", () => {
  assert.deepEqual(parseAvailableTime(""), { days: [], shift: "" });
});
