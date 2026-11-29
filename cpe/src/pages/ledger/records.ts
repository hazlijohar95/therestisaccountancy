import { useState } from "react";
import { api } from "../../api.ts";
import type { MytDate } from "../../domain/calendar.ts";
import { toCsv, type LedgerLine } from "../../domain/ledger.ts";
import { failure, toasts as toast } from "../../toasts.ts";

/** Saves every ledger line as a CSV file named for the day. */
export function downloadCsv(lines: readonly LedgerLine[], today: MytDate) {
  const url = URL.createObjectURL(new Blob([toCsv(lines)], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `my-cpe-${today}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Asks the club to email the member's report for a year, and says how it went. `sending` is true while it goes. */
export function useEmailReport(): { send: (year: number) => Promise<void>; sending: boolean } {
  const [sending, setSending] = useState(false);
  const send = async (year: number) => {
    setSending(true);
    try {
      const sent = await api("POST /api/report/email", { body: { year } });
      if (sent.sent) toast.add({ title: `${year} report emailed`, description: `Sent to ${sent.to.join(" and ")}.` });
      else failure("Not sent", "The email did not go. Try again in a moment.");
    } catch (e) {
      failure("Not sent", e instanceof Error ? e.message : "Try again.");
    } finally {
      setSending(false);
    }
  };
  return { send, sending };
}
