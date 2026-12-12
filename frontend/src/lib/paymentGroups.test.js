import test from "node:test";
import assert from "node:assert/strict";
import { groupByClass } from "./paymentGroups.js";

const pay = (id, amount, status, classId = 1) => ({ id, classId, amount, status });
const tx = (id, paymentId, receivedAmount, status = "PAID") => ({ id, paymentId, receivedAmount, status });

test("chuyển thiếu rồi chuyển bù thì đủ", () => {
  const [g] = groupByClass([pay(1, 100, "PAID")], [tx(1, 1, 60, "ANOMALY"), tx(2, 1, 40)]);
  assert.deepEqual(g.payments[0].transfers.map((t) => t.alert), [true, false]);
  assert.equal(g.missing, 0);
  assert.equal(g.transferCount, 2);
});

test("khoản dư không bù cho khoản còn thiếu của cùng lớp", () => {
  const [g] = groupByClass([pay(1, 100, "PAID"), pay(2, 50, "UNPAID")], [tx(1, 1, 100), tx(2, 1, 100)]);
  assert.equal(g.excess, 100);
  assert.equal(g.missing, 50);
});

test("đã thu không có giao dịch thì coi là đủ, khoản huỷ chưa nhận tiền bị bỏ", () => {
  const groups = groupByClass([pay(1, 100, "PAID"), pay(2, 100, "CANCELLED", 2)], []);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].missing, 0);
});
