import assert from "node:assert/strict";
import test from "node:test";
import { ELO_TIERS, answerCheer, getEloRank, resultHeadline } from "./eloModel.js";

test("xếp hạng đúng tại các mốc", () => {
  assert.equal(getEloRank(999).tier.key, "bronze");
  assert.equal(getEloRank(1000).tier.key, "silver");
  assert.equal(getEloRank(1099).tier.key, "silver");
  assert.equal(getEloRank(1100).tier.key, "gold");
});

test("tính điểm còn thiếu và tiến độ trong hạng", () => {
  const rank = getEloRank(1025);
  assert.equal(rank.next.key, "gold");
  assert.equal(rank.pointsToNext, 75);
  assert.equal(rank.progress, 25);
});

test("hạng cao nhất không còn hạng kế tiếp", () => {
  const rank = getEloRank(2400);
  assert.equal(rank.tier, ELO_TIERS.at(-1));
  assert.equal(rank.next, null);
  assert.equal(rank.progress, 100);
});

test("giá trị thiếu hoặc âm được coi là 0", () => {
  assert.equal(getEloRank(null).elo, 0);
  assert.equal(getEloRank(-10).tier.key, "bronze");
});

test("lời cổ vũ theo chuỗi đúng và tỷ lệ đúng", () => {
  assert.notEqual(answerCheer(true, 1), answerCheer(true, 3));
  assert.match(answerCheer(false, 0), /gỡ điểm/);
  assert.equal(resultHeadline(5, 5), "Hoàn hảo, đúng tất cả");
  assert.equal(resultHeadline(1, 5), "Cố lên, lần sau sẽ tốt hơn");
});
