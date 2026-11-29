import assert from "node:assert/strict";
import { test } from "node:test";
import { isSample } from "../src/domain/facts.ts";
import { createCatalogue, publishProblems, seedProblem, type SeedTiming } from "./catalogue.ts";
import { memoryDb } from "./node-db.ts";
import { presenters, scripts, shows } from "./seed/catalog.ts";
import timings from "./seed/timings.json" with { type: "json" };
import { seededPermutation } from "./shuffle.ts";

const fresh = () => {
  const c = createCatalogue(memoryDb(), () => new Date("2026-11-26T10:00:00Z"));
  c.seed();
  return c;
};

test("the four sample courses are seeded once, published, with their static audio", () => {
  const c = fresh();
  c.seed();
  const latest = c.latest();
  assert.deepEqual(
    latest.map((p) => [p.courseId, p.version, p.audio.url]),
    [
      ["five-threats", 1, "/audio/five-threats.m4a"],
      ["five-steps-revenue", 1, "/audio/five-steps-revenue.m4a"],
      ["hour-worth", 1, "/audio/hour-worth.m4a"],
      ["generated-evidence", 1, "/audio/generated-evidence.m4a"],
    ],
  );
  for (const p of latest) assert.equal(p.timing.segments.length, p.script.segments.length);
});

test("editing a published course makes a new draft version and leaves the published one as it was", () => {
  const c = fresh();
  const v1 = c.published("five-threats", 1)!;
  const draft = c.openDraft("five-threats", "admin@club.test");
  assert.equal(draft?.version, 2);
  assert.equal(draft?.status, "draft");
  assert.equal(c.openDraft("five-threats", "admin@club.test")?.version, 2, "one draft at a time");

  const saved = c.saveDraft("five-threats", { script: { ...v1.script, title: "Five threats, revised" } }, "admin@club.test");
  assert.ok(typeof saved === "object");
  assert.equal(c.published("five-threats", 1)?.script.title, "Five threats, one framework");
  assert.equal(c.latest()[0]?.version, 1, "a draft is not live");

  const published = c.publish("five-threats", "admin@club.test");
  assert.ok(!Array.isArray(published));
  assert.equal(published.version, 2);
  assert.equal(c.latest()[0]?.script.title, "Five threats, revised");
  assert.equal(c.published("five-threats", 1)?.script.title, "Five threats, one framework", "version 1 still plays for anyone on it");
  assert.equal(c.draft("five-threats"), null);
});

test("new audio clears timings made for the old audio, and publishing says what is missing", () => {
  const c = fresh();
  c.openDraft("hour-worth", "a");
  c.saveDraft("hour-worth", { audio: { url: "/api/audio/courses/hour-worth/ABCDEFGHJKLMNPQR.m4a", duration: 99, peaks: [0.5] } }, "a");
  const draft = c.draft("hour-worth")!;
  assert.equal(draft.timing, null);
  assert.deepEqual(publishProblems(draft), ["Set when each transcript segment starts."]);
  const refused = c.publish("hour-worth", "a");
  assert.deepEqual(refused, ["Set when each transcript segment starts."]);
});

test("a new course starts as a draft and cannot take an existing id or an unknown show", () => {
  const c = fresh();
  const base = c.published("five-threats", 1)!.script;
  assert.equal(c.create(base, "a"), "taken");
  assert.equal(c.create({ ...base, id: "new-course", showId: "no-such-show" }, "a"), "no-show");
  const created = c.create({ ...base, id: "new-course" }, "a");
  assert.ok(typeof created === "object");
  assert.equal(created.version, 1);
  assert.equal(c.latest().some((p) => p.courseId === "new-course"), false);
  assert.equal(c.discardDraft("new-course"), true);
  assert.equal(c.courses().some((s) => s.id === "new-course"), false, "discarding a course's only draft removes the course");
});

test("the register confirms a certificate once recorded, and only then", () => {
  const c = fresh();
  const cert = { id: "TRIA-FT-20261126-ABCDEFGHJK", name: "Aina", courseId: "five-threats", version: 1, title: "Five threats, one framework", field: "Ethics" as const, level: "Basic" as const, credits: 1, tags: { ethics: 45, tax: 15 }, issuedAt: "2026-11-26T10:00:00.000Z" };
  assert.equal(c.verify(cert.id), null);
  c.register(cert);
  c.register(cert);
  assert.deepEqual(c.verify(cert.id), cert);
});

