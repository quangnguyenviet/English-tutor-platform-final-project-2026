import test from "node:test";
import assert from "node:assert/strict";
import { initialFee } from "./feeDefaults.js";

const rates = { SHORT_TERM: 25, REGULAR: 35 };

test("đơn chưa chỉnh phí thì lấy theo loại lớp", () => {
  assert.equal(initialFee(40, rates, "SHORT_TERM"), 25);
  assert.equal(initialFee(null, rates, null), 35);
});

test("phí nhân viên hỗ trợ đã chỉnh riêng được giữ", () => {
  assert.equal(initialFee(30, rates, "REGULAR"), 30);
});
