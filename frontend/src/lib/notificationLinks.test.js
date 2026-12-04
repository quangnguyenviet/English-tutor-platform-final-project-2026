import test from "node:test";
import assert from "node:assert/strict";
import { notificationPath } from "./notificationLinks.js";

test("thông báo đơn lớp dẫn đúng màn theo vai trò", () => {
  const item = { linkEntityType: "CLASS_REQUEST", linkEntityId: 7 };
  assert.equal(notificationPath("receptionist", item), "/receptionist/class-requests/new?requestId=7");
  assert.equal(notificationPath("parent", item), "/parent/postings?postingId=7");
  assert.equal(notificationPath("tutor", item), "/tutor/available-classes/7");
});

test("không có đích thì trả null", () => {
  assert.equal(notificationPath("parent", { linkEntityType: "CLASS", linkEntityId: 1 }), null);
});
