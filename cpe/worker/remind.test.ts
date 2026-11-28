import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMytDate, type MytDate } from "../src/domain/calendar.ts";
import { createCatalogue } from "./catalogue.ts";
import type { CpeLetter, MailResult } from "./identity.ts";
import { createLearner, type Learner } from "./learner.ts";
import { memoryDb } from "./node-db.ts";
import { remindAll, type Reminded } from "./remind.ts";

const day = (text: string): MytDate => {
  const parsed = parseMytDate(text);
  if (!parsed) throw new Error(`Not a day: ${text}`);
  return parsed;
};
const DEC_1 = day("2026-12-01");

/** Learner stores by member id, opened the way the Worker opens a Durable Object: async, and disposed after use. */
function members() {
  const stores = new Map<number, Learner>();
  const add = (memberId: number, hours: number) => {
    const learner = createLearner(memoryDb());
    for (const year of [2024, 2025]) learner.log({ date: day(`${year}-05-01`), title: "Seminar", organiser: "MIA", activity: "course", minutes: 2400, tags: {} });
    if (hours > 0) learner.log({ date: day("2026-05-01"), title: "Seminar", organiser: "MIA", activity: "course", minutes: hours * 60, tags: { ethics: 120 } }, true);
    learner.setSettings({ company: null, cc: "admin@firm.com.my" });
    stores.set(memberId, learner);
    return learner;
  };
  const open = async (memberId: number): Promise<Reminded & Disposable> => {
    const l = stores.get(memberId);
    if (!l) throw new Error(`no learner ${memberId}`);
    return {
      snapshot: async () => l.snapshot(),
      claimReminder: async (on) => l.claimReminder(on),
      releaseReminder: async (on) => l.releaseReminder(on),
      [Symbol.dispose]: () => {},
    };
  };
  return { add, open };
}

/** A club that answers each send with the next result given, then "sent", and keeps what it was asked to send. */
function club(...results: (MailResult | Error)[]) {
  const letters: { memberId: number; letter: CpeLetter }[] = [];
  const mail = async (memberId: number, letter: CpeLetter): Promise<MailResult> => {
    letters.push({ memberId, letter });
    const next = results.shift() ?? "sent";
    if (next instanceof Error) throw next;
    return next;
  };
  return { letters, mail };
}

const quiet = () => {};

test("a member who is short gets one reminder a day on the CPE list, with no copy to their cc", async () => {
  const m = members();
  m.add(1, 16);
  m.add(2, 20);
  const c = club();
  const first = await remindAll([1, 2], m.open, c.mail, DEC_1, "https://cpe.example", quiet);
  assert.equal(first.sent, 1);
  assert.equal(first["nothing-to-say"], 1, "a covered member with everything declared hears nothing");
  assert.deepEqual(c.letters.map((l) => l.memberId), [1]);
  assert.equal(c.letters[0]?.letter.list, "cpe");
  assert.equal(c.letters[0]?.letter.cc, undefined, "the one-click stop in a reminder is the member's own");
  assert.equal(c.letters[0]?.letter.subject, "4 hours of CPE left for 2026");

  const again = await remindAll([1, 2], m.open, c.mail, DEC_1, "https://cpe.example", quiet);
  assert.equal(again["already-sent"], 1, "a rerun the same day sends nothing twice");
  assert.equal(c.letters.length, 1);
  assert.equal((await remindAll([1], m.open, c.mail, day("2026-12-15"), "https://cpe.example", quiet)).sent, 1, "the next reminder day sends again");
});

test("a send that fails is not recorded, so a rerun tries it again, and one member's error never stops the rest", async () => {
  const m = members();
  m.add(1, 16);
  m.add(2, 10);
  m.add(3, 12);
  const warnings: string[] = [];
  const c = club("failed", new Error("binding down"));
  const first = await remindAll([1, 2, 3, 4], m.open, c.mail, DEC_1, "https://cpe.example", (w) => warnings.push(w));
  assert.deepEqual([first.failed, first.error, first.sent], [1, 2, 1], "member 4 has no store: an error, like member 2's thrown send");
  assert.equal(warnings.length, 2);
  const rerun = await remindAll([1, 2, 3], m.open, c.mail, DEC_1, "https://cpe.example", quiet);
  assert.deepEqual([rerun.sent, rerun["already-sent"]], [2, 1], "the two that failed go now; the one that went does not go again");
});

test("a member who stopped the CPE list is not asked again the same day", async () => {
  const m = members();
  m.add(1, 16);
  const c = club("stopped");
  assert.equal((await remindAll([1], m.open, c.mail, DEC_1, "https://cpe.example", quiet)).stopped, 1);
  assert.equal((await remindAll([1], m.open, c.mail, DEC_1, "https://cpe.example", quiet))["already-sent"], 1);
  assert.equal(c.letters.length, 1);
});

test("the roster lists each member who opened CPE once, however often they come back", () => {
  let clock = Date.parse("2026-11-26T10:00:00Z");
  const catalogue = createCatalogue(memoryDb(), () => new Date(clock));
  catalogue.seen(7);
  catalogue.seen(3);
  clock += 86_400_000;
  catalogue.seen(7);
  assert.deepEqual(catalogue.roster(), [3, 7]);
});

test("a rerun on a later day finishes the occasion: it reaches only members the first run missed", async () => {
  const m = members();
  m.add(1, 16);
  m.add(2, 10);
  const c = club("failed");
  await remindAll([1, 2], m.open, c.mail, DEC_1, "https://cpe.example", quiet);
  const later = await remindAll([1, 2], m.open, c.mail, day("2026-12-03"), "https://cpe.example", quiet);
  assert.deepEqual([later.sent, later["already-sent"]], [1, 1], "the member reminded on 1 December is not reminded again on the 3rd");
});

test("before 1 October there is no occasion, so nobody is reminded", async () => {
  const m = members();
  m.add(1, 0);
  const c = club();
  const run = await remindAll([1], m.open, c.mail, day("2026-09-30"), "https://cpe.example", quiet);
  assert.equal(c.letters.length, 0);
  assert.equal(Object.values(run).reduce((a, b) => a + b, 0), 0);
});
