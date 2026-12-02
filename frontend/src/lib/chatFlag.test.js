import assert from "node:assert/strict";
import test from "node:test";
import { blockedTextOf, flagLevel, isParticipantViolation } from "./chatFlag.js";

test("không vi phạm thì không có cờ", () => {
  assert.equal(flagLevel(0), null);
  assert.equal(flagLevel(undefined), null);
});

test("mức cảnh báo tăng theo số lần vi phạm", () => {
  assert.equal(flagLevel(1).key, "notice");
  assert.equal(flagLevel(2).key, "notice");
  assert.equal(flagLevel(3).key, "warning");
  assert.equal(flagLevel(4).key, "warning");
  assert.equal(flagLevel(5).key, "critical");
});

test("tin riêng bị ẩn nội dung thì ghi rõ lý do", () => {
  assert.equal(blockedTextOf({ blockedText: "abc", detail: '{"audience":1}' }), "abc");
  assert.match(blockedTextOf({ blockedText: null, detail: '{"audience":2}' }), /Tin riêng/);
  assert.equal(blockedTextOf({ blockedText: null, detail: '{"audience":0}' }), "Không lưu nội dung");
});

test("tin bị chặn của nhân viên không tính", () => {
  assert.equal(isParticipantViolation({ detail: '{"senderRole":"STAFF"}' }), false);
  assert.equal(isParticipantViolation({ detail: '{"senderRole":"PARENT"}' }), true);
  assert.equal(isParticipantViolation({ detail: null }), true);
});
