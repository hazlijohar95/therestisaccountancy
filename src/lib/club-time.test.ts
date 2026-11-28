import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clubClock, clubDate, fromClubClock } from './club-time.ts';

test('the club’s day turns over at midnight in Kuala Lumpur, not in UTC', () => {
  assert.equal(clubDate(new Date('2026-12-31T15:59:59Z')), '2026-12-31');
  assert.equal(clubDate(new Date('2026-12-31T16:00:00Z')), '2027-01-01');
  assert.equal(clubClock(new Date('2026-12-31T16:00:00Z')).getUTCFullYear(), 2027);
  assert.equal(fromClubClock(Date.UTC(2027, 0, 1)).toISOString(), '2026-12-31T16:00:00.000Z', 'the instant the club’s new year begins');
});
