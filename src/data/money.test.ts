import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatMoney } from './money.ts';

test('an amount is written with its own currency’s symbol, so dollars from two countries never look alike', () => {
  assert.equal(formatMoney({ currency: 'MYR', minor: 9900 }), 'RM 99');
  assert.equal(formatMoney({ currency: 'MYR', minor: 9950 }), 'RM 99.50', 'sen show only when there are some');
  assert.equal(formatMoney({ currency: 'MYR', minor: 120_000 }), 'RM 1,200');
  assert.equal(formatMoney({ currency: 'SGD', minor: 9900 }), 'S$99');
  assert.equal(formatMoney({ currency: 'AUD', minor: 1005 }), 'A$10.05');
  assert.equal(formatMoney({ currency: 'GBP', minor: 9900 }), '£99');
});