test("a certificate registered before the register kept subjects reads as its whole credit under its field", () => {
  const db = memoryDb();
  const c = createCatalogue(db);
  db.prepare("INSERT INTO issued (id, name, course_id, version, title, field, level, credits, issued_at) VALUES ('OLD', 'Aina', 'five-threats', 1, 'Five threats', 'Ethics', 'Basic', 1.5, '2026-03-01T02:00:00.000Z')").run();
  assert.deepEqual(c.verify("OLD")?.tags, { ethics: 90 });
});

test("a listener's review option order is a fixed permutation", () => {
  const a = seededPermutation(4, "7:five-threats:1:0");
  assert.deepEqual(seededPermutation(4, "7:five-threats:1:0"), a);
  assert.deepEqual([...a].sort(), [0, 1, 2, 3]);
});

test("every sample course has a timing for each segment of its script", () => {
  const measured: Readonly<Record<string, SeedTiming | undefined>> = timings;
  assert.deepEqual(
    scripts.flatMap((script) => seedProblem(script, measured[script.id]) ?? []),
    [],
  );
});

test("a stale sample is skipped and logged, and a sample already seeded is never checked again", () => {
  const warnings: string[] = [];
  const c = createCatalogue(memoryDb(), () => new Date("2026-11-26T10:00:00Z"), (m) => warnings.push(m));
  c.seed();
  const [first, second] = scripts;
  const stale = { [first!.id]: { duration: 1, segments: [], peaks: [] } };
  const extra = { ...second!, id: "not-rendered-yet" };
  c.seed({ shows, presenters, scripts: [first!, extra], timings: stale });
  assert.equal(c.published(first!.id, 1)?.script.title, first!.title, "the seeded course is untouched");
  assert.equal(c.published("not-rendered-yet", 1), null);
  assert.equal(warnings.length, 1);
  assert.match(warnings[0]!, /not-rendered-yet/);
});

test("one unreadable stored version is left out of the listings and logged, not fatal to them", () => {
  const db = memoryDb();
  const warnings: string[] = [];
  const c = createCatalogue(db, () => new Date("2026-11-26T10:00:00Z"), (m) => warnings.push(m));
  c.seed();
  db.prepare("UPDATE versions SET script = ? WHERE course_id = ?").run(JSON.stringify({ title: "an older shape" }), "five-threats");
  assert.deepEqual(
    c.latest().map((p) => p.courseId),
    ["five-steps-revenue", "hour-worth", "generated-evidence"],
  );
  assert.deepEqual(c.courses().find((x) => x.id === "five-threats")?.versions, []);
  assert.equal(warnings.length, 2);
  assert.match(warnings[0]!, /version 1 of course "five-threats"/);
  db.prepare("UPDATE versions SET script = ? WHERE course_id = ?").run("not json", "hour-worth");
  assert.equal(c.latest().length, 2);
});

test("when a course's newest version no longer reads, the one before it is listed instead", () => {
  const db = memoryDb();
  const c = createCatalogue(db, () => new Date("2026-11-26T10:00:00Z"), () => {});
  c.seed();
  const v1 = c.published("five-threats", 1)!;
  c.openDraft("five-threats", "admin@club.test");
  c.saveDraft("five-threats", { script: { ...v1.script, title: "Version two" } }, "admin@club.test");
  c.publish("five-threats", "admin@club.test");
  assert.equal(c.latest()[0]?.version, 2);
  db.prepare("UPDATE versions SET script = ? WHERE course_id = ? AND version = 2").run("not json", "five-threats");
  assert.deepEqual(
    c.latest().map((p) => [p.courseId, p.version]),
    [["five-threats", 1], ["five-steps-revenue", 1], ["hour-worth", 1], ["generated-evidence", 1]],
  );
});

const rate = (c: ReturnType<typeof fresh>, member: number, stars: number, comment = "", by = `Member ${member} X.`) => c.rate("five-threats", member, by, stars, comment);

