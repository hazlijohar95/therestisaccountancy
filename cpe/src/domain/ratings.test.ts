import assert from "node:assert/strict";
import { test } from "node:test";
import { byline, mayRate, MIN_RATINGS, summarise } from "./ratings.ts";

test("a rating needs at least three members, so one vote is never shown as an average", () => {
  assert.equal(MIN_RATINGS, 3);
  assert.equal(summarise(5, 1), null);
  assert.equal(summarise(9, 2), null);
  assert.deepEqual(summarise(12, 3), { average: 4, count: 3 });
  assert.deepEqual(summarise(14, 4), { average: 3.5, count: 4 });
});

test("only a member who holds a course's certificate may rate that course", () => {
  const held = [{ courseId: "five-threats" }];
  assert.equal(mayRate(held, "five-threats"), true);
  assert.equal(mayRate(held, "hour-worth"), false);
  assert.equal(mayRate([], "five-threats"), false);
});

test("a reviewer is shown as first name and last initial", () => {
  assert.equal(byline("Aina binti Ahmad"), "Aina A.");
  assert.equal(byline("  lim   wei jie "), "lim J.");
  assert.equal(byline("Aina"), "Aina");
  assert.equal(byline("  "), "Member");
});
