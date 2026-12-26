import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkToken } from './bot-check.ts';

const cloudflare = (answer: () => Promise<Response>) => {
  const sent: string[] = [];
  const fetch = (_url: string, init: RequestInit) => {
    sent.push(String(init.body));
    return answer();
  };
  return { sent, checker: { secret: 's', address: '203.0.113.7', fetch } };
};
const says = (body: unknown) => async () => Response.json(body);

test('a token Cloudflare accepts passes, checked against the address it came from', async () => {
  const { sent, checker } = cloudflare(says({ success: true, 'error-codes': [] }));
  assert.deepEqual(await checkToken('token', checker), { kind: 'passed' });
  assert.deepEqual(sent, [JSON.stringify({ secret: 's', response: 'token', remoteip: '203.0.113.7' })]);
});

test('a post without a token is refused without asking Cloudflare', async () => {
  const { sent, checker } = cloudflare(says({ success: true }));
  assert.deepEqual(await checkToken(undefined, checker), { kind: 'refused' });
  assert.deepEqual(await checkToken('', checker), { kind: 'refused' });
  assert.deepEqual(sent, []);
});

test('a made-up or already used token is refused', async () => {
  for (const code of ['invalid-input-response', 'timeout-or-duplicate']) {
    const { checker } = cloudflare(says({ success: false, 'error-codes': [code] }));
    assert.deepEqual(await checkToken('token', checker), { kind: 'refused' }, code);
  }
});

test('a wrong secret, a strange answer or no answer is a fault of ours, and never a pass', async () => {
  const wrongSecret = cloudflare(says({ success: false, 'error-codes': ['invalid-input-secret'] }));
  assert.deepEqual(await checkToken('token', wrongSecret.checker), { kind: 'broken', detail: 'invalid-input-secret' });
  const strange = cloudflare(async () => new Response('<html>'));
  assert.equal((await checkToken('token', strange.checker)).kind, 'broken');
  const down = cloudflare(() => Promise.reject(new Error('offline')));
  assert.deepEqual(await checkToken('token', down.checker), { kind: 'broken', detail: 'offline' });
});