test("every seeded course is marked as a sample, so its credit is never presented as CPE", () => {
  assert.deepEqual(scripts.map((s) => s.id).filter((id) => !isSample(id)), []);
});

test("the sample courses name no presenters, so the catalogue starts with none", () => {
  const c = fresh();
  assert.deepEqual(c.presenters(), []);
  for (const script of scripts) assert.deepEqual(script.presenters, [], script.id);
});

test("a presenter is added or edited by slug, and an edit changes the one presenter", () => {
  const c = fresh();
  const before = c.presenters().length;
  c.savePresenter({ slug: "new-person", name: "New Person", credentials: "CA (M)", bio: "Bio." });
  assert.equal(c.presenters().length, before + 1);
  c.savePresenter({ slug: "new-person", name: "New P. Person", credentials: "", bio: "" });
  assert.equal(c.presenters().length, before + 1);
  assert.deepEqual(c.presenters().find((p) => p.slug === "new-person"), { slug: "new-person", name: "New P. Person", credentials: "", bio: "" });
});

test("a draft that names a presenter the catalogue does not hold is refused, on creating and on saving", () => {
  const c = fresh();
  for (const slug of ["priya-nair", "daniel-teoh"]) c.savePresenter({ slug, name: slug, credentials: "", bio: "" });
  const base = c.published("five-threats", 1)!.script;
  assert.equal(c.create({ ...base, id: "new-course", presenters: ["nobody"] }, "a"), "no-presenter");
  assert.equal(c.courses().some((s) => s.id === "new-course"), false, "nothing was created");
  const created = c.create({ ...base, id: "new-course", presenters: ["priya-nair"] }, "a");
  assert.ok(typeof created === "object");
  assert.equal(c.saveDraft("new-course", { script: { ...base, presenters: ["priya-nair", "nobody"] } }, "a"), "no-presenter");
  assert.deepEqual(c.draft("new-course")?.script.presenters, ["priya-nair"], "the draft is as it was");
  const saved = c.saveDraft("new-course", { script: { ...base, presenters: ["daniel-teoh", "priya-nair"] } }, "a");
  assert.ok(typeof saved === "object");
  assert.deepEqual(c.draft("new-course")?.script.presenters, ["daniel-teoh", "priya-nair"], "billing order is kept");
});

test("a version stored before presenters and prerequisites existed reads with none of either", () => {
  const db = memoryDb();
  const c = createCatalogue(db, () => new Date("2026-11-26T10:00:00Z"));
  c.seed();
  const stored = db.prepare("SELECT script FROM versions WHERE course_id = 'generated-evidence'").get();
  const { presenters: _p, prerequisites: _q, ...old } = JSON.parse(String(stored?.script));
  db.prepare("UPDATE versions SET script = ? WHERE course_id = 'generated-evidence'").run(JSON.stringify(old));
  const read = c.latest().find((p) => p.courseId === "generated-evidence");
  assert.deepEqual(read?.script.presenters, []);
  assert.deepEqual(read?.script.prerequisites, []);
  assert.equal(c.latest().length, 4, "the old version is still listed");
});

test("a course has no rating until three members have rated it", () => {
  const c = fresh();
  rate(c, 1, 5);
  assert.deepEqual(c.ratingSummaries(), {});
  assert.equal(c.ratingsFor("five-threats", 1, true).rating, null);
  rate(c, 2, 4);
  assert.equal(c.ratingsFor("five-threats", 2, true).rating, null);
  rate(c, 3, 3);
  assert.deepEqual(c.ratingSummaries(), { "five-threats": { average: 4, count: 3 } });
  assert.deepEqual(c.ratingsFor("five-threats", 9, false).rating, { average: 4, count: 3 });
});

test("a member has one rating of a course: rating again replaces it", () => {
  const c = fresh();
  rate(c, 1, 2, "Thin.");
  rate(c, 2, 4);
  rate(c, 3, 4);
  rate(c, 1, 5, "Better on a second listen.");
  const view = c.ratingsFor("five-threats", 1, true);
  assert.deepEqual(view.rating, { average: 13 / 3, count: 3 });
  assert.equal(view.mine?.stars, 5);
  assert.equal(view.mine?.comment, "Better on a second listen.");
  assert.deepEqual(view.reviews.map((r) => r.comment), ["Better on a second listen."]);
});

