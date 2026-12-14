import assert from "node:assert/strict";
import test from "node:test";
import { CHAT_POLICY_REMIND_DAYS, CHAT_POLICY_VERSION, isAckExpired, isChatPolicyDue, saveChatPolicyAck } from "./chatPolicy.js";

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 10, 30);

test("chưa từng đồng ý hoặc dữ liệu hỏng thì phải hiện thông báo", () => {
  assert.equal(isAckExpired(null, NOW), true);
  assert.equal(isAckExpired({ version: CHAT_POLICY_VERSION }, NOW), true);
});

test("đã đồng ý thì ẩn cho đến hết thời hạn nhắc lại", () => {
  const ack = { version: CHAT_POLICY_VERSION, at: NOW };
  assert.equal(isAckExpired(ack, NOW + (CHAT_POLICY_REMIND_DAYS - 1) * DAY), false);
  assert.equal(isAckExpired(ack, NOW + CHAT_POLICY_REMIND_DAYS * DAY), true);
});

test("đổi phiên bản chính sách thì hiện lại", () => {
  assert.equal(isAckExpired({ version: CHAT_POLICY_VERSION - 1, at: NOW }, NOW), true);
});

test("lưu riêng theo từng tài khoản", () => {
  const store = new Map();
  globalThis.localStorage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  };
  saveChatPolicyAck(1, NOW);
  assert.equal(isChatPolicyDue(1, NOW), false);
  assert.equal(isChatPolicyDue(2, NOW), true);
  delete globalThis.localStorage;
});

test("trình duyệt chặn lưu trữ thì vẫn hiện thông báo và không văng lỗi", () => {
  assert.doesNotThrow(() => saveChatPolicyAck(1, NOW));
  assert.equal(isChatPolicyDue(1, NOW), true);
});
