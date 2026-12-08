import assert from "node:assert/strict";
import test from "node:test";
import {
  PAYMENT_STATUS,
  PAYOS_PAYMENT_STATUS,
  PAYOS_PAYMENT_STATUS_META,
  PAYOS_PAYMENT_TABS,
  PAYMENT_ERROR_MESSAGES,
  TRANSACTION_STATUS,
  TRANSACTION_STATUS_META,
  canConfirmPayment,
  canEditFeeRate,
  canPay,
  canReplaceProof,
  canSubmitProof,
  countByStatus,
  formatVnd,
  isSameActor,
  parseMoneyInput,
  validateProofFile,
} from "./paymentModel.js";

test("formatVnd: định dạng 640.000 ₫", () => {
  assert.equal(formatVnd(640000).replace(/\s/g, " "), "640.000 ₫");
  assert.equal(formatVnd("1280000.00").replace(/\s/g, " "), "1.280.000 ₫");
});

test("formatVnd: rỗng hoặc không phải số -> —", () => {
  assert.equal(formatVnd(null), "—");
  assert.equal(formatVnd(""), "—");
  assert.equal(formatVnd("abc"), "—");
});

test("parseMoneyInput: bỏ dấu phân cách, từ chối ký tự lạ", () => {
  assert.equal(parseMoneyInput("640.000"), 640000);
  assert.equal(parseMoneyInput("640,000 ₫"), 640000);
  assert.equal(parseMoneyInput(""), null);
  assert.equal(parseMoneyInput("12a"), null);
  assert.equal(parseMoneyInput("-5"), null);
});

test("validateProofFile: sai loại và quá dung lượng", () => {
  assert.match(validateProofFile({ type: "image/gif", size: 10 }), /JPG, PNG hoặc tệp PDF/);
  assert.match(validateProofFile({ type: "image/png", size: 6 * 1024 * 1024 }), /5 MB/);
  assert.equal(validateProofFile({ type: "image/jpeg", size: 1024 }), null);
  assert.equal(validateProofFile({ type: "application/pdf", size: 5 * 1024 * 1024 }), null);
  assert.ok(validateProofFile(null));
});

test("canSubmitProof / canEditFeeRate theo trạng thái", () => {
  assert.equal(canSubmitProof({ status: PAYMENT_STATUS.NOT_SUBMITTED }), true);
  assert.equal(canSubmitProof({ status: PAYMENT_STATUS.RESUBMIT_REQUIRED }), true);
  assert.equal(canSubmitProof({ status: PAYMENT_STATUS.SUBMITTED }), false);
  assert.equal(canSubmitProof({ status: PAYMENT_STATUS.APPROVED }), false);
  assert.equal(canEditFeeRate({ status: PAYMENT_STATUS.NOT_SUBMITTED }), true);
  assert.equal(canEditFeeRate({ status: PAYMENT_STATUS.SUBMITTED }), false);
});

test("canReplaceProof: chỉ cho thay minh chứng khi đang Chờ xác nhận", () => {
  assert.equal(canReplaceProof({ status: PAYMENT_STATUS.SUBMITTED }), true);
  assert.equal(canReplaceProof({ status: PAYMENT_STATUS.NOT_SUBMITTED }), false);
  assert.equal(canReplaceProof({ status: PAYMENT_STATUS.RESUBMIT_REQUIRED }), false);
  assert.equal(canReplaceProof({ status: PAYMENT_STATUS.APPROVED }), false);
  assert.equal(canReplaceProof(null), false);
});

test("isSameActor: so sánh uploadedBy với người đăng nhập", () => {
  assert.equal(isSameActor({ uploadedBy: 7 }, 7), true);
  assert.equal(isSameActor({ uploadedBy: "7" }, 7), true);
  assert.equal(isSameActor({ uploadedBy: 7 }, 8), false);
  assert.equal(isSameActor({ uploadedBy: null }, 7), false);
  assert.equal(isSameActor({ uploadedBy: 7 }, null), false);
});

