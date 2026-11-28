import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayParts, formatAgo, waited } from './format.ts';

test('a wait is told in words', () => {
  const since = '2026-11-25T01:00:00Z';
  const after = (hours: number) => new Date(Date.parse(since) + hours * 3_600_000);
  assert.equal(waited(since, after(0.5)), 'under an hour');
  assert.equal(waited(since, after(1)), 'an hour');
  assert.equal(waited(since, after(5)), 'five hours');
  assert.equal(waited(since, after(30)), 'a day');
  assert.equal(waited(since, after(74)), 'three days');
});

test('a date tile reads the day in Malaysian time', () => {
  assert.deepEqual(dayParts('2026-11-30T09:00:00Z'), { weekday: 'Mon', day: '30', month: 'Nov' });
  assert.deepEqual(dayParts('2026-11-30T17:00:00Z'), { weekday: 'Tue', day: '1', month: 'Dec' });
});

test('a feed says how long ago, then the Malaysian date', () => {
  const now = '2026-11-28T16:30:00Z';
  assert.equal(formatAgo('2026-11-28T16:29:40Z', now), 'now');
  assert.equal(formatAgo('2026-11-28T16:25:00Z', now), '5m');
  assert.equal(formatAgo('2026-11-28T13:30:00Z', now), '3h');
  assert.equal(formatAgo('2026-11-26T16:30:00Z', now), '2d');
  assert.equal(formatAgo('2026-11-10T17:00:00Z', now), '11 Nov', 'after a week, the date in Malaysia');
  assert.equal(formatAgo('2025-11-10T00:00:00Z', now), '10 Nov 2025', 'with the year once it is not this one');
});
