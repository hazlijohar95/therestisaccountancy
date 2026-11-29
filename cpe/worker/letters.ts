/*
 * The emails a member asks CPE for: a certificate, and a year's record. The club sends them, to the member's own
 * address, with its greeting and template; CPE only writes what they say. Every link is built on CPE's own address,
 * never on a request's Host header.
 */
import { formatDay, mytDate, yearOf, type MytDate } from "../src/domain/calendar.ts";
import { checkName, entriesOf, ethicsMinutes, headline, hours, toCsv } from "../src/domain/ledger.ts";
import { activities, evaluate } from "../src/domain/mia.ts";
import type { AppState, Certificate } from "../src/domain/progress.ts";
import { isSample, SAMPLE_STATEMENT } from "../src/domain/facts.ts";
import { itemOf } from "../src/domain/subjects.ts";
import type { CpeLetter, CpeLine } from "./identity.ts";

const at = (cpeUrl: string, path: string) => new URL(path, cpeUrl).href;

/** "MIA membership no. 12345, Lim & Co": who a record belongs to, as far as the member has told us. */
const whose = (miaNumber: string | null, company: string | null): CpeLine[] => {
  const parts = [miaNumber ? `MIA membership no. ${miaNumber}` : "", company ?? ""].filter(Boolean);
  return parts.length ? [`${parts.join(", ")}.`] : [];
};

/** Subjects stay on one short line, whatever the course title's length. */
const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

/** Entries listed in the body of a report. The attached spreadsheet always has every one. */
const LISTED = 100;

/**
 * A certificate, with what an auditor checks and the public address that confirms it. It is the one letter the member's
 * copy address receives: every line of it is the certificate's own record, so the copy cannot carry text of the member's choosing.
 */
export function certificateLetter(cert: Certificate, cc: string | null, cpeUrl: string): CpeLetter {
  const ethics = cert.tags.ethics ?? 0;
  return {
    subject: `Your CPE certificate: ${clip(cert.title, 150)}`,
    cc,
    lines: [
      `Here is your certificate for ${cert.title}, from ${cert.provider}.`,
      `Issued to ${cert.name}.`,
      ...whose(cert.miaNumber, cert.company),
      `Completed on ${formatDay(mytDate(new Date(cert.issuedAt)))}, Malaysian time, with ${cert.correct} of ${cert.total} in the assessment.`,
      isSample(cert.courseId)
        ? SAMPLE_STATEMENT
        : `Credit: ${hours(Math.round(cert.credits * 60))} hours${ethics > 0 ? `, of which ${ethics} minutes on ethics` : ""}. Appendix V ${itemOf("online-course")}, online learning, assessed.`,
      { href: at(cpeUrl, `/certificate/${cert.id}`), label: "Open the certificate" },
      "Sign in to save it as a PDF. Anyone can check it on the public register:",
      { href: at(cpeUrl, `/verify/${cert.id}`) },
      `Certificate ID ${cert.id}.`,
    ],
  };
}

/**
 * A year's CPE as My CPE shows it: the one answer, each check, the entries, and every entry as a spreadsheet. It goes to
 * the member only: entry titles are the member's own words, and a copy would let anyone send them to any address.
 */
export function reportLetter(state: Pick<AppState, "learner" | "certificates" | "logged" | "declared" | "profile" | "settings">, year: number, today: MytDate, cpeUrl: string): CpeLetter {
  const lines = entriesOf(state);
  const standing = evaluate(lines, state.profile, year);
  const answer = headline(standing, year, today);
  const inYear = lines.filter((l) => yearOf(l.date) === year);
  const checks: CpeLine[] =
    standing.status === "required" ? standing.checks.map((c) => `${checkName(c, year)}: ${hours(c.have)} of ${hours(c.need)} hours${c.have >= c.need ? ", met" : ""}.`) : [];
  const entries: CpeLine[] = inYear.length
    ? [
        `Entries in ${year}:`,
        ...inYear.slice(0, LISTED).map((l) => {
          const ethics = ethicsMinutes(l);
          const kind = activities[l.activity].kind === "structured" ? `structured${l.declaredToMia ? ", in the MIA portal" : ", not yet in the MIA portal"}` : "unstructured";
          return `${formatDay(l.date, "short")}: ${l.title}, ${l.organiser}. ${hours(l.minutes)} h${ethics > 0 ? `, ${hours(ethics)} h ethics` : ""}, ${kind}.`;
        }),
        ...(inYear.length > LISTED ? [`And ${inYear.length - LISTED} more, in the spreadsheet attached.`] : []),
      ]
    : [`No entries in ${year}.`];
  return {
    subject: `Your CPE record for ${year}`,
    lines: [
      `Your CPE record for ${year}, as My CPE showed it on ${formatDay(today)}.`,
      ...whose(state.profile.miaNumber, state.settings.company),
      `${answer.title}.${answer.deadline ? ` ${answer.deadline}.` : ""}`,
      ...answer.notes,
      ...checks,
      ...entries,
      ...(inYear.length ? ["The spreadsheet attached lists each entry with the fields MIA's portal and a CPE audit ask for."] : []),
      { href: at(cpeUrl, "/ledger"), label: "Open My CPE" },
    ],
    ...(inYear.length ? { attachments: [{ filename: `cpe-${year}.csv`, type: "text/csv; charset=utf-8", content: toCsv(inYear) }] } : {}),
  };
}

/** Every address a letter goes to: the member's own, and the copy unless it is the same address. The club applies the same rule. */
export const recipients = (own: string, cc: string | null): string[] => (cc && cc.toLowerCase() !== own.toLowerCase() ? [own, cc] : [own]);