test("canConfirmPayment: cần số tiền và không phải người thu hộ", () => {
  const p = { status: PAYMENT_STATUS.SUBMITTED, uploadedBy: 5 };
  assert.equal(canConfirmPayment(p, null, 9), false);
  assert.equal(canConfirmPayment(p, Number.NaN, 9), false);
  assert.equal(canConfirmPayment(p, 640000, 5), false);
  assert.equal(canConfirmPayment(p, 640000, 9), true);
  assert.equal(canConfirmPayment(p, 0, 9), true);
  assert.equal(canConfirmPayment({ ...p, status: PAYMENT_STATUS.APPROVED }, 640000, 9), false);
});

test("countByStatus: đếm theo trạng thái", () => {
  const counts = countByStatus([
    { status: PAYMENT_STATUS.SUBMITTED },
    { status: PAYMENT_STATUS.SUBMITTED },
    { status: PAYMENT_STATUS.APPROVED },
  ]);
  assert.equal(counts.SUBMITTED, 2);
  assert.equal(counts.APPROVED, 1);
  assert.equal(counts.NOT_SUBMITTED, 0);
});

test("canPay: cho tạo/mở lại QR khi UNPAID/PENDING/FAILED/CANCELLED/EXPIRED", () => {
  assert.equal(canPay({ status: PAYOS_PAYMENT_STATUS.UNPAID }), true);
  assert.equal(canPay({ status: PAYOS_PAYMENT_STATUS.PENDING }), true);
  assert.equal(canPay({ status: PAYOS_PAYMENT_STATUS.FAILED }), true);
  assert.equal(canPay({ status: PAYOS_PAYMENT_STATUS.CANCELLED }), true);
  assert.equal(canPay({ status: PAYOS_PAYMENT_STATUS.EXPIRED }), true);
  assert.equal(canPay({ status: PAYOS_PAYMENT_STATUS.PAID }), false);
  assert.equal(canPay(null), false);
});

test("PAYOS_PAYMENT_STATUS_META: tone badge đúng theo thiết kế", () => {
  assert.equal(PAYOS_PAYMENT_STATUS_META[PAYOS_PAYMENT_STATUS.UNPAID].tone, "blue");
  assert.equal(PAYOS_PAYMENT_STATUS_META[PAYOS_PAYMENT_STATUS.PENDING].tone, "blue");
  assert.equal(PAYOS_PAYMENT_STATUS_META[PAYOS_PAYMENT_STATUS.PAID].tone, "emerald");
  assert.equal(PAYOS_PAYMENT_STATUS_META[PAYOS_PAYMENT_STATUS.FAILED].tone, "rose");
  assert.equal(PAYOS_PAYMENT_STATUS_META[PAYOS_PAYMENT_STATUS.CANCELLED].tone, "rose");
  assert.equal(PAYOS_PAYMENT_STATUS_META[PAYOS_PAYMENT_STATUS.EXPIRED].tone, "rose");
  assert.equal(PAYOS_PAYMENT_TABS.length, 6);
});

test("TRANSACTION_STATUS_META: tone badge giao dịch", () => {
  assert.equal(TRANSACTION_STATUS_META[TRANSACTION_STATUS.PENDING].tone, "amber");
  assert.equal(TRANSACTION_STATUS_META[TRANSACTION_STATUS.PAID].tone, "emerald");
  assert.equal(TRANSACTION_STATUS_META[TRANSACTION_STATUS.ORPHAN].tone, "violet");
  assert.equal(TRANSACTION_STATUS_META[TRANSACTION_STATUS.ANOMALY].tone, "rose");
});

test("PAYMENT_ERROR_MESSAGES: có tiếng Việt cho mã PayOS", () => {
  assert.match(PAYMENT_ERROR_MESSAGES[1211], /giao dịch chờ/);
  assert.match(PAYMENT_ERROR_MESSAGES[1212], /thanh toán/);
  assert.match(PAYMENT_ERROR_MESSAGES[1214], /QR/);
  assert.match(PAYMENT_ERROR_MESSAGES[1218], /gắn/);
});

