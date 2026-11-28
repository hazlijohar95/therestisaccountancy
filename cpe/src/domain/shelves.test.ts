import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyState, type AppState, type Certificate } from "./progress.ts";
import { shelves } from "./shelves.ts";
import type { Course, Rating } from "./types.ts";

const show = { id: "s", title: "Show", blurb: "", art: "mic" as const };
const course = (id: string, over: Partial<Course> = {}): Course => ({
  id,
  version: 1,
  show,
  title: id,
  dek: "",
  field: "Ethics",
  level: "Basic",
  credits: 1,
  motif: "grid",
  published: "2026-01-01",
  presenters: [],
  prerequisites: [],
  rating: null,
  objectives: [],
  glossary: [],
  audio: "",
  duration: 3600,
  segments: [],
  chapters: [],
  checkpoints: [],
  checkpointTimes: [],
  quizLength: 5,
  peaks: [],
  ...over,
});
const rated = (average: number, count = 5): Rating => ({ average, count });
const ids = (state: AppState, courses: readonly Course[], shelf: string) => shelves(courses, state).find((s) => s.id === shelf)?.courses.map((c) => c.id);
const earned = (courseId: string): Certificate => ({
  id: `C-${courseId}`,
  courseId,
  version: 1,
  issuedAt: "2026-02-01T00:00:00Z",
  name: "Aina",
  correct: 5,
  total: 5,
  title: courseId,
  provider: "Show",
  field: "Ethics",
  level: "Basic",
  credits: 1,
  tags: {},
  miaNumber: null,
  company: null,
});

test("with nothing heard, saved or rated, only the shelves that always apply show", () => {
  const courses = [course("a", { duration: 4000 })];
  assert.deepEqual(shelves(courses, emptyState).map((s) => s.id), ["newest"]);
});

test("continue listening holds courses begun and not certified, never new or certified ones", () => {
  const courses = [course("new"), course("begun"), course("done")];
  const state: AppState = {
    ...emptyState,
    progress: { begun: { version: 1, ranges: [[0, 60]], position: 60, checkpoints: [], attempts: [] }, done: { version: 1, ranges: [[0, 60]], position: 60, checkpoints: [], attempts: [] } },
    certificates: [earned("done")],
  };
  assert.deepEqual(ids(state, courses, "continue"), ["begun"]);
});

test("saved follows the member's order and ignores a course that is no longer in the catalogue", () => {
  const courses = [course("a"), course("b"), course("c")];
  assert.deepEqual(ids({ ...emptyState, saved: ["c", "gone", "a"] }, courses, "saved"), ["c", "a"]);
});

test("newest is by published date, newest first", () => {
  const courses = [course("old", { published: "2026-01-01" }), course("new", { published: "2026-11-18" }), course("mid", { published: "2026-06-30" })];
  assert.deepEqual(ids(emptyState, courses, "newest"), ["new", "mid", "old"]);
});

test("got half an hour holds courses of thirty minutes or less, shortest first", () => {
  const courses = [course("long", { duration: 1801 }), course("exact", { duration: 1800 }), course("short", { duration: 600 })];
  assert.deepEqual(ids(emptyState, courses, "short"), ["short", "exact"]);
});

test("top rated holds only rated courses, best first, and is left out when none are rated", () => {
  const courses = [course("a", { rating: rated(4.1) }), course("b"), course("c", { rating: rated(4.8, 3) }), course("d", { rating: rated(4.1, 9) })];
  assert.deepEqual(ids(emptyState, courses, "top"), ["c", "d", "a"]);
  assert.equal(ids(emptyState, [course("b")], "top"), undefined);
});
