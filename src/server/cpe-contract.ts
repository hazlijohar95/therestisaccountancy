/**
 * The contract between the club and the CPE Worker (cpe/), imported by both sides so neither can change it alone. CPE
 * calls the club's CpeIdentity entrypoint (app/src/server.ts) over a service binding, forwarding the browser's cookie.
 * Types only and one guard: no imports, so CPE's build pulls in nothing else from the club.
 */

export interface ClubIdentity {
  readonly id: number;
  readonly name: string;
  readonly email: string;
  readonly role: 'member' | 'admin';
  /** May use what membership pays for: an admin always, a member while paid or in grace. */
  readonly paid: boolean;
}

/** A paragraph, or a link CPE built: shaped like the club's Letter lines, which CPE cannot import. */
export type CpeLine = string | { readonly href: string; readonly label?: string; readonly text?: string };

/** An email CPE asks the club to send to one member. The club picks the address, the sender and the template. */
export interface CpeLetter {
  readonly subject: string;
  readonly lines: readonly CpeLine[];
  /** One more address that gets a copy: the member's own choice in their CPE settings. */
  readonly cc?: string | null;
  readonly attachments?: readonly { readonly filename: string; readonly type: string; readonly content: string }[];
  /** Set for email the member did not ask for just now. The club sends it only if they have not stopped that list, with a one-click stop. */
  readonly list?: 'cpe';
}

export type MailResult = 'sent' | 'stopped' | 'no-member' | 'failed';

/** The club's CpeIdentity entrypoint, as CPE calls it. */
export interface ClubBinding {
  /** The signed-in member, or null when nobody is signed in or their session has ended. */
  member(cookie: string | null): Promise<ClubIdentity | null>;
  /** Sends a letter to the member's own email address. Only CPE reaches this, over its service binding. */
  mail(memberId: number, letter: CpeLetter): Promise<MailResult>;
}

/** What crossed the binding is an identity: the club's answer is checked, not trusted, on the CPE side. */
export const isIdentity = (v: unknown): v is ClubIdentity => {
  if (typeof v !== 'object' || v === null) return false;
  const o = Object.fromEntries(Object.entries(v));
  return typeof o.id === 'number' && typeof o.name === 'string' && typeof o.email === 'string' && (o.role === 'member' || o.role === 'admin') && typeof o.paid === 'boolean';
};
