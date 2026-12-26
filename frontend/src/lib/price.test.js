import test from "node:test";
import assert from "node:assert/strict";
import { isThousandPrice } from "./price.js";

test("chấp nhận bội số của 1.000 và ô trống", () => {
  for (const value of [200000, "210000", 215000, "", null]) assert.equal(isThousandPrice(value), true);
});

test("từ chối số lẻ dưới hàng nghìn hoặc sai định dạng", () => {
  for (const value of [200001, 200500, "200999", 200000.5, "abc"]) assert.equal(isThousandPrice(value), false);
});
