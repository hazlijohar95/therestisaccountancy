import { env } from 'cloudflare:workers';
import { getRequestHeader } from '@tanstack/react-start/server';
import { checkToken } from '../../../src/server/bot-check.ts';
import { withStore } from './store.server.ts';

/** True when the form's token shows a person sent it. A check that cannot run refuses, and the admins hear of it once a day. */
export async function fromPerson(token: string | undefined): Promise<boolean> {
  const verdict = await checkToken(token, { secret: env.TURNSTILE_SECRET, address: getRequestHeader('cf-connecting-ip') ?? null, fetch: (url, init) => fetch(url, init) });
  if (verdict.kind === 'broken') {
    const detail = `The bot check on the join and newsletter forms could not run, so posts are being refused: ${verdict.detail}`;
    console.error(`[bot-check] ${detail}`);
    await withStore((store) => store.incidents.recordOnce('bot-check', detail));
  }
  return verdict.kind === 'passed';
}