test("ratings are for a star count from 1 to 5, and the member's own rating is theirs alone", () => {
  const c = fresh();
  assert.throws(() => rate(c, 1, 0));
  assert.throws(() => rate(c, 1, 6));
  rate(c, 1, 3);
  assert.equal(c.ratingsFor("five-threats", 2, true).mine, null);
  assert.equal(c.ratingsFor("five-threats", 1, true).mine?.stars, 3);
  assert.equal(c.ratingsFor("hour-worth", 1, true).mine, null, "ratings belong to their course");
});

test("reviews list only ratings with a comment, newest first, by the name they were given under", () => {
  let clock = Date.parse("2026-11-26T10:00:00Z");
  const c = createCatalogue(memoryDb(), () => new Date((clock += 60_000)));
  c.seed();
  c.rate("five-threats", 1, "Aina A.", 5, "First.");
  c.rate("five-threats", 2, "Ravi K.", 3, "");
  c.rate("five-threats", 3, "Mei L.", 4, "Third.");
  const view = c.ratingsFor("five-threats", 9, false);
  assert.deepEqual(view.reviews.map((r) => [r.by, r.comment, r.stars]), [["Mei L.", "Third.", 4], ["Aina A.", "First.", 5]]);
  assert.equal(view.rating?.count, 3, "a rating without a comment still counts");
  assert.equal(view.canRate, false);
});

test("a member's own ratings list every course they rated, newest first, with or without a comment, and no one else's", () => {
  let clock = Date.parse("2026-11-26T10:00:00Z");
  const c = createCatalogue(memoryDb(), () => new Date((clock += 60_000)));
  c.seed();
  c.rate("five-threats", 1, "Aina A.", 5, "Sharp.");
  c.rate("five-threats", 2, "Ravi K.", 3, "Not mine.");
  c.rate("hour-worth", 1, "Aina A.", 4, "");
  assert.deepEqual(c.ratingsBy(1).map((r) => [r.courseId, r.stars, r.comment]), [["hour-worth", 4, ""], ["five-threats", 5, "Sharp."]]);
  c.rate("five-threats", 1, "Aina A.", 2, "Changed my mind.");
  assert.deepEqual(c.ratingsBy(1).map((r) => [r.courseId, r.stars]), [["five-threats", 2], ["hour-worth", 4]], "rating again moves it to the top");
  assert.deepEqual(c.ratingsBy(9), []);
});

test("a course is rated only once it has a published version", () => {
  const c = fresh();
  assert.equal(c.isPublished("five-threats"), true);
  assert.equal(c.isPublished("nope"), false);
  const base = c.published("five-threats", 1)!.script;
  c.create({ ...base, id: "drafty" }, "a");
  assert.equal(c.isPublished("drafty"), false);
});

test("adding a presenter whose slug is taken is refused, and the first keeps their details", () => {
  const c = fresh();
  assert.equal(c.addPresenter({ slug: "lim-wei", name: "Lim Wei", credentials: "CA (M)", bio: "First." }), "added");
  assert.equal(c.addPresenter({ slug: "lim-wei", name: "Lim Wei", credentials: "", bio: "Second." }), "taken");
  assert.equal(c.presenters().find((p) => p.slug === "lim-wei")?.bio, "First.");
});

test("reviews stay hidden with the rating until enough members have rated", () => {
  const c = fresh();
  c.rate("five-threats", 1, "A B.", 5, "Great.");
  c.rate("five-threats", 2, "C D.", 1, "Poor.");
  assert.deepEqual(c.ratingsFor("five-threats", 1, true).reviews, [], "two ratings: one review's stars would give the average away");
  assert.equal(c.ratingsFor("five-threats", 1, true).mine?.comment, "Great.", "the member still sees their own");
  c.rate("five-threats", 3, "E F.", 3, "");
  assert.equal(c.ratingsFor("five-threats", 1, true).reviews.length, 2);
});
