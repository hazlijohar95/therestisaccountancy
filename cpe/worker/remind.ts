import type { MytDate } from "../src/domain/calendar.ts";
import type { AppState } from "../src/domain/progress.ts";
import { occasionOf, reminder } from "../src/domain/reminders.ts";
import type { CpeLetter, MailResult } from "./identity.ts";

/** What a reminder needs of one member's learner store. Each call may be a round trip to the object. */
export interface Reminded {
  snapshot(): Promise<Pick<AppState, "certificates" | "logged" | "declared" | "profile">>;
  claimReminder(on: MytDate): Promise<boolean>;
  releaseReminder(on: MytDate): Promise<void>;
}

export type Outcome = MailResult | "nothing-to-say" | "already-sent" | "error";

/**
 * One member's reminder for `today`, on behalf of `occasion`, the reminder day it belongs to. The occasion is claimed
 * before the club sends, so two runs never both send, and handed back when the send fails, so a later run on any day
 * before the next occasion tries again. A member who stopped the list keeps the claim: asking again would get the same answer. Reminders carry no copy to the member's cc: the one-click stop in them is the member's.
 */
export async function remindOne(learner: Reminded, memberId: number, mail: (memberId: number, letter: CpeLetter) => Promise<MailResult>, today: MytDate, occasion: MytDate, cpeUrl: string): Promise<Outcome> {
  const letter = reminder(await learner.snapshot(), today, cpeUrl);
  if (!letter) return "nothing-to-say";
  if (!(await learner.claimReminder(occasion))) return "already-sent";
  let result: MailResult = "failed";
  try {
    result = await mail(memberId, { ...letter, list: "cpe" });
  } finally {
    if (result === "failed") await learner.releaseReminder(occasion);
  }
  return result;
}

/** Walks the roster one member at a time. One member's failure is counted and logged, and never stops the rest. */
export async function remindAll(
  roster: readonly number[],
  open: (memberId: number) => Promise<Reminded & Disposable>,
  mail: (memberId: number, letter: CpeLetter) => Promise<MailResult>,
  today: MytDate,
  cpeUrl: string,
  warn: (message: string) => void = console.error,
): Promise<Record<Outcome, number>> {
  const occasion = occasionOf(today);
  const tally: Record<Outcome, number> = { sent: 0, stopped: 0, "no-member": 0, failed: 0, "nothing-to-say": 0, "already-sent": 0, error: 0 };
  if (!occasion) return tally;
  for (const memberId of roster) {
    try {
      using learner = await open(memberId);
      tally[await remindOne(learner, memberId, mail, today, occasion, cpeUrl)]++;
    } catch (error) {
      tally.error++;
      warn(`The ${occasion} CPE reminder for member ${memberId} failed: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return tally;
}
