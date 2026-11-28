import type { Access } from './billing.ts';
import type { Member } from './club.ts';
import type { ClubIdentity, CpeLetter } from './cpe-contract.ts';
import { paidAccess } from './paths.ts';

export type { ClubIdentity } from './cpe-contract.ts';

/**
 * Who is signed in, for the CPE Worker at cpe.<domain>. CPE has no accounts of its own: it asks the club over a
 * Worker-to-Worker binding, forwarding the browser's cookie, and the club answers from the same session its pages use.
 * This is the signed-in member as CPE sees them, or null when nobody is signed in or their session has ended.
 */
export async function identify(member: Member | null, access: (memberId: number) => Access | Promise<Access>): Promise<ClubIdentity | null> {
  if (!member) return null;
  const paid = paidAccess(member.role, await access(member.id));
  return { id: member.id, name: member.name, email: member.email, role: member.role, paid };
}

/** The session cookie's name, shared by the club's sign-in and CPE's forwarded cookie header. */
export const SESSION_COOKIE = 'session';

/** The session token in a Cookie header, or null when there is none. */
export function sessionToken(cookie: string | null): string | null {
  for (const pair of (cookie ?? '').split(';')) {
    const [name, ...value] = pair.split('=');
    if (name?.trim() === SESSION_COOKIE) return value.join('=').trim() || null;
  }
  return null;
}

const fields = (v: unknown): Record<string, unknown> | null => (typeof v === 'object' && v !== null && !Array.isArray(v) ? Object.fromEntries(Object.entries(v)) : null);
const optionalText = (v: unknown) => v === undefined || typeof v === 'string';
const webLink = (v: unknown) => {
  if (typeof v !== 'string') return false;
  try {
    const { protocol } = new URL(v);
    return protocol === 'https:' || protocol === 'http:';
  } catch {
    return false;
  }
};
/** One address, and nothing that could add a second or reach a mail header. */
export const isEmailAddress = (v: unknown): v is string => typeof v === 'string' && v.length <= 254 && /^[^\s@,;<>"]+@[^\s@,;<>".]+(?:\.[^\s@,;<>".]+)+$/.test(v);
const MAX_ATTACHMENT_CHARS = 1_000_000;

/**
 * Whether what CPE asked the club to send has the shape of a letter: a one-line subject, lines of text or web links,
 * at most one copy address, and small attachments. CPE builds it, but it crossed a Worker boundary, so it is checked.
 */
export function isCpeLetter(v: unknown): v is CpeLetter {
  const o = fields(v);
  if (!o || typeof o.subject !== 'string' || !o.subject.trim() || o.subject.length > 200 || /[\r\n]/.test(o.subject)) return false;
  if (!Array.isArray(o.lines) || o.lines.length > 500) return false;
  const lineOk = (line: unknown) => {
    if (typeof line === 'string') return line.length <= 5000;
    const l = fields(line);
    return l !== null && webLink(l.href) && optionalText(l.label) && optionalText(l.text);
  };
  if (!o.lines.every(lineOk)) return false;
  if (!(o.cc === undefined || o.cc === null || isEmailAddress(o.cc))) return false;
  if (!(o.list === undefined || o.list === 'cpe')) return false;
  if (o.attachments === undefined) return true;
  if (!Array.isArray(o.attachments) || o.attachments.length > 3) return false;
  return o.attachments.every((a) => {
    const f = fields(a);
    return f !== null && typeof f.filename === 'string' && /^[\w.-]{1,100}$/.test(f.filename) && typeof f.type === 'string' && f.type.length <= 100 && typeof f.content === 'string' && f.content.length <= MAX_ATTACHMENT_CHARS;
  });
}
