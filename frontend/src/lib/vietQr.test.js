import test from "node:test";
import assert from "node:assert/strict";
import { parseVietQr } from "./vietQr.js";

const field = (id, value) => `${id}${String(value.length).padStart(2, "0")}${value}`;
const qr = (bin) =>
  field("00", "01") +
  field("38", field("00", "A000000727") + field("01", field("00", bin) + field("01", "VQRQ0001234")) + field("02", "QRIBFTTA")) +
  field("54", "1600000") +
  field("62", field("08", "CS12 Hoc phi 34")) +
  "6304ABCD";

test("đọc được ngân hàng, số tài khoản, nội dung", () => {
  assert.deepEqual(parseVietQr(qr("970422")), {
    bin: "970422",
    bankName: "MB Bank",
    bankFullName: "Ngân hàng TMCP Quân đội",
    accountNumber: "VQRQ0001234",
    content: "CS12 Hoc phi 34",
  });
});

test("BIN lạ vẫn hiện mã để tra cứu", () => {
  assert.equal(parseVietQr(qr("999999")).bankName, "Ngân hàng mã BIN 999999");
});

test("chuỗi rỗng hoặc sai định dạng trả về null", () => {
  assert.equal(parseVietQr(""), null);
  assert.equal(parseVietQr("khong-phai-qr"), null);
});
