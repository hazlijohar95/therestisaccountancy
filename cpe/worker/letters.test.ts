import assert from "node:assert/strict";
import { test } from "node:test";
import { parseMytDate, type MytDate } from "../src/domain/calendar.ts";
import { defaultProfile, emptyState, type AppState, type Certificate, type LoggedEntry } from "../src/domain/progress.ts";
import type { CpeLine } from "./identity.ts";
import { certificateLetter, recipients, reportLetter } from "./letters.ts";

const day = (text: string): MytDate => {
  const parsed = parseMytDate(text);
  if (!parsed) throw new Error(`Not a day: ${text}`);
  return parsed;
};
const CPE = "https://cpe.example";
const text = (lines: readonly CpeLine[]) => lines.filter((l) => typeof l === "string").join("\n");
const links = (lines: readonly CpeLine[]) => lines.flatMap((l) => (typeof l === "string" ? [] : [l.href]));

const certificate: Certificate = {
  id: "TRIA-FT-20261231-ABCDEFGHJK",
  courseId: "independence-in-practice",
  version: 1,
  issuedAt: "2026-12-31T16:30:00Z",
  name: "Aina Rahman",
  correct: 4,
  total: 5,
  title: "Five threats",
  provider: "Stick to Accounting",
  field: "Ethics",
  level: "Basic",
  credits: 1.5,
  tags: { ethics: 30, "auditing-standards": 60 },
  miaNumber: "CA 12345",
  company: "Lim & Co",
};

test("a certificate email gives the course, credit, ethics minutes, the Malaysian completion day and the score, and links to both pages", () => {
  const letter = certificateLetter(certificate, "admin@limco.com.my", CPE);
  assert.equal(letter.subject, "Your CPE certificate: Five threats");
  assert.equal(letter.cc, "admin@limco.com.my");
  assert.equal(letter.list, undefined, "the member asked for it: no list can stop it");
  const words = text(letter.lines);
  assert.match(words, /Completed on 1 January 2027, Malaysian time, with 4 of 5 in the assessment\./, "00:30 on 1 January in Malaysia is 2027");
  assert.match(words, /Credit: 1\.5 hours, of which 30 minutes on ethics\./);
  assert.match(words, /MIA membership no\. CA 12345, Lim & Co\./);
  assert.deepEqual(links(letter.lines), [`${CPE}/certificate/${certificate.id}`, `${CPE}/verify/${certificate.id}`]);
  assert.doesNotMatch(text(certificateLetter({ ...certificate, tags: { tax: 90 }, miaNumber: null, company: null }, null, CPE).lines), /ethics|MIA membership/);
});

test("a sample course's certificate email says its credit does not count, and claims no Appendix V credit", () => {
  const words = text(certificateLetter({ ...certificate, courseId: "five-threats" }, null, CPE).lines);
  assert.match(words, /does not count towards MIA CPE/);
  assert.doesNotMatch(words, /Credit:|Appendix V/);
});

let next = 0;
const logged = (date: string, hours: number, ethics = 0): LoggedEntry => ({
  id: `l${++next}`,
  date: day(date),
  title: `Seminar ${next}`,
  organiser: "MICPA",
  activity: "course",
  minutes: hours * 60,
  tags: ethics ? { ethics: ethics * 60 } : {},
  source: "self-reported",
});

test("a report email says the year's standing as My CPE does, lists its entries, and attaches only that year's", () => {
  const entries = [logged("2025-05-01", 40), logged("2026-03-01", 14), logged("2026-04-01", 2, 2)];
  const state: AppState = { ...emptyState, learner: "Aina", logged: entries, declared: [entries[1]!.id], profile: { ...defaultProfile, miaNumber: "CA 12345" }, settings: { company: "Lim & Co", cc: "admin@limco.com.my" } };
  const letter = reportLetter(state, 2026, day("2026-12-25"), CPE);
  assert.equal(letter.subject, "Your CPE record for 2026");
  assert.equal(letter.cc, undefined, "a report carries the member's own words, so it never goes to the copy address");
  const words = text(letter.lines);
  assert.match(words, /as My CPE showed it on 25 December 2026\./);
  assert.match(words, /MIA membership no\. CA 12345, Lim & Co\./);
  assert.match(words, /^4 hours left\. 6 days to 31 December\.$/m);
  assert.match(words, /Structured learning in 2026: 16 of 20 hours\./);
  assert.match(words, /Ethics, within those hours: 2 of 2 hours, met\./);
  assert.match(words, /1 Mar 2026: Seminar \d+, MICPA\. 14 h, structured, in the MIA portal\./);
  assert.match(words, /1 Apr 2026: Seminar \d+, MICPA\. 2 h, 2 h ethics, structured, not yet in the MIA portal\./);
  assert.doesNotMatch(words, /2025:/, "another year's entries stay out");
  const [csv, ...more] = letter.attachments ?? [];
  assert.deepEqual(more, []);
  assert.equal(csv?.filename, "cpe-2026.csv");
  assert.equal(csv?.content.split("\n").length, 3, "a header and the year's two entries");
  assert.deepEqual(links(letter.lines), [`${CPE}/ledger`]);
});

test("a report for a year with no entries says so and attaches nothing", () => {
  const letter = reportLetter({ ...emptyState, learner: "Aina" }, 2026, day("2026-12-25"), CPE);
  assert.match(text(letter.lines), /No entries in 2026\./);
  assert.equal(letter.attachments, undefined);
});

test("a copy goes to the cc unless it is the member's own address", () => {
  assert.deepEqual(recipients("aina@firm.com.my", "admin@firm.com.my"), ["aina@firm.com.my", "admin@firm.com.my"]);
  assert.deepEqual(recipients("aina@firm.com.my", "Aina@Firm.com.my"), ["aina@firm.com.my"]);
  assert.deepEqual(recipients("aina@firm.com.my", null), ["aina@firm.com.my"]);
});

test("a long course title still makes a one-line subject the club accepts", () => {
  const letter = certificateLetter({ ...certificate, title: "T".repeat(200) }, null, CPE);
  assert.ok(letter.subject.length <= 200, `${letter.subject.length} characters`);
  assert.ok(letter.subject.endsWith("…"));
});

test("a report lists at most 100 entries and points to the spreadsheet for the rest", () => {
  const entries = Array.from({ length: 130 }, (_, i) => logged(`2026-0${1 + (i % 9)}-0${1 + (i % 9)}`, 1));
  const letter = reportLetter({ ...emptyState, logged: entries }, 2026, day("2026-12-25"), CPE);
  assert.match(text(letter.lines), /And 30 more, in the spreadsheet attached\./);
  assert.equal(letter.attachments?.[0]?.content.trim().split("\n").length, 131, "the spreadsheet has every entry and its header");
});
