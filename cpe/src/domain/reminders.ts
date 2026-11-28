/*
 * The deadline reminder: what a member is told before MIA's portal closes for the year on 31 December. It is written
 * from the same standing the ledger shows, so the email and the page never disagree.
 */
import { daysToYearEnd, parseMytDate, yearOf, type MytDate } from "./calendar.ts";
import { entriesOf, span, yearShort } from "./ledger.ts";
import { evaluate } from "./mia.ts";
import type { AppState } from "./progress.ts";

/** A paragraph, or a link: the shape of the lines the club's letters take. */
export type LetterLine = string | { readonly href: string; readonly label?: string; readonly text?: string };

export interface Reminder {
  readonly subject: string;
  readonly lines: readonly LetterLine[];
}

const count = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

/**
 * The reminder for `today`, or null when there is nothing to remind about: the year is covered and every entry is in
 * the MIA portal, or the year asks nothing of the member. A shortfall only in the rolling window is not this year's
 * deadline, so on its own it sends nothing.
 */
export function reminder(state: Pick<AppState, "certificates" | "logged" | "declared" | "profile">, today: MytDate, cpeUrl: string): Reminder | null {
  const year = yearOf(today);
  const standing = evaluate(entriesOf(state), state.profile, year);
  if (standing.status !== "required") return null;
  const { left, ethics, auditor } = yearShort(standing.checks);
  const undeclared = standing.undeclared.length;
  if (left === 0 && undeclared === 0) return null;

  const days = daysToYearEnd(today);
  const when = days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
  const short: LetterLine[] =
    left === 0
      ? []
      : [
          `You have ${span(left)} of structured CPE left for ${year}.`,
          ...(ethics === left ? ["All of it must be on ethics."] : ethics > 0 ? [`At least ${span(ethics)} of it must be on ethics.`] : []),
          ...(auditor > 0 ? [`As an approved company auditor, at least ${span(auditor)} of it must be on ISQM, auditing or accounting standards, or ethics.`] : []),
        ];
  const declare: LetterLine[] =
    undeclared === 0
      ? []
      : [`${count(undeclared, "entry is", "entries are")} not yet ticked as entered in the MIA portal. Enter ${undeclared === 1 ? "it" : "them"} there, then make your CPE declaration.`];

  return {
    subject: left > 0 ? `${span(left)} of CPE left for ${year}` : `${count(undeclared, "CPE entry", "CPE entries")} to declare to MIA for ${year}`,
    lines: [
      ...short,
      ...declare,
      `MIA's portal closes for ${year} on 31 December, ${when}.`,
      { href: new URL("/ledger", cpeUrl).href, label: "Open My CPE" },
      `You're getting this because your ${year} CPE is not finished. Reminders go out on 1 October, 1 December and 15 December, and only while something is left to do.`,
    ],
  };
}

/** The days reminders go out, as month and day: 1 October, 1 December and 15 December. cloudflare.config.ts schedules the same. */
export const OCCASIONS: readonly (readonly [month: number, day: number])[] = [[10, 1], [12, 1], [12, 15]];

/**
 * The reminder occasion `today` belongs to: the latest of the year's reminder days on or before it, or null before the
 * first. A member is reminded once per occasion, so a run on a later day finishes that occasion instead of starting over.
 */
export function occasionOf(today: MytDate): MytDate | null {
  const [y, m, d] = today.split("-").map(Number) as [number, number, number];
  const past = OCCASIONS.filter(([om, od]) => om < m || (om === m && od <= d));
  const last = past.at(-1);
  return last ? parseMytDate(`${y}-${String(last[0]).padStart(2, "0")}-${String(last[1]).padStart(2, "0")}`) : null;
}
