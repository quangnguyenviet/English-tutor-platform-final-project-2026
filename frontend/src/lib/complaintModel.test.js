import assert from "node:assert/strict";
import test from "node:test";
import {
  canFixTransfer,
  canLockTutor,
  canResolve,
  classEligibility,
  defaultCase,
  defaultSessions,
  isRefundRequester,
  resolveConfirmMessage,
  validateBank,
  validateResolve,
  windowLabel,
} from "./complaintModel.js";

const target = {
  allowedCases: ["PARENT_REQUEST", "TUTOR_ABANDONED"],
  allowedOutcomes: ["CANCELLED", "REMATCH"],
  firstMonthSessions: 8,
  loggedSessions: 3,
  windowEnd: "2026-06-15",
  windowExpired: false,
};
const bank = { recipientName: "Lê Hoàng Nam", bankName: "Vietcombank", bankAccountNumber: "0123456789" };
const base = { target, caseType: "PARENT_REQUEST", sessionsTaught: 2, outcome: "CANCELLED", resolution: "Đã xác nhận", files: [] };

test("lớp đang có đơn mở không chọn được", () => {
  assert.equal(classEligibility({ hasOpenComplaint: true }).ok, false);
  assert.equal(classEligibility({ hasOpenComplaint: false }).ok, true);
  assert.equal(classEligibility(null).ok, false);
});

test("nhãn hạn khiếu nại", () => {
  assert.equal(windowLabel(target), "Hạn khiếu nại đến 15/06/2026");
  assert.equal(windowLabel({ windowExpired: true }), "Đã quá hạn tháng đầu");
  assert.equal(windowLabel({ windowEnd: null }), null);
});

test("số buổi gợi ý lấy từ số buổi hệ thống đếm khi tạo đơn", () => {
  assert.equal(defaultSessions({ sessionsTaught: 3 }), 3);
  assert.equal(defaultSessions({ sessionsTaught: 12 }), 12);
  assert.equal(defaultSessions({}), 0);
  assert.equal(defaultSessions(null), 0);
});

test("chọn sẵn tình huống khi chỉ có một", () => {
  assert.equal(defaultCase({ allowedCases: ["TRIAL"] }), "TRIAL");
  assert.equal(defaultCase(target), "");
});

test("giải quyết hợp lệ không cần tài khoản khi không có tiền hoàn", () => {
  assert.equal(validateResolve({ ...base, preview: { needsParentAccount: false, needsTutorAccount: false } }), null);
});

test("có tiền hoàn thì bắt buộc nhập tài khoản nhận", () => {
  const preview = { needsParentAccount: true, needsTutorAccount: false };
  assert.match(validateResolve({ ...base, preview, bank: {} }), /phụ huynh/);
  assert.equal(validateResolve({ ...base, preview, bank }), null);

  const both = { needsParentAccount: true, needsTutorAccount: true };
  assert.match(validateResolve({ ...base, preview: both, bank }), /gia sư/);
  assert.match(validateResolve({ ...base, preview: both, tutorBank: bank }), /phụ huynh/);
  assert.equal(validateResolve({ ...base, preview: both, bank, tutorBank: bank }), null);
});

test("số buổi đã dạy là số nguyên không âm", () => {
  assert.equal(validateResolve({ ...base, sessionsTaught: 9 }), null);
  assert.match(validateResolve({ ...base, sessionsTaught: -1 }), /từ 0 trở lên/);
  assert.match(validateResolve({ ...base, sessionsTaught: 1.5 }), /từ 0 trở lên/);
  assert.match(validateResolve({ ...base, sessionsTaught: "" }), /số buổi/);
});

test("dạy thử không cần số buổi", () => {
  const trial = { ...target, allowedCases: ["TRIAL"] };
  assert.equal(validateResolve({ ...base, target: trial, caseType: "TRIAL", sessionsTaught: "" }), null);
});

test("thiếu tình huống, ghi chú hoặc lớp quá hạn đều báo lỗi", () => {
  assert.match(validateResolve({ ...base, caseType: "" }), /tình huống/);
  assert.match(validateResolve({ ...base, resolution: " " }), /kết quả xử lý/);
  assert.match(validateResolve({ ...base, target: { allowedCases: [], windowExpired: true } }), /một tháng đầu/);
});

test("quá 5 tệp minh chứng bị chặn", () => {
  assert.match(validateResolve({ ...base, files: new Array(6).fill({}) }), /tối đa 5/);
});

test("validateBank", () => {
  assert.equal(validateBank(bank), null);
  assert.ok(validateBank({ ...bank, bankName: " " }));
});

test("quyền thao tác theo trạng thái đơn", () => {
  assert.equal(canResolve({ status: "PENDING", desiredOutcome: "CANCELLED" }), true);
  assert.equal(canResolve({ status: "PENDING", desiredOutcome: null }), false);
  assert.equal(canResolve({ status: "PROCESSING", desiredOutcome: "CANCELLED" }), false);
  assert.equal(canFixTransfer({ status: "NEEDS_INFO" }), true);
  assert.equal(canFixTransfer({ status: "PROCESSING" }), false);
});

test("chỉ khóa gia sư với đơn bỏ lớp đã xử lý và gia sư chưa bị khóa", () => {
  const abandoned = { status: "PROCESSING", caseType: "TUTOR_ABANDONED" };
  assert.equal(canLockTutor(abandoned, { tutorId: 3, tutorLocked: false }), true);
  assert.equal(canLockTutor(abandoned, { tutorId: 3, tutorLocked: true }), false);
  assert.equal(canLockTutor({ ...abandoned, status: "PENDING" }, { tutorId: 3 }), false);
  assert.equal(canLockTutor({ ...abandoned, caseType: "PARENT_REQUEST" }, { tutorId: 3 }), false);
});

test("nội dung xác nhận liệt kê các khoản tiền", () => {
  const fmt = (v) => `${v}đ`;
  const message = resolveConfirmMessage("REMATCH", { parentRefund: 840000, tutorPayout: 260000 }, fmt);
  assert.match(message, /Hoàn cho phụ huynh 840000đ/);
  assert.match(message, /Chi cho gia sư 260000đ/);
  assert.match(message, /gia sư hiện tại bị loại/);
});

test("người tạo khoản chuyển không được tự xử lý", () => {
  assert.equal(isRefundRequester({ requestedById: 7 }, 7), true);
  assert.equal(isRefundRequester({ requestedById: 7 }, 9), false);
  assert.equal(isRefundRequester({ requestedById: 7 }, null), false);
});
