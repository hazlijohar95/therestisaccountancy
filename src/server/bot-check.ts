import { z } from 'zod';

/** The field Turnstile adds to a form it guards. */
export const TOKEN_FIELD = 'cf-turnstile-response';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const TIMEOUT_MS = 5000;

/** What Cloudflare answers about a visitor's token. The rest of its codes mean the setup is wrong or it is down. */
const VISITOR_CODES: readonly string[] = ['missing-input-response', 'invalid-input-response', 'timeout-or-duplicate'];
const answer = z.object({ success: z.boolean(), 'error-codes': z.array(z.string()).default([]) });

/** 'broken' is ours to fix, not the visitor's: no secret, a wrong one, or Cloudflare out of reach. */
export type Verdict = { readonly kind: 'passed' } | { readonly kind: 'refused' } | { readonly kind: 'broken'; readonly detail: string };

export interface Checker {
  readonly secret: string;
  /** Where the post came from, which Cloudflare weighs against where the token was made. */
  readonly address: string | null;
  readonly fetch: (url: string, init: RequestInit) => Promise<Response>;
}

/** Whether a form's token shows that a person sent it. */
export async function checkToken(token: string | undefined, { secret, address, fetch }: Checker): Promise<Verdict> {
  if (!token) return { kind: 'refused' };
  try {
    const response = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret, response: token, ...(address && { remoteip: address }) }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const { success, 'error-codes': codes } = answer.parse(await response.json());
    if (success) return { kind: 'passed' };
    const ours = codes.filter((code) => !VISITOR_CODES.includes(code));
    return ours.length ? { kind: 'broken', detail: ours.join(', ') } : { kind: 'refused' };
  } catch (error) {
    return { kind: 'broken', detail: error instanceof Error ? error.message : String(error) };
  }
}
