import assert from "node:assert/strict";
import { test } from "node:test";
import type { OwnReview } from "./api.ts";
import { awaitingRating, hoursEarned, initials, newestFirst, withReview } from "./profile.ts";
import type { Certificate } from "./progress.ts";

const cert = (courseId: string, issuedAt: string, credits = 1): Certificate => ({
  id: `C-${courseId}`,
  courseId,
  version: 1,
  issuedAt,
  name: "Aina binti Ahmad",
  correct: 5,
  total: 5,
  title: courseId,
  provider: "The Rest Is Accountancy",
  field: "Ethics",
  level: "Basic",
  credits,
  tags: {},
  miaNumber: null,
  company: null,
});

const review = (courseId: string, stars: 1 | 2 | 3 | 4 | 5 = 4): OwnReview => ({ courseId, stars, comment: "", by: "Aina A.", at: "2026-11-01T00:00:00Z" });

test("initials are the first letters of the first and last names, or a question mark for no name", () => {
  assert.equal(initials("Aina binti Ahmad"), "AA");
  assert.equal(initials("  hazli  "), "H");
  assert.equal(initials(""), "?");
});

test("certificates list newest first and their hours add up", () => {
  const certs = [cert("a", "2026-01-05T00:00:00Z", 0.5), cert("b", "2026-03-01T00:00:00Z", 1), cert("c", "2025-12-31T00:00:00Z", 1)];
  assert.deepEqual(newestFirst(certs).map((c) => c.courseId), ["b", "a", "c"]);
  assert.equal(hoursEarned(certs), 2.5);
  assert.equal(hoursEarned([...certs, cert("hour-worth", "2026-05-01T00:00:00Z", 0.5)]), 2.5, "a sample course earns no CPE");
  assert.equal(hoursEarned([]), 0);
});

test("a passed course waits for a rating until the member rates it, unless it has left the catalogue", () => {
  const certs = [cert("a", "2026-01-05T00:00:00Z"), cert("b", "2026-03-01T00:00:00Z"), cert("gone", "2026-04-01T00:00:00Z")];
  const rateable = new Set(["a", "b"]);
  assert.deepEqual(awaitingRating(certs, [], rateable).map((c) => c.courseId), ["b", "a"]);
  assert.deepEqual(awaitingRating(certs, [review("b")], rateable).map((c) => c.courseId), ["a"]);
});

test("saving a review replaces the earlier one of that course and puts it first", () => {
  const before = [review("a", 2), review("b", 3)];
  assert.deepEqual(withReview(before, review("b", 5)).map((r) => [r.courseId, r.stars]), [["b", 5], ["a", 2]]);
  assert.deepEqual(withReview(before, review("c")).map((r) => r.courseId), ["c", "a", "b"]);
});
