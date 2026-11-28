import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMytDate, type MytDate } from "./calendar.ts";
import type { Tag } from "./mia.ts";
import { defaultProfile, emptyState, type AppState, type LoggedEntry } from "./progress.ts";
import { occasionOf, reminder, type LetterLine } from "./reminders.ts";

const day = (text: string): MytDate => {
  const parsed = parseMytDate(text);
  if (!parsed) throw new Error(`Not a day: ${text}`);
  return parsed;
};

const CPE = "https://cpe.example";
let next = 0;
const logged = (date: string, hours: number, tags: Partial<Record<Tag, number>> = {}, activity: LoggedEntry["activity"] = "course"): LoggedEntry => ({
  id: `l${++next}`,
  date: day(date),
  title: `Entry ${next}`,
  organiser: "MIA",
  activity,
  minutes: hours * 60,
  tags: Object.fromEntries(Object.entries(tags).map(([tag, h]) => [tag, h * 60])),
  source: "self-reported",
});
/** Two earlier years of 40 structured hours, so only 2026 itself can fall short. */
const history = () => [logged("2024-05-01", 40), logged("2025-05-01", 40)];
/** Every entry ticked as entered in the MIA portal, unless `undeclared` names it. */
const state = (entries: LoggedEntry[], undeclared: readonly LoggedEntry[] = [], over: Partial<AppState> = {}): AppState => ({
  ...emptyState,
  logged: entries,
  declared: entries.filter((e) => !undeclared.includes(e)).map((e) => e.id),
  ...over,
});
const text = (lines: readonly LetterLine[]) => lines.filter((l) => typeof l === "string").join("\n");

test("late December: the hours left, the days to 31 December, and a link to My CPE", () => {
  const r = reminder(state([...history(), logged("2026-03-01", 14), logged("2026-04-01", 2, { ethics: 2 })]), day("2026-12-25"), CPE);
  assert.ok(r);
  assert.equal(r.subject, "4 hours of CPE left for 2026");
  assert.match(text(r.lines), /You have 4 hours of structured CPE left for 2026\./);
  assert.match(text(r.lines), /closes for 2026 on 31 December, in 6 days\./);
  assert.doesNotMatch(text(r.lines), /ethics|MIA portal\. Enter/, "ethics is met and every entry is declared");
  assert.ok(r.lines.some((l) => typeof l === "object" && l.href === "https://cpe.example/ledger"));
});

test("an ethics shortfall is named, even when the 20 hours are met", () => {
  const r = reminder(state([...history(), logged("2026-03-01", 20)]), day("2026-12-01"), CPE);
  assert.ok(r);
  assert.equal(r.subject, "2 hours of CPE left for 2026");
  assert.match(text(r.lines), /All of it must be on ethics\./);
  const partly = reminder(state([...history(), logged("2026-03-01", 15)]), day("2026-12-01"), CPE);
  assert.match(text(partly?.lines ?? []), /You have 5 hours of structured CPE left for 2026\.\nAt least 2 hours of it must be on ethics\./, "the largest shortfall, not the sum");
});

test("an approved auditor hears what their 10 hours still need", () => {
  const r = reminder(state([...history(), logged("2026-03-01", 12, { tax: 12 }), logged("2026-04-01", 8, { ethics: 2, isqm: 6 })], [], { profile: { ...defaultProfile, approvedAuditor: true } }), day("2026-10-01"), CPE);
  assert.match(text(r?.lines ?? []), /approved company auditor, at least 2 hours of it must be on ISQM/);
});

test("not yet declared: a member who is covered is asked to declare before 31 December", () => {
  const entries = [...history(), logged("2026-03-01", 14), logged("2026-04-01", 2, { ethics: 2 }), logged("2026-05-01", 2), logged("2026-06-01", 2)];
  const r = reminder(state(entries, entries.slice(-3)), day("2026-12-15"), CPE);
  assert.ok(r);
  assert.equal(r.subject, "3 CPE entries to declare to MIA for 2026");
  assert.match(text(r.lines), /3 entries are not yet ticked as entered in the MIA portal/);
  assert.doesNotMatch(text(r.lines), /left for 2026/);
  assert.match(text(r.lines), /in 16 days/);
});

test("a covered member with everything declared gets no email", () => {
  const entries = [...history(), logged("2026-03-01", 18), logged("2026-04-01", 2, { ethics: 2 })];
  assert.equal(reminder(state(entries), day("2026-12-01"), CPE), null);
  assert.equal(reminder(state(entries, [entries[0]!]), day("2026-12-01"), CPE), null, "an entry from an earlier year is not this year's to declare");
});

test("a year that asks nothing sends nothing: not yet required, exempt, or short only across the rolling window", () => {
  const year = [logged("2026-03-01", 18), logged("2026-04-01", 2, { ethics: 2 })];
  assert.equal(reminder(state([], [], { profile: { ...defaultProfile, admitted: day("2026-07-01") } }), day("2026-12-01"), CPE), null);
  assert.equal(reminder(state([], [], { profile: { ...defaultProfile, exemptions: [{ year: 2026, scope: "full" }] } }), day("2026-12-01"), CPE), null);
  assert.equal(reminder(state(year), day("2026-12-01"), CPE), null, "60 of the rolling 120 hours is not this year's deadline");
});

test("on 31 December the portal closes today; on 30 December, tomorrow", () => {
  assert.match(text(reminder(state([logged("2026-03-01", 10)]), day("2026-12-31"), CPE)?.lines ?? []), /31 December, today\./);
  assert.match(text(reminder(state([logged("2026-03-01", 10)]), day("2026-12-30"), CPE)?.lines ?? []), /31 December, tomorrow\./);
});

test("each day belongs to the latest reminder day on or before it, and none before 1 October", () => {
  const of = (text: string) => occasionOf(parseMytDate(text)!);
  assert.equal(of("2026-09-30"), null);
  assert.equal(of("2026-10-01"), "2026-10-01");
  assert.equal(of("2026-11-30"), "2026-10-01");
  assert.equal(of("2026-12-01"), "2026-12-01");
  assert.equal(of("2026-12-14"), "2026-12-01");
  assert.equal(of("2026-12-31"), "2026-12-15");
});
