import test from "node:test";
import assert from "node:assert/strict";
import { notificationPath } from "./notificationLinks.js";

test("thông báo đơn lớp dẫn đúng màn theo vai trò", () => {
  const item = { linkEntityType: "CLASS_REQUEST", linkEntityId: 7 };
  assert.equal(notificationPath("support-staff", item), "/support-staff/class-requests?requestId=7");
  assert.equal(notificationPath("parent", item), "/parent/postings?postingId=7");
  assert.equal(notificationPath("tutor", item), "/tutor/available-classes/7");
});

test("không có đích thì trả null", () => {
  assert.equal(notificationPath("parent", { linkEntityType: "CLASS", linkEntityId: 1 }), null);
});

test("thông báo quiz mở đúng bài; thông báo cũ mở tab bài tập của lớp", () => {
  assert.equal(notificationPath("student", { linkEntityType: "QUIZ", linkEntityId: 12 }), "/student/exercises/12");
  const old = { linkEntityType: "CLASS", linkEntityId: 3, title: "Quiz mới được giao" };
  assert.equal(notificationPath("student", old), "/student/classes/3/exercises");
});
