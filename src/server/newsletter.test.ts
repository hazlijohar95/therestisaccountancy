import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CONFIRM_DAYS, CONFIRM_RESEND_GAP_MS, CONFIRMS_PER_DAY, createNewsletter } from './newsletter.ts';
import { openDatabase } from './node-db.ts';

const DAY_MS = 86_400_000;

const world = () => {
  let clock = new Date('2026-11-24T10:00:00Z');
  const newsletter = createNewsletter(openDatabase(':memory:'), () => clock);
  /** The link a sign-up is sent, or null when no letter goes. */
  const subscribe = (email: string, source: string) => {
    const asked = newsletter.subscribe(email, source);
    assert.ok(asked.ok, 'the day has letters left');
    return asked.value;
  };
  return { newsletter, subscribe, later: (ms: number) => (clock = new Date(clock.getTime() + ms)) };
};

test('a new address gets a link and is not sent the newsletter until it confirms', () => {
  const { newsletter, subscribe } = world();
  const link = subscribe('aina@firm.com.my', 'footer');
  assert.ok(link);
  assert.equal(link.email, 'aina@firm.com.my');
  assert.equal(link.expiresAt, '2026-12-01T10:00:00Z');
  assert.deepEqual(newsletter.readers(), []);

  assert.deepEqual(newsletter.confirm(link.token), { ok: true, value: { email: 'aina@firm.com.my' } });
  assert.deepEqual(newsletter.readers().map((r) => r.email), ['aina@firm.com.my']);
});

test('asking again while pending resends a link at most once every few minutes, and only the newest works', () => {
  const { newsletter, subscribe, later } = world();
  const first = subscribe('aina@firm.com.my', 'footer');
  assert.ok(first);
  assert.equal(subscribe('aina@firm.com.my', 'home'), null, 'too soon for another letter');

  later(CONFIRM_RESEND_GAP_MS + 1);
  const second = subscribe('Aina@Firm.com.my', 'home');
  assert.ok(second, 'the address is matched without regard to case');
  assert.deepEqual(newsletter.confirm(first.token), { ok: false, reason: 'unknown' }, 'the replaced link stops working');
  assert.equal(newsletter.confirm(second.token).ok, true);
});

test('a confirmed address gets no letter, and confirming twice still succeeds', () => {
  const { newsletter, subscribe, later } = world();
  const link = subscribe('aina@firm.com.my', 'footer');
  assert.ok(link);
  assert.equal(newsletter.confirm(link.token).ok, true);
  later(CONFIRM_RESEND_GAP_MS + 1);
  assert.equal(subscribe('aina@firm.com.my', 'home'), null);
  later(CONFIRM_DAYS * DAY_MS);
  assert.equal(newsletter.confirm(link.token).ok, true, 'a second click, even late, lands on the thank-you');
  assert.equal(newsletter.readers().length, 1);
});

test('a link past its window is refused as expired, and an unknown one as unknown', () => {
  const { newsletter, subscribe, later } = world();
  const link = subscribe('aina@firm.com.my', 'footer');
  assert.ok(link);
  later(CONFIRM_DAYS * DAY_MS);
  assert.deepEqual(newsletter.confirm(link.token), { ok: false, reason: 'expired' });
  assert.deepEqual(newsletter.confirm('not-a-token'), { ok: false, reason: 'unknown' });
  assert.deepEqual(newsletter.readers(), []);
});

test('unsubscribing takes the address off the list, retires its link, and a new sign-up starts over', () => {
  const { newsletter, subscribe, later } = world();
  const link = subscribe('aina@firm.com.my', 'footer');
  assert.ok(link);
  newsletter.confirm(link.token);
  const [reader] = newsletter.readers();
  assert.ok(reader);

  assert.equal(newsletter.unsubscribe(reader.key), true);
  assert.equal(newsletter.unsubscribe(reader.key), true, 'a second click is harmless');
  assert.equal(newsletter.unsubscribe('nobody'), false);
  assert.deepEqual(newsletter.readers(), []);
  assert.deepEqual(newsletter.confirm(link.token), { ok: false, reason: 'unknown' }, 'the old link cannot put them back');

  later(1000);
  const again = subscribe('aina@firm.com.my', 'newsletter');
  assert.ok(again, 'an unsubscribed address can sign up again straight away');
  assert.deepEqual(newsletter.readers(), [], 'and is pending until it confirms');
  newsletter.confirm(again.token);
  assert.deepEqual(newsletter.readers(), [reader], 'with the same unsubscribe key');
});

test('a flood of sign-ups stops at the day\'s allowance, and says the same to every address', () => {
  const { newsletter, subscribe, later } = world();
  const reader = subscribe('reader@firm.com.my', 'footer');
  assert.ok(reader);
  newsletter.confirm(reader.token);
  for (let n = 1; n < CONFIRMS_PER_DAY; n++) assert.ok(subscribe(`person${n}@example.com`, 'footer'));

  assert.deepEqual(newsletter.subscribe('one-more@example.com', 'footer'), { ok: false, reason: 'full' });
  assert.deepEqual(newsletter.subscribe('reader@firm.com.my', 'footer'), { ok: false, reason: 'full' }, 'a confirmed address is not given away');

  later(DAY_MS);
  assert.ok(subscribe('one-more@example.com', 'footer'), 'a day later there is room again');
});

test('letters sent again to one address count towards the allowance', () => {
  const { newsletter, subscribe, later } = world();
  for (let n = 0; n < CONFIRMS_PER_DAY; n++) {
    assert.ok(subscribe('aina@firm.com.my', 'footer'));
    later(CONFIRM_RESEND_GAP_MS + 1);
  }
  assert.deepEqual(newsletter.subscribe('aina@firm.com.my', 'footer'), { ok: false, reason: 'full' });
});

test('an address that never confirms is forgotten once its link runs out, and nobody else is', () => {
  const { newsletter, subscribe, later } = world();
  const confirmed = subscribe('aina@firm.com.my', 'footer');
  const left = subscribe('abu@firm.com.my', 'footer');
  assert.ok(confirmed && left);
  newsletter.confirm(confirmed.token);
  newsletter.confirm(left.token);
  const abu = newsletter.readers().find((reader) => reader.email === 'abu@firm.com.my');
  assert.ok(abu);
  newsletter.unsubscribe(abu.key);
  const ignored = subscribe('stranger@example.com', 'footer');
  assert.ok(ignored);
  assert.equal(newsletter.prune(), 0, 'a live link is left alone');

  later(CONFIRM_DAYS * DAY_MS);
  assert.equal(newsletter.prune(), 1);
  assert.deepEqual(newsletter.confirm(ignored.token), { ok: false, reason: 'unknown' });
  assert.deepEqual(newsletter.readers().map((reader) => reader.email), ['aina@firm.com.my']);
  assert.equal(newsletter.unsubscribe(abu.key), true, 'someone who left is still known to have left');
});
